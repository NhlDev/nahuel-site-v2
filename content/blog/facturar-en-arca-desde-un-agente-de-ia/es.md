---
title: "Facturar en ARCA desde un agente de IA: cómo lo resolví con MCP"
description: "Cómo el servidor MCP de Comprobado deja que un agente de IA emita y consulte facturas de ARCA sin facturar dos veces ni inventar importes."
date: 2026-12-11
tags: [comprobado, mcp, arca, ia]
cover: cover.jpg
draft: false
---

Una factura con CAE no se puede borrar. Si sale mal, la única salida es una nota de crédito y explicarle al contador qué pasó. Con eso en mente empecé a pensar cómo dejar que un agente de IA facture con [Comprobado](https://comprobado.com.ar/) (antes ArcaSuite), y lo primero que me pregunté fue qué cosas el agente no tenía que poder hacer mal.

Acá cuento cómo quedó el servidor MCP y por qué lo armé así. Si querés el resumen del producto, está en la [página del caso](/es/proyectos/comprobado).

![Sección "Ventajas" de la landing de Comprobado con cuatro tarjetas: errores que se entienden, nunca factura dos veces, practicá sin riesgo y tus datos protegidos](ventajas-comprobado.jpg "Lo que la landing de Comprobado le promete a quien factura. Este artículo cuenta cómo se cumple cuando quien factura es un agente.")

## Por qué MCP si ya había una API

Comprobado tiene una API REST, y un agente la podría usar. Pero tendría que leer la documentación, armar los requests y adivinar en qué orden llamar a cada cosa. MCP (Model Context Protocol) le da al agente un catálogo de herramientas con nombre, parámetros y descripción, y clientes como Claude, Cursor o VS Code ya saben usarlas.

Eso me dejó diseñar las herramientas para el agente. Por ejemplo, hay una que conviene llamar primero para saber la condición fiscal del contribuyente y si estás en homologación o en producción, y los errores ya vienen explicados. La guía lista unas treinta herramientas, aunque para facturar se usan pocas.

El servidor está en la misma API (`POST /mcp`, Streamable HTTP, sin sesión) y tiene las mismas reglas que el REST: cuenta activa, contribuyente habilitado y cuota del mes disponible.

## El flujo para emitir

Son cuatro pasos:

```
1. estado_contribuyente       -> condición frente al IVA y ambiente
2. previsualizar_comprobante  -> valida, calcula y devuelve un resumen con un previewId
3. el agente le muestra el resumen a la persona y le pide que confirme
4. emitir_comprobante         -> recibe solo el previewId y pide el CAE
```

Para consultar están `consultar_comprobante`, `listar_comprobantes`, `ultimo_numero` y `consultar_contribuyente`, que busca un CUIT en el padrón de ARCA. También hay herramientas de solo lectura para la parte contable, como `resumen_ventas`, `iva_debito` y `preparar_nota_credito`. Para anular una factura se emite una nota de crédito, con el mismo flujo de previsualizar y confirmar.

![Tabla de herramientas del MCP en la documentación de Comprobado: estado_contribuyente, consultar_contribuyente, previsualizar_comprobante, emitir_comprobante, consultar_comprobante, listar_comprobantes y ultimo_numero, cada una con lo que hace](mcp-herramientas.jpg "Parte de la tabla de herramientas, tal como está en la documentación pública del MCP.")

Además el servidor ofrece tres prompts (`facturar`, `anular` y `cierre_del_mes`). Son atajos que el cliente le muestra al usuario, y los tres pasan por la previsualización antes de emitir.

## Las cuentas las hace el servidor

Un modelo de lenguaje puede redondear mal o confundir exento con no gravado. Por eso el agente nunca manda totales. Manda el cliente, los renglones, las cantidades y los precios, y el servidor decide el tipo de comprobante y calcula el IVA y los importes. Lo que devuelve `previsualizar_comprobante` es exactamente lo que se va a emitir.

Con los informes hice lo mismo. `resumen_ventas` e `iva_debito` devuelven los totales ya sumados y redondeados, y la guía le pide al agente que los repita tal cual. También aclara que son números de gestión y no una declaración fiscal.

## Quién confirma

El paso 3 depende del cliente. El servidor no tiene forma de saber si el agente le preguntó de verdad a alguien. Lo que sí controla:

- `emitir_comprobante` solo acepta el `previewId` de una previsualización. Los datos no se pueden cambiar después.
- El `previewId` dura 10 minutos y vive en memoria. Si la API se reinicia, hay que previsualizar de nuevo.
- Para emitir, la clave necesita el permiso `invoice:write:mcp`. Sin él, el agente solo consulta y previsualiza.
- Una clave de API no sirve en `/mcp` ni al revés: responde 403.
- Marcar una factura como cobrada (`registrar_cobro`) pide otro permiso y la confirmación explícita de la persona.

![Sección "Qué protege" de la documentación del MCP de Comprobado: solo emite lo previsualizado, solo entra con una clave de tipo MCP, respeta el cupo mensual y es idempotente](mcp-que-protege.jpg "Las mismas garantías, resumidas en la documentación del MCP para quien lo conecta.")

La guía del MCP recomienda pedir siempre confirmación en producción. Mientras probás, lo mejor es dejar al contribuyente en homologación, el ambiente de pruebas de ARCA.

## Que la misma factura no salga dos veces

Repetir el mismo `previewId` en `emitir_comprobante` devuelve el comprobante que ya se emitió. En la API REST pasa lo mismo con el header `Idempotency-Key`, y si reusás la clave con otro contenido responde 409.

Lo que más me costó fue el timeout. Si ARCA no contesta mientras pido el CAE, no sé si autorizó la factura. Si reintento, la puedo duplicar. Si la doy por fallida, puede quedar una factura autorizada que nadie registró. Así que el comprobante queda en estado `incierto` y no se reintenta: `consultar_comprobante` le pregunta a ARCA por ese número y lo reconcilia.

Las reglas de esa reconciliación son estrictas. Solo un código de "no existe" de ARCA prueba que la factura no salió. Un incierto pasa a rechazado recién después de cinco minutos y si el último número autorizado en ARCA es menor. Y la consulta se hace en el ambiente donde se emitió, aunque el contribuyente haya cambiado de ambiente después.

El agente no necesita saber nada de esto. Le alcanza con saber que un comprobante incierto se consulta y no se vuelve a mandar.

## Los errores de ARCA

Los mensajes de ARCA son difíciles de entender si no sos contador. Cuando una herramienta falla, el agente recibe un JSON con dos partes. En `humano` va un código propio, un título, qué pasó, cómo se arregla, quién tiene que hacer algo (el usuario, el contador, el integrador o soporte), si se puede reintentar y qué campo está mal. En `arca` va el error original, sin tocar.

El agente le explica al usuario lo que dice `humano`. Para la factura de exportación (WSFEX) traduje los 93 códigos del manual oficial. Y `explicar_error` explica un código puntual; si no está documentado, lo dice.

## Los clientes SOAP

Los servicios de ARCA son SOAP. En vez de generar el cliente con herramientas, lo escribí en .NET: WSAA para autenticarse con el certificado del contribuyente (un ticket por servicio), WSFEv1 para las facturas comunes y WSFEX para las de exportación. Según el tipo de comprobante se usa uno u otro.

Desde el principio decidí usar `HttpClient` y plantillas XML en lugar de WCF. Así controlo el XML exacto, puedo guardar el intercambio crudo y no tengo que pelearme con WCF en Linux. En el camino aprendí que el orden de los campos lo define el WSDL oficial (por eso están versionados en el repo) y que un login rechazado en WSAA tarda unos diez segundos, así que el sistema recuerda la falla durante un minuto para no insistir.

Cada intercambio SOAP queda guardado y cifrado. Desde la consola web se busca con el identificador de la llamada que viene en el error, y así se puede ver qué se mandó y qué contestó ARCA.

## Para cerrar

En este diseño el agente propone, el servidor calcula y valida, y emitir queda en manos de una persona. Casi todo lo demás que conté sirve para que ninguna de esas tres partes pueda pasarse de su rol.

En la [página del caso de Comprobado](/es/proyectos/comprobado) está qué hace el producto y con qué está hecho. El servicio está en [comprobado.com.ar](https://comprobado.com.ar/).
