---
title: "Chatbot con RAG para WhatsApp: lo que aprendí construyendo Chatbot Up"
description: "RAG con pgvector, decir 'no sé', confirmar acciones, derivar a una persona y aislar cuentas: decisiones reales al construir un chatbot para WhatsApp."
date: 2026-12-11
tags: [chatbot-up, rag, whatsapp, mcp, ia]
draft: true
---

Un chatbot que contesta preguntas con el material de un negocio parece fácil en una demo: cargás un PDF, preguntás algo y responde. Lo difícil empieza cuando el bot habla con clientes reales, en WhatsApp, a nombre de una pyme. Ahí aparecen las preguntas incómodas: ¿qué hace cuando no sabe?, ¿puede agendar un turno sin que nadie lo confirme?, ¿qué pasa si un cliente se enoja?, ¿cómo evito que los datos de un negocio se mezclen con los de otro?

Estas son las decisiones que tomé en [Chatbot Up](https://chatbotup.com.ar/), el producto que construí para resolver eso. No es una receta universal, es lo que me funcionó y por qué.

## RAG sobre el material de cada negocio

La base es RAG (Retrieval-Augmented Generation): en lugar de confiar en lo que el modelo "sabe", se busca en el material del negocio (PDFs, listas de precios, políticas, el sitio web) los fragmentos relacionados con la pregunta y se le pasan al modelo como contexto.

En concreto, el material se parte en fragmentos de hasta 1200 caracteres con 200 de solapamiento, se les calcula un embedding (`gemini-embedding-001`, a 1536 dimensiones) y se guardan en PostgreSQL con pgvector, en una base de vectores separada de la principal pero en la misma instancia. Al llegar una pregunta se le calcula el embedding, se buscan los fragmentos más cercanos por distancia coseno y se descartan los que no llegan a un umbral mínimo de similitud. Se pasan al modelo como máximo seis.

Un detalle que me importó: el filtro por bot va dentro de la propia consulta SQL, no después. Un fragmento de otro bot no llega a salir de la base.

## Decir "no sé" en vez de inventar

Con RAG, el mayor riesgo no es que el bot no responda, sino que responda algo plausible y falso. Una pyme que le dice a un cliente un precio inventado tiene un problema real.

Mi defensa tiene tres partes:

1. **Instrucción explícita.** El prompt le pide resolver las consultas usando únicamente el contexto recuperado y las herramientas disponibles; si no encuentra la respuesta, tiene que decir amablemente que no tiene información sobre ese tema.
2. **Un umbral de relevancia.** Si ningún fragmento supera el umbral, el modelo no recibe contexto engañoso: recibe nada, y por lo tanto no tiene de dónde inventar.
3. **Alcance acotado.** Otra regla le impide hacer tareas ajenas al negocio (redactar textos de terceros, resolver ejercicios, programar). Y si le preguntan si es una persona, tiene que decir con honestidad que es un asistente virtual. Esto además tiene un motivo práctico: por lo que leí en los términos de WhatsApp Business, un asistente de propósito general no está permitido como funcionalidad principal.

Lo que pasa después es lo más valioso. Las preguntas que el bot no supo contestar se detectan (ningún fragmento relevante, un pulgar abajo del visitante, una derivación a una persona poco después, o una respuesta con fórmula de "no sé"), se agrupan por similitud y aparecen en el panel como "preguntas sin responder". Es una lista de qué material le falta cargar al negocio. Un "no sé" bien manejado mejora el bot con el tiempo.

También traté el contexto recuperado como dato y no como instrucción: va entre marcas y con la orden de ignorar cualquier texto ahí adentro que intente darle órdenes al modelo. Un documento cargado no debería poder cambiarle el comportamiento.

## Tool calling con confirmación

Responder es la mitad del trabajo. Los negocios quieren que el bot agende turnos, guarde interesados o genere un link de pago. Eso es tool calling: el modelo decide invocar una herramienta con ciertos argumentos.

El problema es que una herramienta que escribe datos, ejecutada por un modelo, puede dispararse por un malentendido, o por un texto malicioso metido en un documento o en la conversación. Mi solución es un gate de confirmación. Pseudo-código de la idea:

```
si la herramienta modifica algo:
    primera invocación -> NO se ejecuta; se guarda lo pedido y se
        devuelve "todavía no se ejecutó, pedile confirmación al usuario"
    segunda invocación, idéntica y en un turno posterior
        (con la respuesta del usuario ya en el historial) -> se ejecuta
```

La segunda llamada solo es posible en un turno de chat posterior, o sea, después de que la persona respondió. Una propuesta pendiente vence a los 15 minutos, porque una conversación normal se tarda más que los cinco que tenía al principio.

Hay una regla complementaria en el prompt: el modelo nunca debe afirmar que algo quedó hecho si la herramienta no devolvió que se hizo. Esto lo aprendí a las malas: en una prueba de punta a punta con acciones reales, un modelo más chico le decía al visitante "reservé el turno" cuando el gate todavía no había ejecutado nada. Cambiar de modelo lo resolvió, pero la regla y el gate siguen ahí, porque no quiero depender de la suerte del modelo.

Por último, hay un tope de ocho rondas de herramientas por turno, para que un bucle de llamadas no se descontrole.

## Derivar a una persona

Hay conversaciones que un bot no debería resolver: un reclamo, una excepción, un tema legal o de facturación, o simplemente un cliente que pide hablar con alguien. Para eso hay una herramienta `escalate_to_human`, que el modelo usa cuando el usuario lo pide, cuando muestra frustración o cuando la consulta requiere una decisión que el bot no puede tomar. Avisa al equipo del negocio y le pasa los datos de contacto que el cliente ya haya dado, para que nadie tenga que releer toda la conversación.

Mientras la conversación está derivada, el modelo deja de contestar. Vuelve a responder recién cuando alguien la marca como resuelta. Un bot que sigue opinando mientras una persona atiende al mismo cliente es peor que no tener bot.

Con los topes de uso pasa algo parecido: si una cuenta llega a su límite del período y el bot tiene la derivación activada, el turno se deriva a una persona en lugar de dejar al visitante en silencio; si no, recibe un mensaje neutro.

## Aislamiento por cuenta y topes de consumo

Es un producto multi-tenant: muchos negocios comparten la misma aplicación. El aislamiento lo hago en capas. Cada endpoint compara a mano el dueño del bot con la cuenta del usuario autenticado; sobre eso hay un filtro global de consulta en las entidades principales, pero lo trato como segunda red de seguridad, no como la primera: cualquier consulta nueva tiene que filtrar por cuenta igual. Y la búsqueda vectorial filtra por bot dentro de la consulta.

El consumo del modelo (incluidos los embeddings) se contabiliza contra la cuota de cada cuenta, y hay un aviso por mail antes de llegar al límite. Antes de cada turno se chequea la cuota: un bot sin límites es una factura sorpresa esperando a pasar.

## Sin atarse a un proveedor de LLM

Empecé con Semantic Kernel y lo saqué. Dos problemas puntuales: el conector de Google era alpha y seguía mandando un rol (`function`) que los modelos Gemini más nuevos rechazaban con un error 400, y el conector de pgvector (en preview) no era compatible con versiones más nuevas de una dependencia, con un síntoma peor, que era silencioso: la búsqueda RAG fallaba y el bot contestaba sin conocimiento.

Migré a `Microsoft.Extensions.AI`, la abstracción neutral de Microsoft (`IChatClient`, `AIFunction`), con el SDK oficial de Google debajo y un índice vectorial propio sobre pgvector. Hoy el único proveedor es Gemini, y no voy a decir que cambiar a otro es gratis: hay un banco de pruebas de conformidad que hay que pasar antes de usar un modelo nuevo, y todavía no probé un segundo proveedor de verdad. Pero la arquitectura está pensada para que sumarlo sea agregar una implementación, no reescribir el chat.

## MCP: herramientas y vistas

Las herramientas de un bot no tienen por qué ser solo llamadas HTTP: también pueden venir de un servidor MCP. Chatbot Up puede conectarse a servidores MCP, aplicarles filtros y marcar cuáles tools piden confirmación, y soporta las vistas interactivas de MCP Apps, que muestran tarjetas y formularios dentro del chat (en WhatsApp o Telegram, un link a la misma vista). Una vista no puede ejecutar una herramienta marcada como "pide confirmación": ese camino sigue pasando por el chat y el gate.

El asistente de este sitio funciona así: es un bot de Chatbot Up conectado al servidor MCP público y de solo lectura de nahuel.app, que expone herramientas como `get_profile`, `list_projects` o `get_experience`. Cuando le preguntás por mis proyectos, no responde de memoria: consulta esas herramientas.

## Lo que me quedó

Si me preguntan qué distingue un chatbot de demo de uno que puede hablarle a clientes, mi respuesta es que casi todo lo importante es lo que pasa cuando algo sale mal: cuando no sabe, cuando se enoja el cliente, cuando una acción es irreversible, cuando un negocio se pasa de su cupo. El modelo es solo una pieza; el resto es ingeniería de bordes.

Podés ver qué hace el producto y con qué stack está hecho en la [página del caso de Chatbot Up](/es/proyectos/chatbot-up), y probarlo en [chatbotup.com.ar](https://chatbotup.com.ar/).
