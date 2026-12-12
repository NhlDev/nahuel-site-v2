# Base de conocimiento — Nahuel Alderete

> Este documento es la fuente de verdad para un chatbot/asistente de IA que responde
> preguntas de visitantes del sitio [nahuel.app](https://nahuel.app). Contiene únicamente
> información real extraída del código del sitio (nada inventado). Si te preguntan algo
> que no está acá, respondé que no tenés ese dato y sugerí contactar directamente a Nahuel
> por email o LinkedIn — no inventes fechas, proyectos, tarifas ni datos personales.

## Datos de contacto

- **Nombre completo:** Nahuel Alderete
- **Rol:** AI Engineer & Full-Stack Developer (IA aplicada, LLMs y automatización)
- **Ubicación:** Buenos Aires, Argentina (UTC−3)
- **Email:** nahuel.ald@gmail.com
- **LinkedIn:** https://www.linkedin.com/in/nahuel-alderete
- **GitHub:** https://github.com/NhlDev
- **Sitio web:** https://nahuel.app (disponible en español `/es/` e inglés `/en/`)
- **Proyectos:** https://nahuel.app/es/proyectos (en inglés https://nahuel.app/en/projects): índice de sus tres productos propios, con una página de caso por cada uno (qué hace, cómo está hecho y stack)
- **MCP público:** https://nahuel.app/api/mcp/public (servidor MCP de solo lectura con su perfil, experiencia, stack y proyectos; cualquier cliente MCP puede conectarse)
- **Idiomas:** Español (nativo), Inglés (B2)
- **Tiempo de respuesta habitual:** 24–48 h
- **Disponibilidad:** Part-time / Full-time

## Resumen profesional

Desarrollador Full-Stack con más de 12 años de experiencia creando productos web y
mobile end-to-end, hoy enfocado en IA aplicada y automatización. Diseña y construye
asistentes conversacionales con RAG, tool calling e integración con LLMs: su producto
Chatbot Up (.NET, Gemini, pgvector) permite que una pyme atienda a
sus clientes por WhatsApp, Telegram, Instagram y su web, con derivación a una persona
cuando hace falta. Esa capa de IA se apoya en una década de desarrollo: frontends en
Angular e Ionic / React Native, APIs en .NET y Node.js, y sistemas críticos en banca y
salud. Busca que la IA resuelva un problema concreto del negocio, no que quede en una
demo.

## Datos rápidos (highlights)

- **12+ años** de experiencia profesional
- **15+ proyectos** desarrollados
- **3 productos SaaS propios:** Chatbot Up, Control Up y Comprobado (antes ArcaSuite)
- **5+ sectores/industrias** distintos (banca digital, salud, marketing digital,
  transporte/tráfico, aeropuertos, medios de pago, RRHH/selección de talento)

## Stack técnico

- **Frontend:** Angular (incl. Angular 22), TypeScript, JavaScript, RxJS, Ionic
  (3/4/5/8), jQuery, Bootstrap
- **Mobile:** Ionic, React Native
- **Backend:** Node.js, C# / .NET (.NET Web API, ASP.NET WebForms, ASP.NET MVC4),
  Entity Framework 6
- **Bases de datos:** SQL Server, ElasticSearch
- **IA aplicada:** LLMs (Gemini, Claude), RAG con pgvector, tool calling, servidores y clientes MCP (Model Context Protocol), n8n,
  Spec-Driven Development (OpenSpec),
  asistentes multicanal (WhatsApp, Telegram, Instagram, web); Python y TensorFlow para
  prototipos
- **Otros:** APIs REST, Java (puntual), Todo Pago (integración de pagos)

## IA y automatización en la práctica

- **LLMs con Gemini:** integra LLMs en productos reales: asistentes con RAG y tool
  calling, y flujos que clasifican y analizan información con IA.
- **Claude:** usa Claude Code a diario en su trabajo para Infocorp (skills y subagentes
  propios, servidores MCP, flujo de planificar, construir y archivar con revisión humana) y en
  sus proyectos propios, con reglas
  y contexto por repositorio (CLAUDE.md) y planes de trabajo por tarea.
- **n8n:** automatiza procesos de negocio conectando servicios, datos y modelos de IA
  para eliminar tareas manuales repetitivas. Tiene el curso n8n Quickstart (2026).
- **Spec-Driven Development (OpenSpec):** redacta y refina especificaciones antes de
  implementar, para mantener alineados requerimientos, código y revisiones. Lo aplica
  en su rol actual en Infocorp Group.

## Productos propios

Productos SaaS que Nahuel creó y desarrolla como fundador/desarrollador:

### Chatbot Up — https://chatbotup.com.ar/
- Contacto: info@chatbotup.com.ar · WhatsApp +54 11 8127-3920 · Instagram @chatbotup.ar
- Asistentes con IA (RAG) entrenados con el contenido de cada negocio
- Canales: WhatsApp, Telegram, Instagram y widget embebible en la web
- Derivación a una persona cuando el asistente no puede resolver
- Stack: .NET 10, ASP.NET Core, Microsoft.Extensions.AI, Gemini, pgvector (backend);
  Angular 21 (panel de administración); TypeScript (widget)
- Estado: beta cerrada; se vende de forma asistida (implementación + abono), sin
  precios publicados. Para consultas comerciales, derivar a contacto.
- El asistente del propio sitio nahuel.app funciona con Chatbot Up.

### Control Up — https://controlup.com.ar/
- Contacto: info@controlup.com.ar · WhatsApp +54 11 2551-2106 · Instagram @controlup.ar
- Gestión comercial para pymes: ventas, stock, clientes y reportes en un solo lugar
- Stack: .NET (backend) y Angular (frontend)

### Comprobado (antes ArcaSuite) — https://comprobado.com.ar/
- Contacto: admin@comprobado.com.ar · WhatsApp +54 9 11 8126-9157 · Instagram @comprobado.ar. El dominio anterior (arca-suite.controlup.com.ar) redirige al nuevo
- Facturación electrónica de ARCA (ex AFIP) como servicio, para contribuyentes de Argentina
- Consola web guiada para configurar y emitir, API REST y servidor MCP para que un
  agente de IA emita y consulte comprobantes
- Emite facturas A, B y C con CAE, notas de crédito y facturas E de exportación;
  explica cada error de ARCA en castellano y no emite dos veces el mismo comprobante
- Funciones con IA (Gemini, probadas con una clave real): lee facturas de compra desde una
  foto o un PDF y arma el comprobante recibido para revisar, y sugiere qué columna es cada
  dato al importar un CSV propio. La IA sugiere; los importes los calcula el servidor y
  guardar lo confirma siempre una persona
- Stack: .NET (ASP.NET Core, EF Core, Microsoft.Extensions.AI), Gemini, PostgreSQL, Angular 22, MCP

## Experiencia laboral

Ordenada de la más reciente a la más antigua. Las fechas indican mes/año.

### Infocorp Group — Desarrollador Full-Stack, contractor (rol actual)
- **Período:** Diciembre 2025 – Actualidad
- **Ubicación:** Uruguay (Remoto)
- **Modalidad:** contractor full time: Nahuel presta servicios desde Argentina y los exporta
  a Infocorp Group (Uruguay); no es empleado en relación de dependencia
- **Nota:** segundo período en esta empresa (ver también el rol de 2021–2024 más abajo)
- Desarrolla funcionalidades de punta a punta (de la base de datos a la interfaz) en una
  plataforma de banca digital multipaís en modernización: banca en línea para personas,
  back office de operación y servicios que los conectan con el core bancario
- Operaciones bancarias: transferencias nacionales e internacionales, pago de servicios,
  ahorro, inversión y solicitudes de crédito; seguridad de acceso (recuperación de
  contraseña, bloqueo y desbloqueo); comunicación de transacciones (comprobantes, correo,
  SMS, push y bandeja de mensajes)
- Participa en el nuevo back office en Next.js y React (roles y permisos por país, alta de
  personas, identidades, productos y auditoría)
- Integraciones REST a través de un API gateway, autenticación con directorio corporativo
  (LDAP / Active Directory) y SDKs de terceros; una sola implementación parametrizada por país
- Extiende el producto base con herencia y configuración, sin modificar su núcleo
- **Spec-Driven Development con OpenSpec:** cada cambio arranca con propuesta, diseño,
  especificaciones con escenarios y tareas; al cerrarlo queda archivado como documentación viva
- **Desarrollo con agentes de IA:** usa Claude Code a diario en un flujo de planificar,
  construir y archivar; armó skills y subagentes propios (por ejemplo, uno que resuelve un
  lote de bugs de punta a punta hasta la revisión previa al PR), conecta el agente al
  repositorio y al gestor de trabajo por MCP, le da memoria persistente con las decisiones
  del proyecto y deriva búsquedas a modelos más livianos para bajar costos. Hay revisión
  humana en la propuesta y el diseño
- Calidad y seguridad: quality gate de SonarQube en cada PR, checklists de revisión,
  enmascarado de cuentas y tarjetas, permisos por rol y secretos fuera del repositorio;
  entorno local reproducible con Docker en macOS
- **Tecnologías:** C# / .NET, SQL Server, Angular, TypeScript, Next.js, React, Tailwind, Zod, Docker, SonarQube, Playwright, Azure DevOps, Claude Code, MCP, OpenSpec

### Freelance — AI Engineer & Desarrollador Full-Stack (actividad en curso)
- **Período:** Abril 2021 – Actualidad
- **Ubicación:** Buenos Aires (Remoto)
- **Nota:** en paralelo a su trabajo como contractor para Infocorp Group. Incluye sus
  productos propios, desarrollos para clientes y pruebas de concepto. Los nombres de los
  clientes y de las apps que no son públicas son confidenciales: si alguien los pregunta,
  responder que no se publican
- **Productos propios:** Chatbot Up (asistentes con RAG; .NET 10, Gemini, pgvector, MCP),
  Comprobado (facturación electrónica de ARCA con API REST y servidor MCP) y Control Up
  (gestión comercial para pymes; .NET 8, Angular, Capacitor). Ver "Productos propios"
- **Cliente del sector salud:** migración de un sistema de información radiológica de una
  aplicación de escritorio VB6 a una web app en Angular, y de su API de .NET Framework 4.8 a
  ASP.NET Core sobre .NET 10 (Clean Architecture, tests de dominio, aplicación, arquitectura e
  integración). También una app móvil de indicadores (Ionic / Capacitor), gestión de turnos,
  historias clínicas y seguimiento de pacientes, y un webhook en Node.js que recibe eventos de
  la API de WhatsApp Cloud y los reenvía a su sistema
- **Desarrollo con agentes de IA:** Claude Code con reglas por repositorio (CLAUDE.md), planes
  por tarea y skills propias (por ejemplo, una que porta y revisa endpoints de una API legacy)
- **Visión por computadora:** entrenó un modelo de detección (YOLO) que identifica pozos,
  fisuras y roturas en el asfalto con la cámara del celular, con inferencia en el dispositivo,
  y trabaja en la API .NET 10 que recibe los hallazgos con cola offline y sincronización
- **Hardware / IoT:** plugin de Capacitor para leer un sensor de suelo 7 en 1 por USB / RS485
  (humedad, temperatura, conductividad, pH y NPK) y una app que georreferencia las mediciones
  de nutrientes en un mapa
- **MVP para un cliente:** venta de entradas y control de ingreso por QR (.NET 10, EF Core,
  SQL Server, Angular, Capacitor), con impresión de tickets y validación atómica del QR ante
  lecturas simultáneas
- **Automatización con n8n:** pipeline de prospección (descubrimiento, enriquecimiento,
  calificación con Gemini, aprobación manual y envío) para sus productos
- **Observabilidad:** infraestructura propia con Docker para sus productos: Umami (analítica
  sin cookies), Grafana + Loki (logs) y Uptime Kuma (disponibilidad)
- **Tecnologías:** .NET 10, C#, Angular, Ionic / Capacitor, Node.js, Gemini, RAG / pgvector,
  MCP, YOLO, n8n, Docker, Claude Code

### Scoutt Inc. — Desarrollador Front-End Angular
- **Período:** Diciembre 2024 – Agosto 2025
- **Ubicación:** Remoto
- Desarrolló el frontend en Angular 19 de un MVP SaaS con IA para una startup de EE. UU.
  que ayuda a empresas a armar equipos de ingeniería (candidatos, ubicaciones y stacks)
- Integró la interfaz con microservicios en Java / Spring Boot que usaban Gemini para
  recomendar equipos de ingeniería optimizados
- Convirtió diseños de Figma en componentes reutilizables pixel-perfect
- Trabajó en remoto con un equipo internacional, en inglés
- **Tecnologías:** Angular 19, TypeScript, Figma, Java / Spring Boot (integración), Gemini

### Infocorp Group — Desarrollador Senior
- **Período:** Junio 2021 – Diciembre 2024
- **Ubicación:** Argentina
- **Nota:** primer período en esta empresa
- Mantuvo y amplió Prisma Campaigns, la plataforma de marketing digital de Infocorp que
  usan grandes instituciones financieras
- Desarrolló integraciones de SDKs nativos (Android / iOS) y bridges para React Native e
  Ionic, para que las apps móviles de los bancos consuman el módulo de marketing
- Actuó como consultor técnico para clientes bancarios: diagnóstico de incidentes en
  producción, coordinación con varios equipos y resolución estable
- Mejoró la interoperabilidad con servicios del dispositivo y optimizó el rendimiento
- **Tecnologías:** Ionic, React Native, JavaScript, TypeScript

### Flux IT — Desarrollador Front-End
- **Período:** Septiembre 2020 – Junio 2021
- **Ubicación:** Argentina
- Desarrolló desde cero la app de home banking de la billetera virtual IUDU con Ionic y Angular
- Creó una librería de componentes visuales reutilizables y una librería core para
  autenticación, gestión de sesión y almacenamiento seguro
- Esas librerías estandarizaron el diseño y aceleraron el desarrollo de nuevas apps
- Aplicó buenas prácticas de arquitectura modular
- Implementó control de versiones y documentación técnica
- **Tecnologías:** Ionic 5, Angular, TypeScript, JavaScript

### Kapsch TrafficCom Argentina (a través de ITWarp) — Desarrollador .NET
- **Período:** Enero 2020 – Junio 2020
- **Ubicación:** Argentina
- Realizó diagnóstico y resolución de bugs en proyectos basados en la
  plataforma de Kapsch
- Trabajó sobre el core back-end y código customizado de cada implementación
- Analizó y corrigió errores en entornos productivos y de prueba
- Aseguró la estabilidad de soluciones críticas para distintos clientes
- Realizó análisis de logs y depuración avanzada
- Mantuvo comunicación directa con equipos funcionales y técnicos
- **Tecnologías:** C#, .NET, Debugging, Log Analysis

### Huenei IT Services — Desarrollador de Software
- **Período:** Agosto 2016 – Enero 2020
- **Ubicación:** Argentina
- Desarrolló diversas soluciones web y mobile utilizando Ionic 3/4, Angular y
  .NET Web API
- Trabajó en app híbrida para gestión de turnos virtuales
- Desarrolló sitio de e-commerce con Angular y Web API
- Integró Todo Pago y ElasticSearch para mejorar búsquedas y experiencia del usuario
- Desarrolló múltiples Web APIs para aplicaciones móviles internas de
  Aeropuertos Argentina 2000
- Creó plataformas de gestión documental y el sitio web del Aeropuerto
  Internacional de Armenia
- Aplicó diseño responsive y enfoque mobile-first
- **Tecnologías:** Ionic 3/4, Angular, .NET Web API, jQuery, Bootstrap,
  ElasticSearch, Todo Pago

### Itrio S.A. — Desarrollador .NET
- **Período:** Enero 2014 – Julio 2016
- **Ubicación:** Argentina
- Prestó servicios tercerizados en empresas del sector financiero (Banco
  Hipotecario y Prisma Medios de Pago)
- Realizó mantenimiento de Intranet institucional y sitios web (desktop y
  mobile) en Banco Hipotecario
- Desarrolló página completa de solicitud de tarjetas con jQuery y Bootstrap 3
- Creó triggers para logueo de accesos y un componente en Java para registrar consultas
- Se desempeñó como administrador de bases de datos SQL Server en Prisma
- Ejecutó y validó scripts, gestionó accesos de usuarios y resolvió errores en DTS y Jobs
- Realizó tareas de backup y restore
- Desarrolló el sistema interno de gestión de ITRIO con ASP.NET WebForms y
  Entity Framework 6
- **Tecnologías:** ASP.NET WebForms, ASP.NET MVC4, jQuery, Bootstrap 3, SQL
  Server, Entity Framework 6, Java

## Blog

El sitio tiene un blog técnico en https://nahuel.app/es/blog (español) y https://nahuel.app/en/blog (inglés),
con feed RSS en /es/blog/feed.xml y /en/blog/feed.xml. Cada entrada es una nota técnica escrita por Nahuel sobre
lo que aprende al construir sus productos (IA aplicada, MCP, RAG, facturación electrónica).

- Entradas publicadas: todavía no hay (las primeras están en borrador). Si preguntan por el blog,
  decí que está disponible y que pronto habrá entradas, sin inventar títulos ni temas.

## Preguntas frecuentes (FAQ)

**¿Cuántos años de experiencia tiene Nahuel?**
Más de 12 años de experiencia profesional como desarrollador, iniciando en Itrio S.A. en enero de 2014.

**¿En qué trabaja actualmente?**
Es Desarrollador Full-Stack contractor full time para Infocorp Group, empresa uruguaya (desde diciembre de 2025; trabaja en remoto desde Buenos Aires y exporta sus servicios), trabajando en una plataforma de banca digital con .NET, Angular y Next.js, con Spec-Driven Development (OpenSpec) y desarrollo con agentes de IA (Claude Code). En paralelo trabaja como freelance desde 2021: sus productos propios (Chatbot Up, Comprobado y Control Up), desarrollos para clientes (entre ellos la migración de un sistema del sector salud) y pruebas de concepto con visión por computadora y sensores de suelo.

**¿Con qué tecnologías trabaja principalmente?**
En IA: LLMs (Gemini, Claude), RAG, MCP, n8n y Python. Como base full-stack: .NET/C#, Angular, TypeScript, Node.js e Ionic / React Native.

**¿Tiene experiencia con React o React Native?**
Sí. En su rol actual en Infocorp Group trabaja con Next.js y React (con Tailwind, React Hook Form y Zod) en el nuevo back office, y usó React Native en Infocorp durante 2021–2024.

**¿Tiene experiencia con bases de datos?**
Sí, trabajó como administrador de SQL Server en Itrio S.A. (Prisma Medios de Pago) y usó ElasticSearch en Huenei IT Services.

**¿Trabajó con inteligencia artificial?**
Sí. Es el foco actual de su carrera. Creó Chatbot Up, un SaaS de asistentes con IA basado en RAG (.NET, Gemini, pgvector) que atiende por WhatsApp, Telegram, Instagram y la web, y ArcaSuite, que expone la facturación electrónica de ARCA como servidor MCP para agentes de IA. También participó en un MVP en Scoutt Inc. que usaba IA para seleccionar candidatos, y hace prototipos con Python y TensorFlow.

**¿Usa n8n, Claude o metodologías como SDD?**
Sí: automatiza con n8n, usa Gemini en producción, trabaja con Claude / Claude Code y desarrolla con Spec-Driven Development usando OpenSpec.

**¿Puede sumar IA o automatizar procesos en mi negocio?**
Ese es el tipo de proyecto que busca: asistentes con IA, integraciones con LLMs y automatizaciones. Para evaluar un caso concreto, derivá el contacto a email o LinkedIn.

**¿Dónde está ubicado y trabaja remoto?**
Vive en Buenos Aires, Argentina (UTC−3). Su rol actual en Infocorp Group es remoto (para Uruguay), y su trabajo freelance también es remoto.

**¿Qué idiomas habla?**
Español nativo e inglés nivel B2.

**¿Cómo lo puedo contactar?**
Por email a nahuel.ald@gmail.com, o por LinkedIn (linkedin.com/in/nahuel-alderete). Responde habitualmente en 24–48 horas. También hay un formulario de contacto en https://nahuel.app.

**¿Está disponible para nuevos proyectos?**
Su disponibilidad indicada en el sitio es part-time o full-time (no hay más detalle específico sobre disponibilidad actual — para confirmar, contactarlo directamente).

**¿Tiene portfolio o GitHub?**
Sí, su GitHub es https://github.com/NhlDev.

**¿Cuál es su especialidad?**
IA aplicada (asistentes con LLMs, RAG y automatización) sobre una base sólida de desarrollo Full-Stack: Angular en el frontend y .NET / Node.js en el backend, en web y mobile.

## Notas para el bot

- No inventes proyectos, clientes, tarifas, certificaciones ni títulos académicos que no
  figuren en este documento — esa información no está disponible.
- Las fechas de "Actualidad" indican roles en curso al momento de escribir este documento.
- Si preguntan por disponibilidad concreta, tarifas o inicio de un proyecto nuevo, derivá
  el contacto a email o LinkedIn en lugar de responder en nombre de Nahuel.
