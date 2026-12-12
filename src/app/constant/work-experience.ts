export interface WorkExperience {
    company: string;
    position: string;
    startDate: Date;
    endDate: Date | null;
    responsibilities: string[];
    technologiesUsed: string[];
    location: string;
    icon?: string;
    companyColor?: string;
}

export const workExperiences: { [lang: string]: WorkExperience[] } = {
    'es-AR': [
        {
            company: "Infocorp Group",
            position: "Desarrollador Full-Stack (contractor)",
            startDate: new Date(2025, 11, 1), // Diciembre 2025
            endDate: null,
            responsibilities: [
                "Desarrollo funcionalidades de punta a punta, de la base de datos a la interfaz, en una plataforma de banca digital multipaís en modernización: banca en línea, back office y servicios hacia el core bancario",
                "Trabajo con Claude Code en un flujo de planificar, construir y archivar: skills y subagentes propios, servidores MCP conectados al repositorio y al gestor de tareas, y revisión humana en la propuesta y el diseño",
                "Aplico Spec-Driven Development con OpenSpec: cada cambio arranca con propuesta, diseño, especificaciones con escenarios y tareas, y al cerrarse queda como documentación viva",
                "Construyo operaciones bancarias (transferencias nacionales e internacionales, pago de servicios, ahorro, inversión y créditos), seguridad de acceso y la comunicación de cada transacción por comprobante, correo, SMS y push",
                "Participo en el nuevo back office en Next.js y React, incluido el esquema de roles y permisos por país",
                "Integro servicios REST a través de un API gateway y autenticación con directorio corporativo, y extiendo el producto base con herencia y configuración, sin modificar su núcleo",
                "Cuido la calidad y la seguridad: quality gate de SonarQube en cada PR, enmascarado de datos sensibles y un entorno local reproducible en contenedores"
            ],
            technologiesUsed: [".NET", "C#", "SQL Server", "Angular", "Next.js", "React", "TypeScript", "Claude Code", "MCP", "Spec-Driven Development (OpenSpec)"],
            location: "Uruguay (Remoto)",
            icon: "icorp.png",
            companyColor: "#2196f3"
        },
        {
            company: "Freelance",
            position: "AI Engineer & Desarrollador Full-Stack",
            startDate: new Date(2021, 3, 1), // Abril 2021
            endDate: null,
            responsibilities: [
                "Creo y opero mis propios productos con IA: Chatbot Up, asistentes con RAG para WhatsApp, Telegram, Instagram y la web (.NET 10, Gemini y pgvector), y Comprobado, facturación electrónica de ARCA con API REST y un servidor MCP para agentes de IA",
                "Para un cliente del sector salud migro un sistema de información radiológica de una aplicación de escritorio en VB6 a una web app en Angular, y su API de .NET Framework 4.8 a ASP.NET Core sobre .NET 10, con tests de dominio, aplicación, arquitectura e integración",
                "Desarrollo con agentes de IA: Claude Code con reglas por repositorio (CLAUDE.md), planes de trabajo por tarea y skills propias, por ejemplo una que porta y revisa endpoints de la API legacy a la nueva",
                "Control Up: gestión comercial para pymes con punto de venta, inventario, sucursales y app para Android (.NET 8, Angular y Capacitor)",
                "Para ese mismo cliente desarrollo también una app móvil de indicadores (Ionic / Capacitor), gestión de turnos, historias clínicas y seguimiento de pacientes, y un webhook en Node.js que recibe los eventos de la API de WhatsApp Cloud y los reenvía a su sistema",
                "Visión por computadora: entrené un modelo de detección (YOLO) que identifica pozos y fisuras en el asfalto desde la cámara del celular, con inferencia en el dispositivo, y trabajo en la API .NET 10 que recibe los hallazgos con sincronización offline",
                "Hardware e IoT: desarrollé un plugin de Capacitor que lee un sensor de suelo 7 en 1 por USB / RS485 y una app que georreferencia las mediciones de nutrientes (NPK) en un mapa",
                "MVP para un cliente: venta de entradas y control de ingreso por QR, con .NET 10, Angular y Capacitor, impresión de tickets y validación de QR que soporta lecturas simultáneas",
                "Automatización con n8n: un pipeline de prospección para mis productos que descubre, enriquece y califica leads con Gemini, con aprobación manual antes de enviar",
                "Infraestructura propia de observabilidad para mis productos con Docker: analítica sin cookies (Umami), logs (Grafana y Loki) y monitoreo de disponibilidad (Uptime Kuma)"
            ],
            technologiesUsed: [".NET 10", "C#", "Angular", "Ionic / Capacitor", "Gemini", "RAG / pgvector", "MCP", "YOLO", "n8n", "Docker", "Claude Code"],
            location: "Buenos Aires (Remoto)",
            icon: "freelance.jpg",
            companyColor: '#fe930f'
        },
        {
            company: "Scoutt Inc.",
            position: "Desarrollador Front-End Angular",
            startDate: new Date(2024, 11, 1), // Diciembre 2024
            endDate: new Date(2025, 7, 1),
            responsibilities: [
                "Desarrollé el frontend en Angular 19 de un MVP SaaS con IA para una startup de EE. UU., que ayuda a empresas a armar equipos de ingeniería: selección de candidatos, ubicaciones y stacks",
                "Integré la interfaz con microservicios en Java / Spring Boot que usaban Gemini para recomendar equipos de ingeniería optimizados",
                "Convertí diseños de Figma en componentes reutilizables pixel-perfect, priorizando velocidad de entrega, escalabilidad y experiencia de usuario",
                "Trabajé en remoto con un equipo internacional, en inglés"
            ],
            technologiesUsed: ["Angular 19", "TypeScript", "Figma", "Java / Spring Boot", "Gemini"],
            location: "Remoto",
            icon: "scoutt_co.jpg",
            companyColor: "#36f"
        },
        {
            company: "Infocorp Group",
            position: "Desarrollador Senior",
            startDate: new Date(2021, 5, 1), // Junio 2021
            endDate: new Date(2024, 11, 31), // Diciembre 2024
            responsibilities: [
                "Mantuve y amplié Prisma Campaigns, la plataforma de marketing digital de Infocorp que usan grandes instituciones financieras",
                "Desarrollé integraciones de SDKs nativos (Android / iOS) y bridges para React Native e Ionic, para que las apps móviles de los bancos consuman el módulo de marketing",
                "Actué como consultor técnico para clientes bancarios: diagnóstico de incidentes en producción, coordinación con varios equipos y resolución estable",
                "Mejoré la interoperabilidad con servicios del dispositivo y optimicé el rendimiento de funciones críticas"
            ],
            technologiesUsed: ["Ionic", "React Native", "JavaScript", "TypeScript"],
            location: "Argentina",
            icon: "icorp.png",
            companyColor: "#2196f3"
        },
        {
            company: "Flux IT",
            position: "Desarrollador Front-End",
            startDate: new Date(2020, 8, 1), // Septiembre 2020
            endDate: new Date(2021, 5, 30), // Junio 2021
            responsibilities: [
                "Desarrollé desde cero la app de home banking de la billetera virtual IUDU con Ionic y Angular",
                "Creé una librería de componentes visuales reutilizables y una librería core para autenticación, gestión de sesión y almacenamiento seguro",
                "Con esas librerías se estandarizó el diseño y se aceleró el desarrollo de nuevas apps",
                "Apliqué buenas prácticas de arquitectura modular",
                "Implementé control de versiones y documentación técnica"
            ],
            technologiesUsed: ["Ionic 5", "Angular", "TypeScript", "JavaScript"],
            location: "Argentina",
            icon: "flux_it.png",
            companyColor: "#326ae7"
        },
        {
            company: "Kapsch TrafficCom Argentina (a través de ITWarp)",
            position: "Desarrollador .NET",
            startDate: new Date(2020, 0, 1), // Enero 2020
            endDate: new Date(2020, 5, 30), // Junio 2020
            responsibilities: [
                "Realicé diagnóstico y resolución de bugs en proyectos basados en la plataforma de Kapsch",
                "Trabajé sobre el core back-end y código customizado de cada implementación",
                "Analicé y corregí errores en entornos productivos y de prueba",
                "Aseguré la estabilidad de soluciones críticas para distintos clientes",
                "Realicé análisis de logs y depuración avanzada",
                "Mantuve comunicación directa con equipos funcionales y técnicos"
            ],
            technologiesUsed: ["C#", ".NET", "Debugging", "Log Analysis"],
            location: "Argentina",
            icon: "kapsch.jpg",
            companyColor: "#eaca3e"
        },
        {
            company: "Huenei IT Services",
            position: "Desarrollador de Software",
            startDate: new Date(2016, 7, 1), // Agosto 2016
            endDate: new Date(2020, 0, 31), // Enero 2020
            responsibilities: [
                "Desarrollé diversas soluciones web y mobile utilizando Ionic 3/4, Angular y .NET Web API",
                "Trabajé en app híbrida para gestión de turnos virtuales",
                "Desarrollé sitio de e-commerce con Angular y Web API",
                "Integré Todo Pago y ElasticSearch para mejorar búsquedas y experiencia del usuario",
                "Desarrollé múltiples Web APIs para aplicaciones móviles internas de Aeropuertos Argentina 2000",
                "Creé plataformas de gestión documental y sitio web del Aeropuerto Internacional de Armenia",
                "Apliqué diseño responsive y enfoque mobile-first"
            ],
            technologiesUsed: ["Ionic 3/4", "Angular", ".NET Web API", "jQuery", "Bootstrap", "ElasticSearch", "Todo Pago"],
            location: "Argentina",
            icon: "huenei.webp",
            companyColor: "#f08830"
        },
        {
            company: "Itrio S.A.",
            position: "Desarrollador .NET",
            startDate: new Date(2014, 0, 1), // Enero 2014
            endDate: new Date(2016, 6, 31), // Julio 2016
            responsibilities: [
                "Presté servicios tercerizados en empresas del sector financiero (Banco Hipotecario y Prisma Medios de Pago)",
                "Realicé mantenimiento de Intranet institucional y sitios web (desktop y mobile) en Banco Hipotecario",
                "Desarrollé página completa de solicitud de tarjetas con jQuery y Bootstrap 3",
                "Creé triggers para logueo de accesos y componente en Java para registrar consultas",
                "Me desempeñé como administrador de bases de datos SQL Server en Prisma",
                "Ejecuté y validé scripts, gestioné accesos de usuarios y resolví errores en DTS y Jobs",
                "Realicé tareas de backup y restore",
                "Desarrollé sistema interno de gestión de ITRIO con ASP.NET WebForms y Entity Framework 6"
            ],
            technologiesUsed: ["ASP.NET WebForms", "ASP.NET MVC4", "jQuery", "Bootstrap 3", "SQL Server", "Entity Framework 6", "Java"],
            location: "Argentina",
            icon: "itrio_sa_logo.jpg",
            companyColor: "#76c042"
        }
    ],
    'en-US': [
        {
            company: "Infocorp Group",
            position: "Full-Stack Developer (contractor)",
            startDate: new Date(2025, 11, 1), // December 2025
            endDate: null,
            responsibilities: [
                "I build end-to-end features, from the database to the UI, on a multi-country digital banking platform under modernization: online banking, back office and the services that connect them to the core banking system",
                "I work with Claude Code in a plan–build–archive workflow: custom skills and subagents, MCP servers connected to the repository and the issue tracker, and human review of the proposal and design",
                "I apply Spec-Driven Development with OpenSpec: every change starts with a proposal, design, specs with scenarios and tasks, and once closed it stays as living documentation",
                "I build banking operations (domestic and international transfers, bill payments, savings, investments and loans), access security and how each transaction is communicated: receipts, email, SMS and push",
                "I take part in building the new back office in Next.js and React, including the per-country roles and permissions model",
                "I integrate REST services through an API gateway and corporate directory authentication, and extend the base product through inheritance and configuration without modifying its core",
                "I look after quality and security: a SonarQube quality gate on every PR, masking of sensitive data and a reproducible containerized local environment"
            ],
            technologiesUsed: [".NET", "C#", "SQL Server", "Angular", "Next.js", "React", "TypeScript", "Claude Code", "MCP", "Spec-Driven Development (OpenSpec)"],
            location: "Uruguay (Remote)",
            icon: "icorp.png",
            companyColor: "#2196f3"
        },
        {
            company: "Freelance",
            position: "AI Engineer & Full-Stack Developer",
            startDate: new Date(2021, 3, 1), // April 2021
            endDate: null,
            responsibilities: [
                "I build and run my own AI products: Chatbot Up, RAG assistants for WhatsApp, Telegram, Instagram and the web (.NET 10, Gemini and pgvector), and Comprobado, ARCA e-invoicing for Argentina with a REST API and an MCP server for AI agents",
                "For a healthcare client I'm migrating a radiology information system from a VB6 desktop application to an Angular web app, and its API from .NET Framework 4.8 to ASP.NET Core on .NET 10, with domain, application, architecture and integration tests",
                "I develop with AI agents: Claude Code with per-repository rules (CLAUDE.md), per-task work plans and custom skills, such as one that ports and reviews endpoints from the legacy API to the new one",
                "Control Up: business management for SMBs with point of sale, inventory, branches and an Android app (.NET 8, Angular and Capacitor)",
                "For the same client I also build a mobile KPI app (Ionic / Capacitor), appointment scheduling, medical records and patient follow-up, and a Node.js webhook that receives WhatsApp Cloud API events and forwards them to their system",
                "Computer vision: I trained a detection model (YOLO) that spots potholes and cracks in the road from a phone camera, with on-device inference, and work on the .NET 10 API that receives the findings with offline sync",
                "Hardware and IoT: I built a Capacitor plugin that reads a 7-in-1 soil sensor over USB / RS485 and an app that maps geotagged soil nutrient (NPK) readings",
                "MVP for a client: ticket sales and QR entry control, with .NET 10, Angular and Capacitor, ticket printing and QR validation that handles simultaneous scans",
                "Automation with n8n: a prospecting pipeline for my products that discovers, enriches and scores leads with Gemini, with manual approval before sending",
                "Self-hosted observability for my products with Docker: cookieless analytics (Umami), logs (Grafana and Loki) and uptime monitoring (Uptime Kuma)"
            ],
            technologiesUsed: [".NET 10", "C#", "Angular", "Ionic / Capacitor", "Gemini", "RAG / pgvector", "MCP", "YOLO", "n8n", "Docker", "Claude Code"],
            location: "Buenos Aires (Remote)",
            icon: "freelance.jpg",
            companyColor: '#fe930f'
        },
        {
            company: "Scoutt Inc.",
            position: "Angular Front-End Developer",
            startDate: new Date(2024, 11, 1), // December 2024
            endDate: new Date(2025, 7, 1),
            responsibilities: [
                "Built the Angular 19 frontend of an AI-powered SaaS MVP for a US startup that helps companies assemble engineering teams: candidate selection, locations and stacks",
                "Integrated the UI with Java / Spring Boot microservices that used Gemini to recommend optimized engineering teams",
                "Turned Figma designs into pixel-perfect reusable components, focusing on delivery speed, scalability and user experience",
                "Worked remotely with an international team, in English"
            ],
            technologiesUsed: ["Angular 19", "TypeScript", "Figma", "Java / Spring Boot", "Gemini"],
            location: "Remote",
            icon: "scoutt_co.jpg",
            companyColor: "#36f"
        },
        {
            company: "Infocorp Group",
            position: "Senior Developer",
            startDate: new Date(2021, 5, 1), // June 2021
            endDate: new Date(2024, 11, 31), // December 2024
            responsibilities: [
                "Maintained and extended Prisma Campaigns, Infocorp's digital marketing platform used by large financial institutions",
                "Built native SDK integrations (Android / iOS) and bridges for React Native and Ionic so banks' mobile apps could consume the marketing module",
                "Acted as a technical consultant for banking clients: diagnosing production incidents, coordinating across teams and delivering stable fixes",
                "Improved interoperability with device services and optimized the performance of critical features"
            ],
            technologiesUsed: ["Ionic", "React Native", "JavaScript", "TypeScript"],
            location: "Argentina",
            icon: "icorp.png",
            companyColor: "#2196f3"
        },
        {
            company: "Flux IT",
            position: "Front-End Developer",
            startDate: new Date(2020, 8, 1), // September 2020
            endDate: new Date(2021, 5, 30), // June 2021
            responsibilities: [
                "Built the home banking app of the IUDU digital wallet from scratch with Ionic and Angular",
                "Created a reusable UI component library and a core library for authentication, session management and secure storage",
                "Those libraries standardized the design and sped up development of new apps",
                "Applied modular architecture best practices",
                "Implemented version control and technical documentation"
            ],
            technologiesUsed: ["Ionic 5", "Angular", "TypeScript", "JavaScript"],
            location: "Argentina",
            icon: "flux_it.png",
            companyColor: "#326ae7"
        },
        {
            company: "Kapsch TrafficCom Argentina (through ITWarp)",
            position: ".NET Developer",
            startDate: new Date(2020, 0, 1), // January 2020
            endDate: new Date(2020, 5, 30), // June 2020
            responsibilities: [
                "Diagnosed and resolved bugs in projects based on the Kapsch platform",
                "Worked on the core back-end and custom code of each implementation",
                "Analyzed and corrected errors in production and testing environments",
                "Ensured the stability of critical solutions for different clients",
                "Performed log analysis and advanced debugging",
                "Maintained direct communication with functional and technical teams"
            ],
            technologiesUsed: ["C#", ".NET", "Debugging", "Log Analysis"],
            location: "Argentina",
            icon: "kapsch.jpg",
            companyColor: "#eaca3e"
        },
        {
            company: "Huenei IT Services",
            position: "Software Developer",
            startDate: new Date(2016, 7, 1), // August 2016
            endDate: new Date(2020, 0, 31), // January 2020
            responsibilities: [
                "Developed various web and mobile solutions using Ionic 3/4, Angular, and .NET Web API",
                "Worked on a hybrid app for managing virtual appointments",
                "Developed an e-commerce site with Angular and Web API",
                "Integrated Todo Pago and ElasticSearch to improve searches and user experience",
                "Developed multiple Web APIs for internal mobile applications of Aeropuertos Argentina 2000",
                "Created document management platforms and the website of the International Airport of Armenia",
                "Applied responsive design and mobile-first approach"
            ],
            technologiesUsed: ["Ionic 3/4", "Angular", ".NET Web API", "jQuery", "Bootstrap", "ElasticSearch", "Todo Pago"],
            location: "Argentina",
            icon: "huenei.webp",
            companyColor: "#f08830"
        },
        {
            company: "Itrio S.A.",
            position: ".NET Developer",
            startDate: new Date(2014, 0, 1), // January 2014
            endDate: new Date(2016, 6, 31), // July 2016
            responsibilities: [
                "Provided outsourced services to companies in the financial sector (Banco Hipotecario and Prisma Medios de Pago)",
                "Maintained institutional Intranet and websites (desktop and mobile) at Banco Hipotecario",
                "Developed a complete card application page with jQuery and Bootstrap 3",
                "Created triggers for access logging and a Java component to register queries",
                "Served as a SQL Server database administrator at Prisma",
                "Executed and validated scripts, managed user access, and resolved errors in DTS and Jobs",
                "Performed backup and restore tasks",
                "Developed an internal management system for ITRIO with ASP.NET WebForms and Entity Framework 6"
            ],
            technologiesUsed: ["ASP.NET WebForms", "ASP.NET MVC4", "jQuery", "Bootstrap 3", "SQL Server", "Entity Framework 6", "Java"],
            location: "Argentina",
            icon: "itrio_sa_logo.jpg",
            companyColor: "#76c042"
        }
    ]
}