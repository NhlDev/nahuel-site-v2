---
title: "Chatbot con RAG para WhatsApp: lo que aprendí construyendo Chatbot Up"
description: "RAG con pgvector, cuándo decir 'no sé', confirmar acciones, derivar a una persona y aislar cuentas: decisiones reales al construir un chatbot para WhatsApp."
date: 2026-12-11
tags: [chatbot-up, rag, whatsapp, mcp, ia]
cover: cover.jpg
draft: false
---

En una demo, un chatbot con RAG parece fácil: subís un PDF, hacés una pregunta y contesta bien. El trabajo de verdad aparece cuando atiende a los clientes de una pyme por WhatsApp. Tiene que saber qué hacer cuando no encuentra la respuesta, no puede agendar un turno sin que nadie lo confirme, tiene que pasarle la conversación a alguien cuando el cliente se enoja, y los datos de un negocio no se pueden mezclar con los de otro.

Esto es lo que fui decidiendo en [Chatbot Up](https://chatbotup.com.ar/). Me funcionó a mí; no digo que sea la única forma.

![Sección "Canales" de la landing de Chatbot Up: WhatsApp, Instagram, Messenger, Telegram y el sitio web](canales-chatbot-up.jpg "Los canales donde atiende el mismo asistente. Todas las conversaciones llegan a un único panel.")

## El RAG

El bot no responde con lo que el modelo sabe. Busca en el material del negocio (PDFs, listas de precios, políticas, el sitio web) los fragmentos que tienen que ver con la pregunta y se los pasa al modelo como contexto.

El material se corta en fragmentos de hasta 1200 caracteres, con 200 de solapamiento. Cada uno se convierte en un embedding con `gemini-embedding-001` (1536 dimensiones) y se guarda con pgvector, en una base de vectores aparte de la principal pero en la misma instancia de PostgreSQL. Cuando llega una pregunta, busco los fragmentos más cercanos por distancia coseno, descarto los que no pasan un mínimo de similitud y le paso al modelo seis como máximo.

El filtro por bot está dentro de la consulta SQL. Así, un fragmento de otro bot ni siquiera sale de la base.

## Cuando no sabe

Que el bot no conteste es un problema menor. Lo grave es que invente algo que suena bien. Si le dice a un cliente un precio que no existe, el negocio queda en un problema.

Para evitarlo hice tres cosas. El prompt le pide responder solo con el contexto recuperado y las herramientas, y decir que no tiene esa información cuando no la encuentra. Si ningún fragmento pasa el mínimo de similitud, el modelo no recibe contexto y no tiene de dónde inventar. Y hay una regla que le impide hacer cosas que no son del negocio, como escribir textos para terceros, resolver ejercicios o programar. Si le preguntan si es una persona, contesta que es un asistente virtual. Esto también tiene un motivo práctico: por lo que leí en los términos de WhatsApp Business, un asistente de propósito general no puede ser la función principal.

Las preguntas que el bot no supo contestar se detectan solas: cuando no encontró ningún fragmento relevante, cuando el visitante puso un pulgar abajo, cuando hubo una derivación a una persona poco después o cuando la respuesta fue un "no sé". Se agrupan por parecido y aparecen en el panel como "preguntas sin responder". El negocio ve qué información le falta cargar, y con el tiempo el bot contesta más cosas.

El contexto recuperado va entre marcas, con la indicación de ignorar cualquier orden que aparezca ahí adentro. Un documento que sube el negocio no debería poder cambiar cómo se comporta el bot.

## Acciones con confirmación

![Sección "Funciones" de la landing de Chatbot Up: entrenado con la información del negocio, sabe cuándo llamar a una persona, recorridos guiados, agenda turnos, habla el idioma del cliente y también atiende por voz](funciones-chatbot-up.jpg "Cómo lo presenta la landing. Detrás de \"Hace cosas, no solo responde\" está la confirmación que cuento en esta sección.")

Los negocios también quieren que el bot agende turnos, guarde interesados o genere un link de pago. Para eso el modelo llama a herramientas (tool calling).

El riesgo es que una herramienta que escribe datos se ejecute por un malentendido, o porque alguien metió instrucciones en un documento o en la conversación. Por eso armé una confirmación obligatoria. La idea, en pseudocódigo:

```
si la herramienta modifica algo:
    primera llamada -> no se ejecuta; se guarda el pedido y se responde
        "todavía no se hizo, pedile confirmación al usuario"
    segunda llamada, igual a la primera y en un turno posterior
        (con la respuesta del usuario ya en el historial) -> se ejecuta
```

La segunda llamada solo puede llegar después de que la persona contestó. El pedido pendiente vence a los 15 minutos. Al principio eran cinco, pero en una conversación real la gente tarda más en responder.

El prompt además le prohíbe decir que algo quedó hecho si la herramienta no lo confirmó. Esto lo aprendí probando con acciones reales: un modelo más chico le decía al visitante "reservé el turno" cuando todavía no se había ejecutado nada. Cambiar de modelo lo arregló, pero dejé la regla y la confirmación igual.

También hay un tope de ocho llamadas a herramientas por turno, para que un bucle no se descontrole.

## Pasarle la conversación a una persona

Un reclamo, una excepción, algo legal o de facturación, o un cliente que pide hablar con alguien: eso no lo tiene que resolver el bot. Para eso está la herramienta `escalate_to_human`, que el modelo usa cuando el usuario lo pide, cuando nota frustración o cuando hace falta una decisión que el bot no puede tomar. Le avisa al equipo y le pasa los datos de contacto que el cliente ya dio, así nadie tiene que releer toda la charla.

Mientras la conversación está derivada, el bot no contesta. Vuelve a responder cuando alguien la marca como resuelta. Si el bot siguiera hablando mientras una persona atiende al mismo cliente, sería un desastre.

Con el límite de uso pasa algo parecido. Si la cuenta llegó a su tope del período y tiene la derivación activada, el mensaje va a una persona. Si no, el visitante recibe un mensaje neutro en vez de quedarse sin respuesta.

## Cada cuenta separada de las otras

Muchos negocios usan la misma aplicación, así que el aislamiento tiene varias capas. Cada endpoint verifica a mano que el bot sea de la cuenta del usuario autenticado. Además hay un filtro global en las consultas de las entidades principales, pero no confío solo en ese filtro: cualquier consulta nueva tiene que filtrar por cuenta igual. Y la búsqueda de vectores filtra por bot dentro de la consulta.

Todo lo que consume el modelo, incluidos los embeddings, se descuenta de la cuota de la cuenta. Antes de cada turno se revisa la cuota, y el sistema manda un aviso por mail antes de llegar al límite. Sin topes, cualquier bot puede generar una factura sorpresa.

## Sin depender de un proveedor

Empecé con Semantic Kernel y terminé sacándolo. El conector de Google estaba en alpha y mandaba un rol (`function`) que los modelos Gemini más nuevos rechazaban con un error 400. El de pgvector estaba en preview y dejó de ser compatible con versiones nuevas de una dependencia, y ese error no avisaba: la búsqueda fallaba y el bot contestaba sin el material del negocio.

Lo cambié por `Microsoft.Extensions.AI` (`IChatClient`, `AIFunction`), con el SDK oficial de Google abajo y un índice de vectores propio sobre pgvector. Hoy uso solo Gemini. Cambiar de proveedor no es gratis: un modelo nuevo tiene que pasar un banco de pruebas de compatibilidad, y todavía no probé en serio un segundo proveedor. Pero sumarlo sería agregar una implementación, sin tocar el chat.

## MCP

Las herramientas de un bot también pueden venir de un servidor MCP. Chatbot Up se conecta a servidores MCP, permite filtrar sus herramientas y marcar cuáles piden confirmación. También soporta las vistas de MCP Apps, que muestran tarjetas y formularios dentro del chat; en WhatsApp o Telegram se manda un link a esa vista. Desde una vista no se puede ejecutar una herramienta que pide confirmación: eso sigue pasando por el chat.

El asistente de este sitio es un bot de Chatbot Up conectado al servidor MCP de nahuel.app, que es público y de solo lectura. Tiene herramientas como `get_profile`, `list_projects` y `get_experience`, así que cuando le preguntás por mis proyectos los consulta ahí en vez de contestar de memoria.

## Para cerrar

Casi todo este artículo trata de lo que pasa cuando algo sale mal: el bot no sabe, el cliente se enoja, la acción no se puede deshacer o la cuenta llegó a su límite. A eso le dediqué más tiempo que a elegir el modelo.

En la [página del caso de Chatbot Up](/es/proyectos/chatbot-up) está qué hace el producto y con qué está hecho, y lo podés probar en [chatbotup.com.ar](https://chatbotup.com.ar/).
