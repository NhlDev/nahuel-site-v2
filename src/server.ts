import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';

import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';

import { createMcpRouter, createPublicMcpRouter } from './mcp/router';

// Widget de Chatbot Up: el bundle sale de `app.`, el handshake y el streaming van a `api.`
// y las vistas interactivas (MCP Apps) corren en un iframe de otro origen, `ui.`.
const CHATBOT_WIDGET_HOST = 'https://app.chatbotup.com.ar';
const CHATBOT_API_HOST = 'https://api.chatbotup.com.ar';
const CHATBOT_UI_HOST = 'https://ui.chatbotup.com.ar';
const CHATBOT_TTS_HOST = 'wss://api.chatbotup.com.ar';

// Analytics propio de Control Up: script.js y recorder.js se cargan desde acá y envían eventos al mismo origen.
const ANALYTICS_HOST = 'https://analytics.controlup.com.ar';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
// Hosts desde los que Angular acepta renderizar en el servidor (protección SSRF).
// Si el Host no figura acá, Angular cae a client-side rendering y devuelve un shell
// vacío: sin h1, canonical ni JSON-LD, que es lo que ven los crawlers y los bots de IA.
const allowedHosts = (
  process.env['ALLOWED_HOSTS'] ??
  'nahuel.app,www.nahuel.app,*.web.app,*.firebaseapp.com,*.run.app,localhost,127.0.0.1'
)
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

const angularApp = new AngularNodeAppEngine({ allowedHosts });

// Un solo host canónico: www.nahuel.app redirige a nahuel.app (cuando el DNS de www apunte acá)
app.use((req, res, next) => {
  if (req.hostname === 'www.nahuel.app') {
    return res.redirect(301, `https://nahuel.app${req.originalUrl}`);
  }
  next();
});

// ArcaSuite pasó a llamarse Comprobado: la página del caso cambió de slug y el viejo redirige (301) para no perder los enlaces ni el posicionamiento.
app.use((req, res, next) => {
  const m = /^\/(es|en)\/(proyectos|projects)\/arcasuite\/?$/.exec(req.path);
  if (m) return res.redirect(301, `/${m[1]}/${m[2]}/comprobado`);
  next();
});

// JSON body parsing
app.use(express.json({ limit: '1mb' }));

// Un solo proxy delante (Cloud Run): con `true` cualquiera falsifica X-Forwarded-For y evita los rate limits
app.set('trust proxy', 1);

// Seguridad básica (CSP adaptado a fuentes/recaptcha)
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          'https://www.google.com/recaptcha/',
          'https://www.gstatic.com/recaptcha/',
          CHATBOT_WIDGET_HOST,
          ANALYTICS_HOST,
          // El widget carga su AudioWorklet de captura de voz desde un blob: URL
          'blob:',
        ],
        'script-src-attr': ["'unsafe-inline'"],
        // reCAPTCHA v3 inyecta un iframe oculto; sin esta directiva cae a default-src 'self'
        'frame-src': [
          "'self'",
          'https://www.google.com/recaptcha/',
          'https://recaptcha.google.com/recaptcha/',
          CHATBOT_UI_HOST,
        ],
        'style-src': [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
          CHATBOT_WIDGET_HOST,
        ],
        // Reproducción del audio de voz del chatbot (TTS) vía blob: URLs
        'media-src': ["'self'", 'blob:'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': [
          "'self'",
          'data:',
          'https://fonts.gstatic.com',
          'https://fonts.googleapis.com',
          CHATBOT_WIDGET_HOST,
        ],
        'connect-src': [
          "'self'",
          'https://www.google.com/recaptcha/',
          'https://fonts.googleapis.com',
          'https://fonts.gstatic.com',
          CHATBOT_API_HOST,
          CHATBOT_TTS_HOST,
          ANALYTICS_HOST,
        ],
      },
    },
    crossOriginEmbedderPolicy: false,
    // Con `no-referrer` los sitios de los productos no veían a nahuel.app como origen de las visitas
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);

// Compresión
app.use(compression());

