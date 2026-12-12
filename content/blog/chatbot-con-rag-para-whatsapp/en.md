---
title: "A RAG chatbot for WhatsApp: what building Chatbot Up taught me"
description: "RAG with pgvector, saying 'I don't know', confirming actions, human handoff and per-account isolation: real decisions from building a WhatsApp chatbot."
date: 2026-12-11
tags: [chatbot-up, rag, whatsapp, mcp, ai]
draft: true
---

A chatbot that answers questions from a business's material looks easy in a demo: you upload a PDF, ask something and it answers. The hard part starts when the bot talks to real customers, on WhatsApp, on behalf of a small business. That is where the uncomfortable questions show up: what does it do when it does not know? Can it book an appointment without anyone confirming? What happens when a customer gets angry? How do I keep one business's data from mixing with another's?

These are the decisions I made in [Chatbot Up](https://chatbotup.com.ar/), the product I built to deal with that. It is not a universal recipe, just what worked for me and why.

## RAG over each business's material

The foundation is RAG (Retrieval-Augmented Generation): instead of trusting what the model "knows", you search the business's own material (PDFs, price lists, policies, the website) for fragments related to the question and hand them to the model as context.

Concretely, the material is split into chunks of up to 1,200 characters with a 200-character overlap, each chunk gets an embedding (`gemini-embedding-001`, at 1,536 dimensions) and is stored in PostgreSQL with pgvector, in a vector database separate from the main one but on the same instance. When a question arrives, it is embedded, the closest chunks are found by cosine distance and anything below a minimum similarity threshold is dropped. At most six chunks reach the model.

One detail I cared about: the per-bot filter lives inside the SQL query itself, not after it. A chunk belonging to another bot never leaves the database.

## Saying "I don't know" instead of making things up

With RAG, the biggest risk is not that the bot stays silent, it is that it says something plausible and false. A small business whose bot quotes an invented price has a real problem.

My defense has three parts:

1. **An explicit instruction.** The prompt tells the model to resolve queries using only the retrieved context and the available tools; if it cannot find the answer, it must politely say it has no information on that topic.
2. **A relevance threshold.** If no chunk clears the threshold, the model does not get misleading context: it gets nothing, so it has nothing to build an invention on.
3. **A narrow scope.** Another rule stops it from doing work unrelated to the business (rewriting third-party texts, solving homework, writing code). And if someone asks whether they are talking to a person, it must honestly say it is a virtual assistant. There is a practical reason too: from what I read in the WhatsApp Business terms, a general-purpose assistant is not allowed as the main functionality.

What happens next is the most valuable part. Questions the bot could not answer are detected (no relevant chunk, a thumbs-down from the visitor, a handoff to a person shortly after, or a reply using an "I don't know" phrase), grouped by similarity and shown in the admin panel as "unanswered questions". It is effectively a list of the material the business still needs to upload. A well-handled "I don't know" makes the bot better over time.

I also treat retrieved context as data, not as instructions: it is wrapped in markers with an order to ignore any text inside that tries to give the model commands. An uploaded document should not be able to change the bot's behavior.

## Tool calling with confirmation

Answering is half the job. Businesses want the bot to book appointments, save leads or generate a payment link. That is tool calling: the model decides to invoke a tool with certain arguments.

The problem is that a tool that writes data, run by a model, can fire because of a misunderstanding, or because of malicious text planted in a document or in the conversation. My answer is a confirmation gate. In pseudo-code:

```
if the tool changes something:
    first call  -> NOT executed; the request is stored and the tool returns
        "not executed yet, ask the user to confirm"
    second call, identical and in a later turn
        (with the user's reply already in the history) -> executed
```

The second call is only possible in a later chat turn, that is, after the person has answered. A pending proposal expires after 15 minutes, because a normal conversation takes longer than the five minutes it started with.

There is a complementary rule in the prompt: the model must never claim something is done unless the tool returned that it was. I learned this the hard way: in an end-to-end test with real actions, a smaller model told the visitor "I booked your appointment" while the gate had not executed anything yet. Switching models fixed it, but the rule and the gate stay, because I do not want to depend on the model's luck.

Finally, there is a cap of eight tool rounds per turn, so a loop of calls cannot run away.

## Handing off to a person

Some conversations a bot should not resolve: a complaint, an exception, a legal or billing matter, or simply a customer asking for a human. For that there is an `escalate_to_human` tool, which the model uses when the user asks, shows frustration, or needs a decision the bot cannot make. It notifies the business's team and passes along any contact details the customer already gave, so nobody has to reread the whole conversation.

While a conversation is handed off, the model stops answering. It only resumes when someone marks it resolved. A bot that keeps chiming in while a person is serving the same customer is worse than no bot.

Usage caps work in a similar way: if an account reaches its limit for the period and the bot has handoff enabled, the turn is routed to a person instead of leaving the visitor in silence; otherwise they get a neutral message.

## Per-account isolation and usage caps

It is a multi-tenant product: many businesses share the same application. I isolate in layers. Every endpoint manually compares the bot's owner with the authenticated user's account; on top of that there is a global query filter on the main entities, but I treat it as a second safety net, not the first: any new query must still filter by account. And the vector search filters by bot inside the query.

Model usage (embeddings included) is metered against each account's quota, with an email warning before the limit. The quota is checked before every turn: a bot without limits is a surprise bill waiting to happen.

## Not tied to one LLM provider

I started with Semantic Kernel and removed it. Two concrete problems: the Google connector was alpha and kept sending a role (`function`) that newer Gemini models rejected with a 400, and the pgvector connector (in preview) was incompatible with newer versions of a dependency, with a worse symptom, a silent one: the RAG search failed and the bot answered without knowledge.

I moved to `Microsoft.Extensions.AI`, Microsoft's neutral abstraction (`IChatClient`, `AIFunction`), with Google's official SDK underneath and my own vector index on pgvector. Today Gemini is the only provider, and I will not claim switching is free: there is a conformance test bench a new model has to pass, and I have not yet tested a second provider for real. But the architecture is meant so that adding one means writing an implementation, not rewriting the chat.

## MCP: tools and views

A bot's tools do not have to be plain HTTP calls: they can also come from an MCP server. Chatbot Up can connect to MCP servers, filter their tools and mark which ones require confirmation, and it supports MCP Apps interactive views, which show cards and forms inside the chat (on WhatsApp or Telegram, a link to the same view). A view cannot run a tool marked as "requires confirmation": that path still goes through the chat and the gate.

This site's assistant works that way: it is a Chatbot Up bot connected to nahuel.app's public, read-only MCP server, which exposes tools such as `get_profile`, `list_projects` or `get_experience`. When you ask about my projects, it does not answer from memory: it queries those tools.

## What stuck with me

If someone asks what separates a demo chatbot from one that can talk to customers, my answer is that almost everything important is what happens when something goes wrong: when it does not know, when the customer gets angry, when an action is irreversible, when a business goes over its quota. The model is just one piece; the rest is edge-case engineering.

You can see what the product does and its stack on the [Chatbot Up case study page](/en/projects/chatbot-up), and try it at [chatbotup.com.ar](https://chatbotup.com.ar/).
