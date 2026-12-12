// Blog en Markdown: lee content/blog/<slug>/{es,en}.md y genera, en cada build:
//   - src/app/blog/generated/   índice con metadata + un módulo por entrada (HTML), cargado en diferido (gitignored)
//   - public/blog/feed-{es,en}.xml   RSS 2.0 por idioma (gitignored; server.ts los sirve en /es/blog/feed.xml y /en/blog/feed.xml)
//   - public/sitemap.xml             completo (se reescribe entero, de forma determinista)
//   - public/llms.txt                solo la sección "## Blog" (entre marcadores)
// `BLOG_DRAFTS=1` incluye las entradas con `draft: true` (para previsualizar en local).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from 'marked';
import { parse as parseYaml } from 'yaml';

export const SITE_URL = 'https://nahuel.app';
export const LANG_FILES = { 'es-AR': 'es', 'en-US': 'en' };
const LANGS = Object.keys(LANG_FILES);
const URL_PREFIX = LANG_FILES;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WORDS_PER_MINUTE = 200;
const BLOG_START = '<!-- blog:start (generado por scripts/build-blog.mjs, no editar a mano) -->';
const BLOG_END = '<!-- blog:end -->';

export class BlogError extends Error {}

// ── Validación ────────────────────────────────────────────────────────────────

function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Separa el frontmatter YAML del cuerpo. Falla con un mensaje claro si falta o es inválido. */
export function splitFrontmatter(raw, label) {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(raw);
  if (!m) throw new BlogError(`${label}: falta el frontmatter YAML (el archivo tiene que empezar con una línea "---").`);
  let data;
  try {
    data = parseYaml(m[1]);
  } catch (e) {
    throw new BlogError(`${label}: el frontmatter no es YAML válido (${e.message.split('\n')[0]}).`);
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new BlogError(`${label}: el frontmatter tiene que ser un mapa clave: valor.`);
  }
  return { data, body: m[2] ?? '' };
}

/** Valida y normaliza el frontmatter. `label` es "<slug>/<es|en>.md", se usa en los mensajes. */
export function validateFrontmatter(data, slug, label, publicBlogDir) {
  const err = (msg) => {
    throw new BlogError(`${label}: ${msg}`);
  };
  if (!SLUG_RE.test(slug)) err(`el slug "${slug}" (nombre de la carpeta) tiene que estar en kebab-case: minúsculas, números y guiones (ej. mi-primera-entrada).`);
  for (const key of ['title', 'description']) {
    if (typeof data[key] !== 'string' || !data[key].trim()) err(`falta "${key}" en el frontmatter (texto no vacío).`);
  }
  const title = data.title.trim();
  const description = data.description.trim().replace(/\s+/g, ' ');
  if ([...description].length > 160) err(`"description" tiene ${[...description].length} caracteres y el máximo es 160 (es la meta description).`);
  if (data.date === undefined || data.date === null) err('falta "date" en el frontmatter (formato YYYY-MM-DD).');
  const date = String(data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date);
  if (!isValidDate(date)) err(`"date" tiene que ser una fecha real en formato YYYY-MM-DD (recibí "${date}").`);
  let updated;
  if (data.updated !== undefined && data.updated !== null) {
    updated = String(data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : data.updated);
    if (!isValidDate(updated)) err(`"updated" tiene que ser una fecha real en formato YYYY-MM-DD (recibí "${updated}").`);
    if (updated < date) err('"updated" no puede ser anterior a "date".');
  }
  let tags = [];
  if (data.tags !== undefined && data.tags !== null) {
    if (!Array.isArray(data.tags) || data.tags.some((t) => typeof t !== 'string' || !t.trim())) err('"tags" tiene que ser una lista de textos (tags: [uno, dos]).');
    tags = [...new Set(data.tags.map((t) => t.trim().toLowerCase()))];
  }
  if (data.draft !== undefined && typeof data.draft !== 'boolean') err('"draft" tiene que ser true o false.');
  let cover;
  if (data.cover !== undefined && data.cover !== null) {
    if (typeof data.cover !== 'string' || !data.cover.trim()) err('"cover" tiene que ser el nombre de un archivo en public/blog/<slug>/ (ej. cover.png).');
    const rel = data.cover.trim().replace(/^\/+/, '').replace(/^blog\/[^/]+\//, '');
    if (rel.includes('..') || rel.includes('/')) err(`"cover" tiene que ser un archivo directo de public/blog/${slug}/ (recibí "${data.cover}").`);
    if (publicBlogDir && !fs.existsSync(path.join(publicBlogDir, slug, rel))) err(`"cover" apunta a public/blog/${slug}/${rel}, que no existe.`);
    cover = `blog/${slug}/${rel}`;
  }
  return { title, description, date, ...(updated ? { updated } : {}), tags, ...(cover ? { cover } : {}), draft: data.draft === true };
}

// ── Markdown → HTML ───────────────────────────────────────────────────────────

export function slugifyHeading(text) {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/&[a-z]+;/g, ' ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'seccion'
  );
}

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/**
 * Convierte el cuerpo Markdown a HTML. Es contenido propio (lo escribe el dueño del sitio), no input de usuarios.
 * - h2/h3 con id; h1 no se admite en el cuerpo (el título viene del frontmatter)
 * - links externos con target="_blank" rel="noopener"
 * - imágenes con loading="lazy"; las rutas relativas apuntan a public/blog/<slug>/
 * - código en <pre><code class="language-x">
 */
