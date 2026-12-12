# nahuel.app

Sitio personal y portfolio de **Nahuel Alderete**, AI Engineer y desarrollador Full-Stack.
Está en producción en **https://nahuel.app** (español `/es/` e inglés `/en/`).

Más que una landing, es un proyecto para mostrar criterio técnico: Angular 22 con renderizado
en el servidor, i18n compilada por idioma, SEO pensado también para buscadores de IA,
accesibilidad y un despliegue contenerizado en Google Cloud.

Probar el MCP público desde cualquier cliente MCP (por ejemplo `claude mcp add --transport http nahuel https://nahuel.app/api/mcp/public`)
o a mano con `curl -X POST https://nahuel.app/api/mcp/public -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`.

## Qué incluye

- **Inicio** con cuatro secciones: Inicio, Sobre mí, Experiencia (diagrama de Gantt y timeline) y
  Contacto.
- **Índice de proyectos** (`/es/proyectos` y `/en/projects`) con los tres productos propios, enlazado desde el
  header, y **una página de caso por producto propio** (Chatbot Up, Comprobado, Control Up): qué hace, cómo
  está hecho y stack, en `/es/proyectos/<slug>` y `/en/projects/<slug>`. El contenido está en
  `src/app/constant/projects.ts`.
- **Bilingüe** (locales `es-AR` / `en-US`, URLs `/es/` y `/en/` por el `subPath` de `angular.json`), con un build por idioma.
- **Formulario de contacto** con reCAPTCHA v3, límite de peticiones y envío por SMTP.
- **Servidor MCP de solo lectura** que expone el perfil, la experiencia, el stack y los proyectos.
  Hay dos entradas al mismo servidor: `/api/mcp/public`, abierta (sin token, 30 peticiones por minuto
  por IP, CORS habilitado) para cualquier cliente MCP, y `/api/mcp`, con `MCP_API_TOKEN`, que usa el
  asistente. Comparten los datos con el sitio (`src/app/constant/public-data.ts`).
- **WebMCP**: en navegadores que lo soportan (hoy Chrome, en origin trial) la página registra esas mismas
  cinco herramientas para que un agente las use sin raspar el DOM (`src/app/services/web-mcp.ts`).
  Es mejora progresiva: si el navegador no lo trae, no hace nada.
