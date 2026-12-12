---
title: "Facturar en ARCA desde un agente de IA: cómo lo resolví con MCP"
description: "Cómo el servidor MCP de Comprobado deja que un agente de IA emita y consulte facturas de ARCA sin facturar dos veces ni inventar importes."
date: 2026-12-11
tags: [comprobado, mcp, arca, ia]
draft: true
---

Cuando empecé a pensar en que un agente de IA emitiera facturas electrónicas, lo primero que me incomodó fue la asimetría: una factura con CAE es irreversible. Si el modelo se equivoca en un importe o repite una llamada, no hay "deshacer"; hay una nota de crédito y una explicación incómoda al contador. Así que el diseño de la integración de [Comprobado](https://comprobado.com.ar/) (antes ArcaSuite) con agentes arrancó por ahí: no por lo que el agente *puede* hacer, sino por lo que *no debería poder* hacer mal.

En este artículo cuento cómo quedó el servidor MCP de Comprobado, qué decisiones tomé y por qué. Es la versión técnica de lo que está resumido en la [página del caso](/es/proyectos/comprobado).

## Por qué MCP y no solo una API REST

Comprobado ya tiene una API REST para integrar sistemas. Un agente podría usarla, pero tendría que leer documentación, armar requests a mano y decidir solo el orden de las llamadas. MCP (Model Context Protocol) resuelve otra cosa: le ofrece al agente un catálogo de herramientas con nombre, parámetros y descripción, que el cliente (Claude, Cursor, VS Code o un agente propio) ya sabe invocar.

La ventaja práctica es que puedo diseñar las herramientas pensando en el agente y no en un desarrollador. Por ejemplo, una herramienta puede devolver los errores ya explicados en castellano y otra puede ser la que hay que llamar primero para saber en qué condición fiscal y ambiente se está operando. La guía del producto lista unas treinta herramientas, pero el corazón son pocas.

El servidor vive en el mismo API (`POST /mcp`, transporte Streamable HTTP, sin sesión en el servidor) y pasa por las mismas reglas que el REST: la cuenta tiene que estar activa, el contribuyente habilitado y la cuota mensual disponible.

## Las herramientas que importan

El flujo recomendado para emitir son cuatro pasos:

```
1. estado_contribuyente       -> condición frente al IVA y ambiente (homologación o producción)
2. previsualizar_comprobante  -> valida, calcula y devuelve un resumen + previewId
3. (el agente le muestra el resumen a la persona y pide confirmación explícita)
4. emitir_comprobante         -> recibe solo el previewId y obtiene el CAE
```

Alrededor de eso hay herramientas de consulta: `consultar_comprobante`, `listar_comprobantes`, `ultimo_numero`, `consultar_contribuyente` (busca un CUIT en el padrón de ARCA), y herramientas de "copiloto contable" de solo lectura como `resumen_ventas`, `iva_debito` o `preparar_nota_credito`. Para anular, el camino es una nota de crédito: se previsualiza y se emite como cualquier otro comprobante.

También hay tres prompts (`facturar`, `anular` y `cierre_del_mes`) que son atajos que el cliente le ofrece al usuario; cada uno dicta el flujo con previsualización y confirmación antes de emitir.

## Los importes los calcula el servidor, nunca el modelo

Esta es la regla que más me importa. Un modelo de lenguaje no es una calculadora fiscal: puede redondear mal, confundir exento con no gravado o sumar de más. Por eso el agente no manda totales; manda datos (cliente, renglones, cantidades, precios) y el servidor resuelve el tipo de comprobante, el IVA y los importes. Lo que devuelve `previsualizar_comprobante` es lo que se va a emitir.

Lo mismo vale para los informes. `resumen_ventas` e `iva_debito` devuelven totales ya sumados y redondeados por Comprobado, y la guía le indica al agente que los cite tal cual, sin recalcularlos. Además aclaro que son información de gestión, no una declaración fiscal.

## Por qué una persona confirma siempre

El paso 3 del flujo es una convención del diseño, y conviene ser claro sobre qué fuerza el servidor y qué no. El servidor no puede saber si el agente le preguntó de verdad a una persona. Lo que sí garantiza es esto:

- `emitir_comprobante` no acepta un request arbitrario: solo recibe el `previewId` de una previsualización anterior y no permite modificar los datos después.
- Ese `previewId` vence a los 10 minutos y vive en memoria del servidor: si el API se reinicia, hay que volver a previsualizar.
- Emitir exige un permiso específico en la clave (`invoice:write:mcp`). Una clave sin ese permiso solo consulta y previsualiza.
- Las claves MCP y las de API no son intercambiables: una clave de API en `/mcp` responde 403, y al revés.
- Cambiar el estado de cobro de un comprobante (`registrar_cobro`) exige un permiso aparte y la confirmación explícita de la persona.

La confirmación humana queda, entonces, del lado del cliente y del prompt, y la guía de la herramienta lo dice sin vueltas: en producción, pedí siempre confirmación humana. Mientras se prueba, lo razonable es dejar al contribuyente en homologación, que es el ambiente de pruebas de ARCA.

## No facturar dos veces

El peor error posible en un sistema que emite facturas es duplicar una. Hay dos capas de defensa.

La primera es la idempotencia. Repetir el mismo `previewId` en `emitir_comprobante` devuelve el mismo comprobante, no emite otro. En la API REST el equivalente es el header `Idempotency-Key`: repetir la misma clave no factura dos veces, y reutilizarla con otro contenido responde 409.

La segunda es más sutil y es la que me costó más diseñar: qué hacer cuando ARCA no responde. Si hay un timeout mientras se pide el CAE, no sé si ARCA llegó a autorizar el comprobante o no. Reintentar a ciegas podría duplicarlo; dar por fallida la emisión podría dejar una factura autorizada que nadie registró. Entonces el comprobante queda en estado `incierto`, y la regla es no reintentar. `consultar_comprobante` lo reconcilia contra ARCA consultando el comprobante por su número.

Las reglas de esa reconciliación son estrictas a propósito:

- Solo un código de "no existe" de ARCA cuenta como prueba de que no se emitió.
- Un incierto pasa a rechazado únicamente después de una gracia de cinco minutos y si el último número autorizado por ARCA es menor al del comprobante.
- La consulta se hace en el ambiente del comprobante, no en el que tenga el contribuyente en ese momento.

El agente no tiene que entender nada de esto: le alcanza con saber que un comprobante incierto no se reenvía, se consulta.

## Errores de ARCA en castellano claro

ARCA devuelve errores con códigos y mensajes que no siempre ayudan a quien no es contador ni desarrollador. Cada falla de una herramienta llega al agente como un JSON con dos partes. `humano` trae un código propio, un título, el detalle, cómo solucionarlo, quién tiene que actuar (usuario, contador, integrador o soporte), si es reintentable y qué campo del request tiene el problema. `arca` trae el error crudo de ARCA, sin tocar, para quien necesite verlo.

La idea es que el agente le explique al usuario lo de `humano` y no improvise. Para los códigos de la factura de exportación (WSFEX), los 93 códigos del manual oficial están traducidos. Y hay una herramienta, `explicar_error`, que explica un código; si el código no está documentado, lo dice en lugar de inventar una explicación.

## Los clientes SOAP de ARCA, escritos a mano

ARCA expone sus servicios por SOAP. Para Comprobado escribí el cliente propio en .NET en vez de generar uno con herramientas: WSAA para la autenticación con el certificado del contribuyente (un ticket por servicio), WSFEv1 para las facturas comunes y WSFEX para las de exportación, con un componente que elige el servicio según el tipo de comprobante.

El plan inicial del proyecto fue usar `HttpClient` y plantillas XML en lugar de WCF, para controlar el XML exacto, registrar el intercambio crudo y no pelear con WCF en Linux. Dos detalles que aprendí en el camino: el orden de los campos SOAP lo manda el WSDL oficial y no la memoria (por eso los WSDL están versionados en el repo), y un login rechazado por WSAA tarda unos diez segundos, así que el sistema recuerda la falla un minuto para no seguir golpeando a ARCA.

El intercambio SOAP completo queda registrado, cifrado, y se puede ver desde la consola web a partir del identificador de la llamada que viene en el error. Para que el agente (o vos) puedan depurar sin adivinar.

## Qué me llevé

Si tuviera que resumir el diseño en una frase: el agente propone, el servidor calcula y valida, y una persona decide. Todo lo demás son detalles para que cada una de esas tres piezas no pueda hacer más de lo que le corresponde.

Si querés ver cómo está armado el producto, la [página del caso de Comprobado](/es/proyectos/comprobado) cuenta qué hace y con qué stack está hecho, y el servicio está en [comprobado.com.ar](https://comprobado.com.ar/).
