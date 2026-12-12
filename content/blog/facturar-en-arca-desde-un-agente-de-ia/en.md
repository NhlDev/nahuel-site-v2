---
title: "Issuing ARCA invoices from an AI agent: how I built it with MCP"
description: "How Comprobado's MCP server lets an AI agent issue and query ARCA e-invoices without double-invoicing or making up amounts."
date: 2026-12-11
tags: [comprobado, mcp, arca, ai]
draft: true
---

When I first thought about letting an AI agent issue electronic invoices, what bothered me was the asymmetry: an invoice with a CAE (the authorization code ARCA, Argentina's tax authority, returns) cannot be undone. If the model gets an amount wrong or repeats a call, there is no "undo" — there is a credit note and an awkward conversation with the accountant. So the integration between [Comprobado](https://comprobado.com.ar/) (formerly ArcaSuite) and AI agents started from there: not from what the agent *can* do, but from what it *should not be able to* do badly.

Here is how Comprobado's MCP server ended up, which decisions I made and why. It is the technical version of what the [case study page](/en/projects/comprobado) summarizes.

## Why MCP and not just a REST API

Comprobado already has a REST API for integrating systems. An agent could use it, but it would have to read the docs, build requests by hand and work out the order of calls on its own. MCP (Model Context Protocol) solves a different problem: it gives the agent a catalog of tools with names, parameters and descriptions that clients like Claude, Cursor, VS Code or a custom agent already know how to call.

The practical benefit is that I can design tools for an agent rather than for a developer. One tool can return errors already explained in plain language, another can be the one you call first to learn which tax status and environment you are operating in. The product guide lists around thirty tools, but the core is small.

The server lives in the same API (`POST /mcp`, Streamable HTTP transport, no server-side session) and goes through the same rules as the REST API: the account must be active, the taxpayer enabled and the monthly quota available.

## The tools that matter

Issuing an invoice is a four-step flow:

```
1. estado_contribuyente       -> VAT status and environment (sandbox or production)
2. previsualizar_comprobante  -> validates, computes and returns a summary + previewId
3. (the agent shows the summary to a person and asks for explicit confirmation)
4. emitir_comprobante         -> takes only the previewId and obtains the CAE
```

(The tool names are in Spanish because they are used by Argentine taxpayers.) Around that there are query tools — `consultar_comprobante`, `listar_comprobantes`, `ultimo_numero`, `consultar_contribuyente` (looks up a tax ID in ARCA's registry) — and read-only "accounting copilot" tools such as `resumen_ventas`, `iva_debito` or `preparar_nota_credito`. To cancel an invoice you issue a credit note: it is previewed and issued like any other document.

There are also three prompts (`facturar`, `anular` and `cierre_del_mes`) that clients offer to the user as shortcuts; each one dictates the flow with a preview and a confirmation before issuing.

## Amounts are computed by the server, never by the model

This is the rule I care about most. A language model is not a tax calculator: it can round badly, confuse exempt with non-taxable or add something twice. So the agent never sends totals. It sends data (customer, line items, quantities, prices) and the server resolves the document type, the VAT and the amounts. What `previsualizar_comprobante` returns is what will be issued.

The same goes for reports. `resumen_ventas` and `iva_debito` return totals already summed and rounded by Comprobado, and the guide tells the agent to quote them as they are, without recalculating. They are management information, not a tax return.

## Why a person always confirms

Step 3 of the flow is a design convention, and it is worth being precise about what the server enforces and what it does not. The server cannot know whether the agent really asked a person. What it does guarantee:

- `emitir_comprobante` does not accept an arbitrary request: it only takes the `previewId` of an earlier preview and does not allow changing the data afterwards.
- That `previewId` expires after 10 minutes and lives in the server's memory: if the API restarts, you preview again.
- Issuing requires a specific permission on the key (`invoice:write:mcp`). A key without it can only query and preview.
- MCP keys and API keys are not interchangeable: an API key on `/mcp` gets a 403, and the other way around.
- Changing a document's collection status (`registrar_cobro`) requires a separate permission and the person's explicit confirmation.

Human confirmation therefore lives on the client and prompt side, and the tool guide is blunt about it: in production, always ask for human confirmation. While testing, the sensible thing is to keep the taxpayer in the sandbox environment ARCA provides.

## Never invoicing twice

The worst mistake an invoicing system can make is duplicating an invoice. There are two layers of defense.

The first is idempotency. Repeating the same `previewId` in `emitir_comprobante` returns the same document instead of issuing another one. In the REST API the equivalent is the `Idempotency-Key` header: repeating the key does not invoice twice, and reusing it with different content returns a 409.

The second is subtler, and it was the hardest to design: what to do when ARCA does not answer. If there is a timeout while requesting the CAE, I do not know whether ARCA authorized the document. Retrying blindly could duplicate it; declaring failure could leave an authorized invoice nobody recorded. So the document is marked `incierto` (uncertain), and the rule is: do not retry. `consultar_comprobante` reconciles it against ARCA by looking the document up by its number.

The reconciliation rules are strict on purpose:

- Only ARCA's "does not exist" code counts as proof that nothing was issued.
- An uncertain document becomes rejected only after a five-minute grace period and only if the last number ARCA authorized is lower than the document's number.
- The lookup runs in the document's own environment, not whichever one the taxpayer is currently set to.

The agent does not need to understand any of this. It only needs to know that an uncertain document is not resent, it is queried.

## ARCA errors in plain language

ARCA returns errors with codes and messages that do not help much if you are neither an accountant nor a developer. Every tool failure reaches the agent as JSON with two parts. `humano` carries our own code, a title, the detail, how to fix it, who has to act (user, accountant, integrator or support), whether it is retryable and which request field has the problem. `arca` carries ARCA's raw error, untouched, for anyone who needs it.

The idea is that the agent explains `humano` to the user instead of improvising. For export invoices (WSFEX) the 93 codes in the official manual are translated. And there is a tool, `explicar_error`, that explains a code; if the code is not documented it says so rather than making up an explanation.

## Hand-written SOAP clients for ARCA

ARCA exposes its services over SOAP. For Comprobado I wrote the client myself in .NET instead of generating one: WSAA for authenticating with the taxpayer's certificate (one ticket per service), WSFEv1 for regular invoices and WSFEX for export invoices, with a component that picks the service according to the document type.

The project's initial plan was to use `HttpClient` and XML templates rather than WCF, to control the exact XML, log the raw exchange and avoid fighting WCF on Linux. Two things I learned along the way: field order in SOAP is dictated by the official WSDL, not by memory (so the WSDLs are versioned in the repo), and a login rejected by WSAA takes about ten seconds, so the system remembers the failure for a minute instead of hammering ARCA.

The full SOAP exchange is logged, encrypted, and can be viewed in the web console from the call identifier included in the error — so the agent, or you, can debug without guessing.

## What I took away

If I had to sum the design up in one sentence: the agent proposes, the server computes and validates, and a person decides. Everything else is detail meant to keep each of those three from doing more than it should.

If you want to see how the product is put together, the [Comprobado case study](/en/projects/comprobado) covers what it does and its stack, and the service lives at [comprobado.com.ar](https://comprobado.com.ar/).