/** Ancho y alto de un PNG o JPEG (para width/height en el <img> y que la página no salte al cargar). */
export function imageSize(file) {
  let buf;
  try {
    buf = fs.readFileSync(file);
  } catch {
    return null;
  }
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      // SOF0..SOF15, salvo DHT (C4), JPG (C8) y DAC (CC)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  return null;
}

export function markdownToHtml(markdown, { slug, lang, label = slug, assetsDir }) {
  const used = new Map();
  const renderer = new Renderer();
  renderer.heading = function ({ tokens, depth, text }) {
    if (depth === 1) throw new BlogError(`${label}: el cuerpo no puede tener un título "#" (el h1 sale del frontmatter); usá "##" para las secciones.`);
    const inner = this.parser.parseInline(tokens);
    if (depth > 3) return `<h${depth}>${inner}</h${depth}>\n`;
    const base = slugifyHeading(text);
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    return `<h${depth} id="${n ? `${base}-${n + 1}` : base}">${inner}</h${depth}>\n`;
  };
  renderer.link = function ({ href, title, tokens }) {
    const inner = this.parser.parseInline(tokens);
    const external = /^https?:\/\//i.test(href);
    const t = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a href="${escapeHtml(href)}"${t}${external ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
  };
  const img = ({ href, text }) => {
    let src = href;
    let size = null;
    if (!/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) {
      const file = href.replace(/^\.\//, '');
      src = `/${URL_PREFIX[lang]}/blog/${slug}/${file}`;
      if (assetsDir) size = imageSize(path.join(assetsDir, slug, file));
    }
    const wh = size ? ` width="${size.width}" height="${size.height}"` : '';
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(text)}"${wh} loading="lazy" decoding="async">`;
  };
  renderer.image = (token) => img(token);
  // Una imagen sola en su párrafo es una figura; el título del Markdown (![alt](src "epígrafe")) es el epígrafe
  renderer.paragraph = function ({ tokens }) {
    const content = tokens.filter((t) => !(t.type === 'text' && !t.text.trim()));
    if (content.length === 1 && content[0].type === 'image') {
      const { title } = content[0];
      const caption = title ? `<figcaption>${escapeHtml(title)}</figcaption>` : '';
      return `<figure>${img(content[0])}${caption}</figure>\n`;
    }
    return `<p>${this.parser.parseInline(tokens)}</p>\n`;
  };
  renderer.code = ({ text, lang: info }) => {
    const language = (info ?? '').trim().split(/\s+/)[0].replace(/[^a-z0-9_+#.-]/gi, '');
    return `<pre><code${language ? ` class="language-${language}"` : ''}>${escapeHtml(text)}\n</code></pre>\n`;
  };
  const marked = new Marked({ renderer, gfm: true });
  return marked.parse(markdown, { async: false }).trim();
}

export function readingMinutes(html) {
  const text = html.replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<[^>]+>/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

// ── Lectura de content/blog ───────────────────────────────────────────────────

/** Devuelve las entradas publicadas: [{ slug, lang, meta, html }]. Con `drafts` incluye los borradores. */
export function loadPosts(root, { drafts = false } = {}) {
  const contentDir = path.join(root, 'content/blog');
  const publicBlogDir = path.join(root, 'public/blog');
  if (!fs.existsSync(contentDir)) return [];
  const posts = [];
  for (const entry of fs.readdirSync(contentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    for (const lang of LANGS) {
      const file = path.join(contentDir, slug, `${LANG_FILES[lang]}.md`);
      if (!fs.existsSync(file)) continue;
      const label = `content/blog/${slug}/${LANG_FILES[lang]}.md`;
      const { data, body } = splitFrontmatter(fs.readFileSync(file, 'utf8'), label);
      const meta = validateFrontmatter(data, slug, label, publicBlogDir);
      if (meta.draft && !drafts) continue;
      if (!body.trim()) throw new BlogError(`${label}: el cuerpo está vacío.`);
      const html = markdownToHtml(body, { slug, lang, label, assetsDir: publicBlogDir });
      const { draft, ...rest } = meta;
      posts.push({ slug, lang, meta: { slug, ...rest, readingMinutes: readingMinutes(html) }, html, draft });
    }
  }
  return posts;
}

const byNewest = (a, b) => b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug);

// ── Salidas ───────────────────────────────────────────────────────────────────

function writeIfChanged(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return;
  fs.writeFileSync(file, content);
}

function generateTs(root, posts) {
  const genDir = path.join(root, 'src/app/blog/generated');
  fs.rmSync(genDir, { recursive: true, force: true });
  const index = {};
  for (const lang of LANGS) index[lang] = posts.filter((p) => p.lang === lang).sort(byNewest).map((p) => p.meta);
  const header = '// Generado por scripts/build-blog.mjs a partir de content/blog. No editar ni commitear.\n';
  writeIfChanged(
    path.join(genDir, 'index.ts'),
    `${header}import type { BlogPostMeta } from '../blog.types';\n\nexport const BLOG_INDEX: Record<'es-AR' | 'en-US', BlogPostMeta[]> = ${JSON.stringify(index, null, 2)};\n`,
  );
  const loaders = posts
    .map((p) => `  ${JSON.stringify(`${p.lang}/${p.slug}`)}: () => import('./posts/${p.lang}/${p.slug}'),`)
    .join('\n');
  writeIfChanged(
    path.join(genDir, 'loaders.ts'),
    `${header}// Un import dinámico por entrada: el HTML de cada una queda en su propio chunk, fuera del bundle principal.\nexport const BLOG_LOADERS: Record<string, () => Promise<{ default: string }>> = {\n${loaders}\n};\n`,
  );
  for (const p of posts) {
    writeIfChanged(path.join(genDir, 'posts', p.lang, `${p.slug}.ts`), `${header}export default ${JSON.stringify(p.html)};\n`);
  }
}

const rfc822 = (date) => new Date(`${date}T12:00:00Z`).toUTCString();
const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cdata = (s) => `<![CDATA[${s.replace(/\]\]>/g, ']]]]><![CDATA[>')}]]>`;

export function buildFeed(lang, posts) {
  const prefix = URL_PREFIX[lang];
  const own = posts.filter((p) => p.lang === lang).sort(byNewest);
  const es = lang === 'es-AR';
  const title = es ? 'Blog de Nahuel Alderete' : 'Nahuel Alderete’s blog';
  const description = es
    ? 'Notas técnicas sobre IA aplicada, MCP, RAG y facturación electrónica, de Nahuel Alderete.'
    : 'Technical notes on applied AI, MCP, RAG and electronic invoicing, by Nahuel Alderete.';
  const last = own.length ? own.reduce((m, p) => ((p.meta.updated ?? p.meta.date) > m ? (p.meta.updated ?? p.meta.date) : m), '0000-00-00') : null;
  const items = own
    .map((p) => {
      const url = `${SITE_URL}/${prefix}/blog/${p.slug}`;
      // Las rutas de las imágenes del cuerpo son absolutas al sitio; el lector de feeds las necesita con dominio
      const html = p.html.replace(/(src|href)="\/(?!\/)/g, `$1="${SITE_URL}/`);
      return [
        '    <item>',
        `      <title>${xmlEscape(p.meta.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <pubDate>${rfc822(p.meta.date)}</pubDate>`,
        ...p.meta.tags.map((t) => `      <category>${xmlEscape(t)}</category>`),
        `      <description>${xmlEscape(p.meta.description)}</description>`,
        `      <content:encoded>${cdata(html)}</content:encoded>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${xmlEscape(title)}</title>
    <link>${SITE_URL}/${prefix}/blog</link>
    <description>${xmlEscape(description)}</description>
    <language>${es ? 'es-ar' : 'en-us'}</language>
    <atom:link href="${SITE_URL}/${prefix}/blog/feed.xml" rel="self" type="application/rss+xml" />
${last ? `    <lastBuildDate>${rfc822(last)}</lastBuildDate>\n` : ''}${items ? `${items}\n` : ''}  </channel>
</rss>
`;
}

/** Lee del código del sitio los slugs y segmentos de proyectos, para no duplicar la lista. */
export function readProjects(root) {
  const src = fs.readFileSync(path.join(root, 'src/app/constant/projects.ts'), 'utf8');
  const slugs = /export const PROJECT_SLUGS[^=]*=\s*\[([^\]]*)\]/.exec(src)?.[1].match(/'([^']+)'/g)?.map((s) => s.slice(1, -1));
  const seg = /export const PROJECTS_SEGMENT[^=]*=\s*\{([^}]*)\}/.exec(src)?.[1];
  const segments = {
    'es-AR': /'es-AR':\s*'([^']+)'/.exec(seg ?? '')?.[1],
    'en-US': /'en-US':\s*'([^']+)'/.exec(seg ?? '')?.[1],
  };
  if (!slugs?.length || !segments['es-AR'] || !segments['en-US']) {
    throw new BlogError('No pude leer PROJECT_SLUGS / PROJECTS_SEGMENT de src/app/constant/projects.ts (cambió el formato?).');
  }
  return { slugs, segments };
}

// lastmod de las páginas fijas: se actualiza a mano cuando cambia su contenido
const STATIC_LASTMOD = { home: '2026-11-19', projects: '2026-12-11', cases: '2026-11-19' };
const FALLBACK_BLOG_LASTMOD = '2026-12-11';

export function buildSitemap(projects, posts) {
  const entries = [];
  const link = (hreflang, href) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`;
  const url = (lang, p) => `${SITE_URL}/${URL_PREFIX[lang]}/${p}`;
  /** `pages`: ruta por idioma (solo los idiomas que existen). */
  const add = (pages, lastmod, priorities, xDefaultOverride) => {
    const langs = LANGS.filter((l) => pages[l] !== undefined);
    const xDefault = xDefaultOverride ?? url(pages['es-AR'] !== undefined ? 'es-AR' : langs[0], pages['es-AR'] !== undefined ? pages['es-AR'] : pages[langs[0]]);
    for (const lang of langs) {
      entries.push(
        [
          '  <url>',
          `    <loc>${url(lang, pages[lang])}</loc>`,
          ...langs.map((l) => link(URL_PREFIX[l], url(l, pages[l]))),
          link('x-default', xDefault),
          `    <lastmod>${typeof lastmod === 'string' ? lastmod : lastmod[lang]}</lastmod>`,
          `    <priority>${priorities[lang]}</priority>`,
          '  </url>',
        ].join('\n'),
      );
    }
  };
  const std = { 'es-AR': '0.8', 'en-US': '0.7' };
  add({ 'es-AR': '', 'en-US': '' }, STATIC_LASTMOD.home, { 'es-AR': '1.0', 'en-US': '0.9' }, `${SITE_URL}/`);
  add({ 'es-AR': projects.segments['es-AR'], 'en-US': projects.segments['en-US'] }, STATIC_LASTMOD.projects, std);
  for (const slug of projects.slugs) {
    add(
      { 'es-AR': `${projects.segments['es-AR']}/${slug}`, 'en-US': `${projects.segments['en-US']}/${slug}` },
      STATIC_LASTMOD.cases,
      std,
    );
  }
  const stamp = (p) => p.meta.updated ?? p.meta.date;
  const blogLast = posts.length ? posts.map(stamp).sort().at(-1) : FALLBACK_BLOG_LASTMOD;
  add({ 'es-AR': 'blog', 'en-US': 'blog' }, blogLast, { 'es-AR': '0.7', 'en-US': '0.6' });
  const slugs = [...new Set(posts.map((p) => p.slug))];
  const first = (slug) => posts.find((p) => p.slug === slug).meta.date;
  slugs.sort((a, b) => first(b).localeCompare(first(a)) || a.localeCompare(b));
  for (const slug of slugs) {
    const own = posts.filter((p) => p.slug === slug);
    const pages = {};
    const lastmods = {};
    for (const p of own) {
      pages[p.lang] = `blog/${slug}`;
      lastmods[p.lang] = stamp(p);
    }
    add(pages, lastmods, { 'es-AR': '0.6', 'en-US': '0.5' });
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
}

export function blogLlmsSection(posts) {
  const lines = [
    '## Blog',
    '',
    `- [Blog (español)](${SITE_URL}/es/blog): notas técnicas sobre IA aplicada, MCP, RAG y facturación electrónica ([feed RSS](${SITE_URL}/es/blog/feed.xml))`,
    `- [Blog (English)](${SITE_URL}/en/blog): technical notes on applied AI, MCP, RAG and electronic invoicing ([RSS feed](${SITE_URL}/en/blog/feed.xml))`,
  ];
  for (const lang of LANGS) {
    for (const p of posts.filter((x) => x.lang === lang).sort(byNewest)) {
      lines.push(`- [${p.meta.title}](${SITE_URL}/${URL_PREFIX[lang]}/blog/${p.slug}) (${LANG_FILES[lang] === 'es' ? 'español' : 'English'}, ${p.meta.date}): ${p.meta.description}`);
    }
  }
  return `${BLOG_START}\n${lines.join('\n')}\n${BLOG_END}\n`;
}

export function updateLlms(current, posts) {
  const section = blogLlmsSection(posts);
  const start = current.indexOf(BLOG_START);
  const end = current.indexOf(BLOG_END);
  if (start !== -1 && end > start) return current.slice(0, start) + section + current.slice(end + BLOG_END.length + 1);
  // Primera vez: va antes de "## MCP para agentes" (o al final si esa sección no está)
  const anchor = current.indexOf('## MCP para agentes');
  if (anchor === -1) return `${current.replace(/\n*$/, '\n')}\n${section}`;
  return `${current.slice(0, anchor)}${section}\n${current.slice(anchor)}`;
}

export function build(root, { drafts = false } = {}) {
  const loaded = loadPosts(root, { drafts });
  generateTs(root, loaded);
  for (const lang of LANGS) writeIfChanged(path.join(root, `public/blog/feed-${URL_PREFIX[lang]}.xml`), buildFeed(lang, loaded));
  writeIfChanged(path.join(root, 'public/sitemap.xml'), buildSitemap(readProjects(root), loaded));
  const llmsFile = path.join(root, 'public/llms.txt');
  writeIfChanged(llmsFile, updateLlms(fs.readFileSync(llmsFile, 'utf8'), loaded));
  return loaded;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(import.meta.dirname, '..');
  try {
    const drafts = process.env.BLOG_DRAFTS === '1';
    const posts = build(root, { drafts });
    const n = posts.length;
    console.log(`build-blog: ${n} entrada${n === 1 ? '' : 's'} (${posts.filter((p) => p.draft).length} borrador/es)${drafts ? ' [BLOG_DRAFTS=1]' : ''}`);
  } catch (e) {
    if (e instanceof BlogError) {
      console.error(`\nbuild-blog: ${e.message}\n`);
      process.exit(1);
    }
    throw e;
  }
}