// Rate limit para /api/contact
const contactLimiter = rateLimit({
  windowMs: 60_000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/contact', contactLimiter);

// Validación de lo que llega por formulario: tipos, largos y forma del mail. Sin esto un body de 1 MB
// (el tope global) se mandaría entero por SMTP, y un objeto en `name` o `email` llegaría hasta nodemailer.
const MAX = { name: 120, email: 254, message: 5000 };
const EMAIL_RE = /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[^\s@<>",;:]+$/;
function validContactBody(b: Record<string, unknown>): boolean {
  const { name, email, message } = b;
  return (
    typeof name === 'string' && name.trim().length > 0 && name.length <= MAX.name &&
    typeof email === 'string' && email.length <= MAX.email && EMAIL_RE.test(email) &&
    typeof message === 'string' && message.trim().length > 0 && message.length <= MAX.message
  );
}

/** Comparación de tokens en tiempo constante (no filtra el largo ni el prefijo por timing). */
function tokenEquals(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Contact API protegido por reCAPTCHA v3 (antes de la redirección por locales)
app.post('/api/contact', async (req, res) => {
  try {
    const raw = (req.body ?? {}) as Record<string, unknown>;
    if (!validContactBody(raw)) {
      return res.status(400).json({ message: 'Invalid fields' });
    }
    const { name, email, message } = raw as { name: string; email: string; message: string };
    const recaptchaToken = typeof raw['recaptchaToken'] === 'string' ? raw['recaptchaToken'] : '';
    const locale = raw['locale'] === 'en-US' ? 'en-US' : 'es-AR';

    // Verificar reCAPTCHA
    const secret = process.env['RECAPTCHA_SECRET'];
    if (!secret)
      return res.status(500).json({ message: 'Server misconfigured' });

    const resp = await fetch(
      'https://www.google.com/recaptcha/api/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret,
          response: recaptchaToken,
          remoteip: req.ip || '',
        }),
      },
    );
    const data = await resp.json();
    if (!data.success || (typeof data.score === 'number' && data.score < 0.5)) {
      return res.status(403).json({ message: 'reCAPTCHA verification failed' });
    }

    // Envío de email
    const to = process.env['SMTP_USER'];
    const host = process.env['SMTP_HOST'];
    const port = Number(process.env['SMTP_PORT'] || 587);
    const user = process.env['SMTP_USER'];
    const pass = process.env['SMTP_PASS'];
    if (!host || !user || !pass || !to) {
      return res.status(500).json({ message: 'SMTP not configured' });
    }

    const nodemailer = (await import('nodemailer')).default;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const subject = `Contacto desde nahuel.app (${locale})`;
    const text = `Nombre: ${name}\nEmail: ${email}\n\nMensaje:\n${message}`;
    const html = `<p><strong>Nombre:</strong> ${escapeHtml(name)}</p>
<p><strong>Email:</strong> ${escapeHtml(email)}</p>
<p><strong>Mensaje:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`;

    await transporter.sendMail({
      from: `"Sitio Web" <${user}>`,
      to,
      subject,
      text,
      html,
      replyTo: email,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal error' });
  }
});

// MCP público de solo lectura, sin token (cualquier cliente MCP). Va ANTES del que exige token.
app.use('/api/mcp/public', createPublicMcpRouter());

// Servidor MCP con el contenido público del sitio (lo consume Chatbot Up), autenticado con MCP_API_TOKEN
app.use('/api/mcp', createMcpRouter());

// Endpoint para el Chatbot de IA, autenticado mediante token (CHATBOT_API_TOKEN). Con límite por IP para que un token filtrado no inunde la casilla.
app.use('/api/ai', rateLimit({ windowMs: 60_000, max: 10, standardHeaders: true, legacyHeaders: false }));
app.post('/api/ai/send-email', async (req, res) => {
  try {
    const authHeader =
      req.headers.authorization || (req.headers['x-api-key'] as string) || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : authHeader;
    const expectedToken = process.env['CHATBOT_API_TOKEN'];

    if (!expectedToken || !tokenEquals(token, expectedToken)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!validContactBody(body)) {
      return res.status(400).json({ message: 'Invalid fields' });
    }
    const { name, email, message } = body as { name: string; email: string; message: string };

    const to = process.env['SMTP_USER'];
    const host = process.env['SMTP_HOST'];
    const port = Number(process.env['SMTP_PORT'] || 587);
    const user = process.env['SMTP_USER'];
    const pass = process.env['SMTP_PASS'];

    if (!host || !user || !pass || !to) {
      return res.status(500).json({ message: 'SMTP not configured' });
    }

    const nodemailer = (await import('nodemailer')).default;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const subject = `Mensaje desde Chatbot IA`;
    const text = `Nombre: ${name}\nEmail: ${email}\n\nMensaje:\n${message}`;
    const html = `<p><strong>Nombre:</strong> ${escapeHtml(name)}</p>
<p><strong>Email:</strong> ${escapeHtml(email)}</p>
<p><strong>Mensaje:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`;

    await transporter.sendMail({
      from: `"Chatbot IA" <${user}>`,
      to,
      subject,
      text,
      html,
      replyTo: email,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal error' });
  }
});

// helper
function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// --- i18n config ---
// Prefijos de URL (`subPath` de cada locale en angular.json): /es/ y /en/
const SUPPORTED_LOCALES = new Set(['es', 'en']);
const DEFAULT_LOCALE = 'es';
// Prefijos anteriores (hasta 2026-11): redirigen 301 para no perder lo indexado
const LEGACY_LOCALES: Record<string, string> = { 'es-AR': 'es', 'en-US': 'en' };

// Archivos SEO/well-known que deben responder en la raíz real del dominio
// (los assets de `public/` se duplican por locale, no existen en la raíz del build)
for (const file of [
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'og-image.png',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'icon-512.png',
]) {
  app.get(`/${file}`, (req, res, next) => {
    res.sendFile(
      file,
      { root: join(import.meta.dirname, `../browser/${DEFAULT_LOCALE}`) },
      (err) => {
        if (err) next(err);
      },
    );
  });
}

// Feeds RSS del blog: scripts/build-blog.mjs los genera en public/blog/feed-<es|en>.xml (que se copia a cada locale)
// y se exponen en las URLs que declaran las páginas: /es/blog/feed.xml y /en/blog/feed.xml
for (const locale of SUPPORTED_LOCALES) {
  app.get(`/${locale}/blog/feed.xml`, (req, res, next) => {
    res.type('application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600');
    res.sendFile(
      `blog/feed-${locale}.xml`,
      { root: join(import.meta.dirname, `../browser/${locale}`) },
      (err) => {
        if (err) next(err);
      },
    );
  });
}

// Las páginas HTML de /es y /en se pueden cachear en el CDN (Firebase Hosting) delante de Cloud Run:
// el idioma va en la URL, no depende de la cabecera. Sin esto salen `private` y cada visita pega en el contenedor
// (con arranques en frío de más de 10 s). Los assets estáticos y /api tienen su propia política.
const HTML_CACHE_CONTROL = 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400';

// /es-AR/… → /es/… y /en-US/… → /en/…
app.use((req, res, next) => {
  const seg1 = req.path.split('/')[1] || '';
  const to = LEGACY_LOCALES[seg1];
  if (!to) return next();
  return res.redirect(301, `/${to}${req.originalUrl.slice(seg1.length + 1)}`);
});

// Redirigir raíz o rutas sin prefijo a la locale negociada (excluir API)
app.use((req, res, next) => {
  const isDevServer = process.env['NODE_ENV'] === 'development';
  const seg1 = (req.path.split('/')[1] || '').trim();
  if (seg1 === 'api') return next();

  if (!SUPPORTED_LOCALES.has(seg1)) {
    if (isDevServer) {
      // En modo desarrollo (ng serve), Angular CLI sirve directamente en la raíz
      return next();
    }

    const acceptLanguage = req.headers['accept-language'] as string | undefined;
    const locale = (() => {
      if (!acceptLanguage) return DEFAULT_LOCALE;
      const parts = acceptLanguage
        .split(',')
        .map((s) => s.trim().toLowerCase());
      for (const p of parts) {
        const [tag] = p.split(';');
        if (tag.startsWith('es')) return 'es';
        if (tag.startsWith('en')) return 'en';
      }
      return DEFAULT_LOCALE;
    })();
    const target = `/${locale}${req.originalUrl}`;
    // La respuesta depende de Accept-Language: ni el CDN ni el navegador pueden reusarla para otro idioma
    res.setHeader('Vary', 'Accept-Language');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.redirect(302, target);
  }
  next();
});

// Static por locale
for (const locale of SUPPORTED_LOCALES) {
  app.use(
    `/${locale}`,
    express.static(join(import.meta.dirname, '../browser', locale), {
      maxAge: '1y',
      index: false,
      redirect: false,
    }),
  );
}

// Static raíz para assets compartidos (por si hay referencias absolutas)
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/** Respuestas HTML exitosas: cacheables por el CDN. Los 404 y los errores quedan como vienen. */
function withHtmlCache(response: Response): Response {
  const isHtml = response.headers.get('content-type')?.includes('text/html');
  if (response.status !== 200 || !isHtml) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', HTML_CACHE_CONTROL);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// SSR bajo cada prefijo de locale
const isDevServer = process.env['NODE_ENV'] === 'development';

if (isDevServer) {
  // En desarrollo, el dev-server sirve en la raíz
  app.use((req, res, next) => {
    angularApp
      .handle(req)
      .then((response) =>
        response ? writeResponseToNodeResponse(response, res) : next(),
      )
      .catch(next);
  });
} else {
  for (const locale of SUPPORTED_LOCALES) {
    app.use(`/${locale}`, (req, res, next) => {
      angularApp
        .handle(req)
        .then((response) =>
          response ? writeResponseToNodeResponse(withHtmlCache(response), res) : next(),
        )
        .catch(next);
    });
  }
}

/**
 * Start the server if this module is the main entry point.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
