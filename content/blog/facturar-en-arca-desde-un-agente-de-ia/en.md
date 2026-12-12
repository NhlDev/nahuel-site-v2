---
title: "Issuing ARCA invoices from an AI agent: how I built it with MCP"
description: "How Comprobado's MCP server lets an AI agent issue and query ARCA e-invoices without double-invoicing or making up amounts."
date: 2026-12-11
tags: [comprobado, mcp, arca, ia]
cover: cover.jpg
draft: false
---

In Argentina, an invoice that ARCA (the tax agency, formerly AFIP) has authorized with a CAE code can't be deleted. If it's wrong, you issue a credit note and explain to your accountant what happened. That was on my mind when I started letting AI agents issue invoices through [Comprobado](https://comprobado.com.ar/) (formerly ArcaSuite), so the first thing I asked was what the agent should never be able to get wrong.

This post covers how the MCP server ended up and why. The product summary is on the [case study page](/en/projects/comprobado).

![The "Ventajas" (benefits) section of Comprobado's landing page, in Spanish, with four cards: readable errors, never invoices twice, a safe sandbox and protected data](ventajas-comprobado.jpg "What Comprobado's landing page (in Spanish) promises anyone who invoices. This post is about keeping those promises when the one invoicing is an agent.")

## Why MCP when there was already an API

Comprobado has a REST API, and an agent could use it. But it would have to read the docs, build the requests and guess the order of the calls. MCP (Model Context Protocol) gives the agent a catalog of tools with names, parameters and descriptions, and clients like Claude, Cursor or VS Code already know how to call them.

That meant I could design the tools for the agent. For example, there's one you call first to get the taxpayer's VAT status and whether you're in the testing or production environment, and errors come back already explained. The guide lists about thirty tools, but issuing an invoice only takes a few.

The server lives in the same API (`POST /mcp`, Streamable HTTP, no server-side session) and follows the same rules as REST: the account must be active, the taxpayer enabled and the monthly quota available.

## The issuing flow

It takes four steps:

```
1. estado_contribuyente       -> VAT status and environment
2. previsualizar_comprobante  -> validates, computes and returns a summary with a previewId
3. the agent shows the summary to the person and asks them to confirm
4. emitir_comprobante         -> takes only the previewId and requests the CAE
```

For queries there's `consultar_comprobante`, `listar_comprobantes`, `ultimo_numero` and `consultar_contribuyente`, which looks up a tax ID in ARCA's registry. There are also read-only accounting tools such as `resumen_ventas`, `iva_debito` and `preparar_nota_credito`. To cancel an invoice you issue a credit note, with the same preview-and-confirm flow.

![The MCP tools table in Comprobado's documentation, in Spanish: estado_contribuyente, consultar_contribuyente, previsualizar_comprobante, emitir_comprobante, consultar_comprobante, listar_comprobantes and ultimo_numero, each with what it does](mcp-herramientas.jpg "Part of the tools table, as it appears in the public MCP documentation (in Spanish).")

The server also exposes three prompts (`facturar`, `anular` and `cierre_del_mes`). They're shortcuts the client offers the user, and all three go through the preview before issuing.

## The server does the math

A language model can round badly or mix up exempt and non-taxed items. So the agent never sends totals. It sends the customer, line items, quantities and prices, and the server picks the invoice type and computes VAT and amounts. What `previsualizar_comprobante` returns is exactly what gets issued.

Reports work the same way. `resumen_ventas` and `iva_debito` return totals already added up and rounded, and the guide tells the agent to quote them as they are. It also says they're management figures, not a tax return.

## Who confirms

Step 3 is up to the client. The server has no way of knowing whether the agent actually asked someone. What it does control:

- `emitir_comprobante` only accepts the `previewId` of an earlier preview. The data can't be changed afterwards.
- The `previewId` expires after 10 minutes and lives in memory. If the API restarts, you preview again.
- Issuing requires the `invoice:write:mcp` permission on the key. Without it, the agent can only query and preview.
- An API key doesn't work on `/mcp` and vice versa: you get a 403.
- Marking an invoice as paid (`registrar_cobro`) needs a separate permission and the person's explicit confirmation.

![The "Qué protege" (what it protects) section of Comprobado's MCP documentation, in Spanish: it only issues what was previewed, only accepts MCP keys, respects the monthly quota and is idempotent](mcp-que-protege.jpg "The same guarantees, summarized in the MCP documentation for whoever connects it (in Spanish).")

The MCP guide recommends always asking for confirmation in production. While you're testing, keep the taxpayer in ARCA's testing environment.

## The same invoice never goes out twice

Sending the same `previewId` to `emitir_comprobante` again returns the invoice that was already issued. The REST API does the same with the `Idempotency-Key` header, and reusing a key with different content returns a 409.

Timeouts were the hardest part. If ARCA doesn't answer while I'm requesting the CAE, I don't know whether it authorized the invoice. If I retry, I might duplicate it. If I call it failed, there might be an authorized invoice nobody recorded. So the invoice is marked `incierto` (uncertain) and isn't retried: `consultar_comprobante` asks ARCA about that number and reconciles it.

The reconciliation rules are strict. Only ARCA's "does not exist" code proves the invoice wasn't issued. An uncertain invoice becomes rejected only after five minutes, and only if ARCA's last authorized number is lower. And the check runs in the environment where it was issued, even if the taxpayer has switched environments since.

The agent doesn't need to know any of this. It just needs to know that an uncertain invoice gets checked, not resent.

## ARCA's errors

ARCA's messages are hard to follow unless you're an accountant. When a tool fails, the agent gets a JSON with two parts. `humano` has Comprobado's own code, a title, what happened, how to fix it, who has to act (the user, the accountant, the integrator or support), whether it can be retried and which field is wrong. `arca` has the original error, untouched.

The agent explains what `humano` says. For export invoices (WSFEX) I translated all 93 codes from the official manual. And `explicar_error` explains a single code; if it isn't documented, it says so.

## The SOAP clients

ARCA's services are SOAP. Instead of generating the client with tooling, I wrote it in .NET: WSAA to authenticate with the taxpayer's certificate (one ticket per service), WSFEv1 for regular invoices and WSFEX for exports. The invoice type decides which one is used.

From the start I chose `HttpClient` and XML templates over WCF. That way I control the exact XML, I can store the raw exchange and I don't have to fight WCF on Linux. Along the way I learned that the field order is whatever the official WSDL says (that's why the WSDLs are versioned in the repo), and that a rejected WSAA login takes about ten seconds, so the system remembers the failure for a minute instead of retrying.

Every SOAP exchange is stored, encrypted. In the web console you can look it up by the call ID that comes in the error and see what was sent and what ARCA answered.

## Wrapping up

In this design the agent proposes, the server computes and validates, and issuing is in a person's hands. Most of what I described is there so none of those three parts can overstep.

The [Comprobado case study](/en/projects/comprobado) covers what the product does and how it's built. The service is at [comprobado.com.ar](https://comprobado.com.ar/).
