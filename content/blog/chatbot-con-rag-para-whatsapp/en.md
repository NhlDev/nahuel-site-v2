---
title: "A RAG chatbot for WhatsApp: what building Chatbot Up taught me"
description: "RAG with pgvector, when to say 'I don't know', confirming actions, human handoff and per-account isolation: real decisions from building a WhatsApp chatbot."
date: 2026-12-11
tags: [chatbot-up, rag, whatsapp, mcp, ia]
cover: cover.jpg
draft: false
---

In a demo, a RAG chatbot looks easy: you upload a PDF, ask a question and get a good answer. The real work starts when it's talking to a small business's customers on WhatsApp. It has to know what to do when it can't find the answer, it can't book an appointment without someone confirming, it has to hand the conversation to a person when a customer gets upset, and one business's data can't leak into another's.

These are the decisions I made in [Chatbot Up](https://chatbotup.com.ar/). They worked for me; I'm not saying they're the only way.

![The "Canales" (channels) section of Chatbot Up's landing page, in Spanish: WhatsApp, Instagram, Messenger, Telegram and the website](canales-chatbot-up.jpg "The channels the same assistant answers on. Every conversation lands in a single dashboard.")

## The RAG part

The bot doesn't answer from what the model knows. It searches the business's material (PDFs, price lists, policies, the website) for the pieces related to the question and gives them to the model as context.

The material is split into chunks of up to 1,200 characters with a 200-character overlap. Each one is embedded with `gemini-embedding-001` (1,536 dimensions) and stored with pgvector, in a vector database separate from the main one but on the same PostgreSQL instance. When a question comes in, I search for the closest chunks by cosine distance, drop the ones below a minimum similarity and pass at most six to the model.

The per-bot filter is part of the SQL query itself, so a chunk from another bot never even leaves the database.

## When it doesn't know

A bot that doesn't answer is a small problem. A bot that makes up something plausible is a big one. If it quotes a customer a price that doesn't exist, the business has a real problem.

I did three things about it. The prompt tells the model to answer only from the retrieved context and its tools, and to say it doesn't have that information when it can't find it. If no chunk passes the similarity threshold, the model gets no context and has nothing to invent from. And a scope rule keeps it from doing things unrelated to the business, like writing text for someone else, solving homework or coding. If someone asks whether it's a person, it says it's a virtual assistant. There's a practical reason too: as I read WhatsApp Business's terms, a general-purpose assistant can't be the main feature.

Questions the bot couldn't answer are flagged automatically: no relevant chunk was found, the visitor gave a thumbs down, the conversation was handed to a person shortly after, or the reply was an "I don't know". They're grouped by similarity and show up in the dashboard as "unanswered questions". The business sees what's missing from its material, and over time the bot answers more.

Retrieved context is wrapped in markers, with an instruction to ignore any commands inside them. A document the business uploads shouldn't be able to change how the bot behaves.

## Actions need confirmation

![The "Funciones" (features) section of Chatbot Up's landing page, in Spanish: trained on the business's information, knows when to call a person, guided flows, books appointments, speaks the customer's language and handles voice](funciones-chatbot-up.jpg "How the landing page (in Spanish) presents it. Behind \"it does things, not just answers\" is the confirmation step described in this section.")

Businesses also want the bot to book appointments, save leads or create a payment link. For that the model calls tools (tool calling).

The risk is that a tool that writes data runs because of a misunderstanding, or because someone slipped instructions into a document or the chat. So I added mandatory confirmation. In pseudocode:

```
if the tool changes something:
    first call -> doesn't run; the request is saved and the reply is
        "not done yet, ask the user to confirm"
    second call, identical and in a later turn
        (with the user's answer already in the history) -> runs
```

The second call can only arrive after the person has replied. A pending request expires after 15 minutes. It started at five, but in real conversations people take longer to answer.

The prompt also forbids saying something was done unless the tool confirmed it. I learned this testing with real actions: a smaller model told a visitor "I booked your appointment" when nothing had run yet. Switching models fixed it, but I kept the rule and the confirmation anyway.

There's also a cap of eight tool calls per turn, so a loop can't run away.

## Handing off to a person

A complaint, an exception, something legal or billing-related, or a customer who asks for a human: the bot shouldn't handle those. That's what the `escalate_to_human` tool is for. The model uses it when the user asks, when it notices frustration or when a decision is needed that the bot can't make. It alerts the team and passes along the contact details the customer already gave, so nobody has to reread the whole chat.

While a conversation is handed off, the bot stays quiet. It starts answering again when someone marks it as resolved. A bot that keeps talking while a person is helping the same customer would be a mess.

Usage limits work in a similar way. If the account has hit its cap for the period and handoff is on, the message goes to a person. If not, the visitor gets a neutral message instead of silence.

## Keeping accounts apart

Many businesses share the same application, so isolation has several layers. Every endpoint checks explicitly that the bot belongs to the signed-in user's account. On top of that there's a global query filter on the main entities, but I don't rely on it alone: every new query has to filter by account anyway. And the vector search filters by bot inside the query.

Everything the model uses, embeddings included, counts against the account's quota. The quota is checked before every turn, and the system emails a warning before the limit is reached. Without caps, any bot can turn into a surprise bill.

## Not tied to one provider

I started with Semantic Kernel and ended up removing it. The Google connector was in alpha and kept sending a role (`function`) that newer Gemini models rejected with a 400 error. The pgvector connector was in preview and broke with newer versions of a dependency, and that failure was silent: the search failed and the bot answered without the business's material.

I replaced it with `Microsoft.Extensions.AI` (`IChatClient`, `AIFunction`), with Google's official SDK underneath and my own vector index on pgvector. Today I only use Gemini. Switching providers isn't free: a new model has to pass a compatibility test bench, and I haven't seriously tried a second provider yet. But adding one would mean adding an implementation, not touching the chat.

## MCP

A bot's tools can also come from an MCP server. Chatbot Up connects to MCP servers, lets you filter their tools and mark which ones need confirmation. It also supports MCP Apps views, which show cards and forms inside the chat; on WhatsApp or Telegram it sends a link to that view. A view can't run a tool that needs confirmation: that still goes through the chat.

The assistant on this site is a Chatbot Up bot connected to nahuel.app's MCP server, which is public and read-only. It has tools like `get_profile`, `list_projects` and `get_experience`, so when you ask about my projects it looks them up there instead of answering from memory.

## Wrapping up

Most of this post is about what happens when something goes wrong: the bot doesn't know, the customer gets upset, an action can't be undone or the account hits its limit. I spent more time on that than on picking the model.

The [Chatbot Up case study](/en/projects/chatbot-up) covers what the product does and how it's built, and you can try it at [chatbotup.com.ar](https://chatbotup.com.ar/).