- **Asistente conversacional** embebido, basado en [Chatbot Up](https://chatbotup.com.ar/),
  un producto propio.
- **Sistema de diseño propio**: tokens de color, tipografía, radios y capas (`z-index`)
  definidos como variables CSS; sin librerías de UI más allá de Angular Material.

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Angular 22 (componentes standalone, signals, `OnPush`, change detection *zoneless*) |
| UI | Angular Material / CDK 22 con tema propio, SCSS, IBM Plex (Sans y Mono) |
| Render | SSR con `@angular/ssr` + prerender, hidratación incremental (`@defer ... hydrate on viewport`) |
| Servidor | Node.js 24, Express 5, Helmet (CSP), compression, express-rate-limit, Nodemailer |
| i18n | `@angular/localize`, catálogos XLIFF (`src/locale/`), un build por idioma |
| Lenguaje | TypeScript 6.0 en modo `strict` (`strictTemplates` incluido) |
| Tests | Karma + Jasmine |
| Contenedores | Docker (multi-stage, `node:24-alpine`) |
| Nube | Google Cloud Build, Artifact Registry, Cloud Run y Firebase Hosting |

## Arquitectura

```
Navegador ──► Firebase Hosting (nahuel.app) ──► Cloud Run (nahu-site) ──► Express + Angular SSR
              dominio propio y HTTPS            southamerica-east1        ├─ HTML prerenderizado por idioma
                                                                          ├─ POST /api/contact
                                                                          └─ POST /api/ai/send-email
```

- **Un solo contenedor** sirve los archivos estáticos, el HTML renderizado en el servidor y la API.
- **Prefijo por idioma**: `/` redirige (302) a `/es/` o `/en/` según `Accept-Language`. Los prefijos
  anteriores `/es-AR/` y `/en-US/` redirigen (301) a los nuevos. Las rutas inexistentes se renderizan en el servidor con una página 404 localizada (`noindex`) y status `404`.
- **Caché del HTML**: las páginas de `/es` y `/en` salen con `Cache-Control: public, max-age=0, s-maxage=600,
  stale-while-revalidate=86400` para que el CDN de Firebase Hosting las guarde delante de Cloud Run. La redirección
  de `/` (que depende de `Accept-Language`) sale con `private, no-store` y `Vary: Accept-Language`, así el CDN
  nunca reusa un idioma para todos. Helmet usa `Referrer-Policy: strict-origin-when-cross-origin`.
- **`www.nahuel.app`** redirige (301) a `nahuel.app` (falta el registro DNS de `www`).
- **Archivos de raíz** (`robots.txt`, `sitemap.xml`, `llms.txt`, íconos y `og-image.png`) se
  sirven desde `/` aunque el build los genere dentro de cada carpeta de idioma.

### Decisiones técnicas

- **SEO y buscadores de IA.** El HTML que recibe un crawler ya trae todo el contenido, con canonical,
  `hreflang` (`es`, `en` y `x-default` apuntando a `/`, que redirige por idioma), Open Graph y JSON-LD
  (`Person`, `WebSite` y, según la página, `CollectionPage` + `ItemList` (índice de proyectos), `SoftwareApplication` y `BreadcrumbList`), generados por
  página en `src/app/services/seo.ts`. Para lograrlo:
  - Las secciones diferidas con `@defer` usan hidratación incremental; así se renderizan en el
    servidor y siguen cargándose de forma perezosa en el cliente.
  - `allowedHosts` está configurado de forma explícita. Si un `Host` no está permitido, Angular cae
    a renderizado en el cliente y entrega un documento vacío.
  - Hay `sitemap.xml` con `hreflang`, `robots.txt` y un [`llms.txt`](public/llms.txt).
- **Accesibilidad.** HTML semántico, enlace "saltar al contenido", foco visible, `aria-current` en la
  navegación, menú móvil con `inert` y cierre con Escape, y respeto de `prefers-reduced-motion`.
- **Rendimiento.** Presupuestos de bundle en `angular.json` (aviso a 800 kB, error a 1,2 MB),
  carga diferida de secciones, fuentes con `display=swap` y cero animaciones decorativas en bucle.
- **Seguridad.** CSP con Helmet, validación del token de reCAPTCHA en el servidor, límite de
  5 peticiones por minuto en `/api/contact` y secretos solo por variables de entorno.

## Estructura

```
src/
├─ app/
│  ├─ components/     header y footer
│  ├─ pages/          landing (inicio) con home, about-me, resume, contact-me; project (página de caso)
│  ├─ constant/       datos de experiencia y claves públicas
│  ├─ services/       cliente del formulario de contacto
│  ├─ app.ts          SEO por idioma, JSON-LD y carga del asistente
│  └─ app.config.ts   hidratación incremental, zoneless, HttpClient
├─ locale/            catálogos XLIFF (es-AR base, en-US traducido)
├─ styles.scss        tokens de diseño y tema de Material
├─ _mixins.scss       mixins compartidos
└─ server.ts          Express: API, seguridad, redirección por idioma y SSR
public/               robots.txt, sitemap.xml, llms.txt, íconos, og-image y logos de tecnologías
docs/                 base de conocimiento del asistente y fuente de la og-image
firebase-deploy/      firebase.json (rewrite hacia Cloud Run)
cloudbuild.yaml       build y publicación de la imagen en Artifact Registry
Dockerfile            imagen de producción
```

## Desarrollo local

Requiere **Node.js 24** (Angular 22 exige `^22.22.3` o `^24.15.0`) y npm.

```bash
npm ci
npm start                 # ng serve en http://localhost:4200 (solo es-AR)
npm run build:ui          # compila las vistas del servidor MCP (mcp-ui/ → ui-dist/); hace falta antes de build/ssr
npm run build             # build de producción: es-AR y en-US en dist/
npm run watch             # build de desarrollo en modo watch (solo es-AR)
npm run ssr               # levanta el servidor SSR (http://localhost:4000) sobre dist/
npm run test:headless     # tests una sola vez, sin modo watch
```

Los tests usan Karma con Chrome. Si no lo encuentra, definí `CHROME_BIN` con la ruta del navegador.

Para actualizar las traducciones después de cambiar textos con `i18n`:

```bash
npx ng extract-i18n --output-path src/locale   # regenera src/locale/messages.xlf
```

Luego se completan los `<target>` de `src/locale/messages.en-US.xlf`. El build avisa con un
warning por cada traducción faltante.

### Variables de entorno (servidor)

| Variable | Uso |
|---|---|
| `PORT` | Puerto del servidor (por defecto `4000`; Cloud Run lo inyecta) |
| `ALLOWED_HOSTS` | Hosts permitidos para SSR, separados por coma. Tiene un valor por defecto para `nahuel.app`, `*.web.app`, `*.run.app` y `localhost` |
| `RECAPTCHA_SECRET` | Clave secreta de reCAPTCHA v3 para validar el formulario |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Servidor SMTP del que salen los mensajes |
| `CHATBOT_API_TOKEN` | Token que protege `POST /api/ai/send-email`, usado por el asistente |
| `MCP_API_TOKEN` | Bearer token del servidor MCP (`POST /api/mcp`); sin él el endpoint responde 503 |

La clave pública de reCAPTCHA vive en `src/app/constant/index.ts`. Ningún secreto está en el repositorio.

## Cómo publicar una entrada del blog

El blog es Markdown: una entrada se publica escribiendo un archivo y desplegando, sin tocar código.

1. Crear la carpeta `content/blog/<slug>/` (el slug va en kebab-case y es el mismo en los dos idiomas) con
   `es.md` y/o `en.md`. Una entrada puede existir en un solo idioma.
2. Empezar cada archivo con el frontmatter:

   ```yaml
   ---
   title: "Título de la entrada"
   description: "Resumen de hasta 160 caracteres (es la meta description)"
   date: 2026-12-11          # YYYY-MM-DD
   updated: 2026-12-20       # opcional
   tags: [comprobado, mcp]   # `comprobado`, `chatbot-up` o `control-up` enlazan al caso del producto
   cover: cover.png          # opcional: archivo 1200×630 en public/blog/<slug>/
   draft: true               # opcional (por defecto false): los borradores no se publican
   ---
   ```

3. Escribir el cuerpo en Markdown con `##` y `###` para las secciones (el `h1` sale del título). Las imágenes van en
   `public/blog/<slug>/` y se referencian por nombre: `![texto alternativo](diagrama.png)`.
4. Previsualizar, incluidos los borradores: `BLOG_DRAFTS=1 npm start`.
5. Cuando esté listo, sacar `draft: true`, correr `npm run build:localize:prod` para verificar y desplegar como siempre
   (push). El build valida el frontmatter y corta con un mensaje claro si falta algo.

`npm run build:blog` (lo corren solo `start`, `build*`, `test*` y el Dockerfile) genera el HTML y el índice en
`src/app/blog/generated/` y los feeds en `public/blog/feed-*.xml` (ambos ignorados por git), y reescribe `public/sitemap.xml` y la
sección `## Blog` de `public/llms.txt`; esos dos sí se commitean. Sin `BLOG_DRAFTS=1` los borradores no entran a ninguno.
Los tests del script: `npm run test:blog`.

## Despliegue

El despliegue es **contenerizado y sin servidores propios**:

1. **Build de la imagen en Google Cloud Build** (`cloudbuild.yaml`). Construye la imagen del
   `Dockerfile` y la publica en **Artifact Registry** (`southamerica-east1`, repositorio
   `cloud-run-source-deploy`), etiquetada con el `COMMIT_SHA`. Esa imagen es el artefacto que
   consume Cloud Run.
2. **Cloud Run** ejecuta el servicio `nahu-site` en `southamerica-east1` a partir de esa imagen. Escala
   a demanda y se configura con las variables de entorno de la sección anterior (`PORT` lo inyecta Cloud Run).
3. **Firebase Hosting** solo asocia el dominio **nahuel.app** a la instancia: `firebase.json` envía todo
   (`**`) al servicio de Cloud Run. Aporta dominio propio y certificado HTTPS gestionado.

El `Dockerfile` es multi-stage: una etapa instala dependencias y ejecuta
`npm run build:ui && npm run build:localize:prod` (las vistas MCP viajan en `ui-dist/`), y la etapa final instala solo las dependencias de producción,
copia `dist/` y arranca `node dist/nahu-dev-site-v2/server/server.mjs`.

Comandos de referencia (los nombres de proyecto y servicio dependen de la cuenta de Google Cloud):

```bash
# 1. Construir y publicar la imagen (en un trigger de Cloud Build, COMMIT_SHA lo completa Google)
gcloud builds submit --config cloudbuild.yaml --substitutions=COMMIT_SHA=$(git rev-parse HEAD)

# 2. Desplegar esa imagen en Cloud Run
gcloud run deploy nahu-site \
  --image southamerica-east1-docker.pkg.dev/<PROYECTO>/cloud-run-source-deploy/nahu-dev-site-v2:<COMMIT_SHA> \
  --region southamerica-east1

# 3. Publicar la regla de Firebase Hosting (solo cambia si se modifica firebase.json)
cd firebase-deploy && firebase deploy --only hosting
```

`cloudbuild.yaml` cubre el paso 1; el despliegue en Cloud Run no forma parte del archivo.

## Contacto

**Nahuel Alderete** · nahuel.ald@gmail.com ·
[LinkedIn](https://www.linkedin.com/in/nahuel-alderete) · [GitHub](https://github.com/NhlDev)
