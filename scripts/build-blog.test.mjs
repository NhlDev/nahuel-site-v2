// Tests del script del blog: `npm run test:blog` (runner nativo de Node)
import test from 'node:test';
import assert from 'node:assert/strict';
import { BlogError, blogLlmsSection, buildFeed, buildSitemap, markdownToHtml, slugifyHeading, splitFrontmatter, updateLlms, validateFrontmatter } from './build-blog.mjs';

const ok = { title: 'T', description: 'D', date: '2026-12-01' };
const validate = (data, slug = 'mi-entrada') => validateFrontmatter(data, slug, `${slug}/es.md`, null);

test('frontmatter válido: defaults y normalización', () => {
  const m = validate({ ...ok, tags: ['RAG ', 'rag', 'MCP'] });
  assert.deepEqual(m.tags, ['rag', 'mcp']);
  assert.equal(m.draft, false);
});

test('frontmatter inválido falla con mensaje claro', () => {
  assert.throws(() => validate({ description: 'D', date: '2026-12-01' }), /falta "title"/);
  assert.throws(() => validate({ title: 'T', date: '2026-12-01' }), /falta "description"/);
  assert.throws(() => validate({ title: 'T', description: 'D' }), /falta "date"/);
  assert.throws(() => validate({ ...ok, description: 'x'.repeat(161) }), /máximo es 160/);
  assert.throws(() => validate({ ...ok, date: '2026-02-30' }), /fecha real/);
  assert.throws(() => validate({ ...ok, date: '01/12/2026' }), /YYYY-MM-DD/);
  assert.throws(() => validate({ ...ok, updated: '2026-11-01' }), /anterior/);
  assert.throws(() => validate({ ...ok, draft: 'yes' }), /true o false/);
  assert.throws(() => validate(ok, 'Mi_Entrada'), /kebab-case/);
  assert.throws(() => validate({ ...ok, tags: 'rag' }), BlogError);
});

test('splitFrontmatter exige el bloque YAML', () => {
  assert.throws(() => splitFrontmatter('# hola', 'x.md'), /frontmatter/);
  const { data, body } = splitFrontmatter('---\ntitle: A\ndate: 2026-12-01\n---\n\nTexto', 'x.md');
  assert.equal(data.title, 'A');
  assert.equal(data.date, '2026-12-01');
  assert.equal(body.trim(), 'Texto');
});

test('markdown: ids de títulos, links externos, imágenes y código', () => {
  const html = markdownToHtml(
    ['## ¿Por qué MCP?', '', '### Sección', '', '## ¿Por qué MCP?', '', '[ext](https://a.com) y [int](/es/blog)', '', '![alt](foto.png)', '', '```ts', 'const a = "<b>";', '```'].join('\n'),
    { slug: 'x', lang: 'es-AR' },
  );
  assert.match(html, /<h2 id="por-que-mcp">/);
  assert.match(html, /<h2 id="por-que-mcp-2">/);
  assert.match(html, /<h3 id="seccion">/);
  assert.match(html, /<a href="https:\/\/a\.com" target="_blank" rel="noopener">ext<\/a>/);
  assert.match(html, /<a href="\/es\/blog">int<\/a>/);
  assert.match(html, /<img src="\/es\/blog\/x\/foto\.png" alt="alt" loading="lazy"/);
  assert.match(html, /<pre><code class="language-ts">const a = &quot;&lt;b&gt;&quot;;/);
});

test('markdown: un h1 en el cuerpo es un error', () => {
  assert.throws(() => markdownToHtml('# Título', { slug: 'x', lang: 'es-AR' }), /h1/);
  assert.equal(slugifyHeading('Cómo se hace'), 'como-se-hace');
});

const post = (slug, lang, date, extra = {}) => ({ slug, lang, html: '<p>x</p>', meta: { slug, title: `T ${slug}`, description: 'D', date, tags: ['a'], readingMinutes: 1, ...extra } });
const projects = { slugs: ['chatbot-up'], segments: { 'es-AR': 'proyectos', 'en-US': 'projects' } };

test('sitemap: hreflang solo para los idiomas que existen y x-default al español', () => {
  const xml = buildSitemap(projects, [post('ambos', 'es-AR', '2026-12-01'), post('ambos', 'en-US', '2026-12-02'), post('solo-en', 'en-US', '2026-12-03')]);
  assert.match(xml, /<loc>https:\/\/nahuel\.app\/es\/blog<\/loc>/);
  const block = (loc) => xml.split('<url>').find((b) => b.includes(`<loc>${loc}</loc>`));
  const ambos = block('https://nahuel.app/en/blog/ambos');
  assert.match(ambos, /hreflang="es" href="https:\/\/nahuel\.app\/es\/blog\/ambos"/);
  assert.match(ambos, /hreflang="x-default" href="https:\/\/nahuel\.app\/es\/blog\/ambos"/);
  assert.match(ambos, /<lastmod>2026-12-02<\/lastmod>/);
  const soloEn = block('https://nahuel.app/en/blog/solo-en');
  assert.doesNotMatch(soloEn, /hreflang="es"/);
  assert.match(soloEn, /hreflang="x-default" href="https:\/\/nahuel\.app\/en\/blog\/solo-en"/);
  assert.equal(xml.includes('/es/blog/solo-en'), false);
});

test('feed RSS por idioma y sección de llms.txt entre marcadores', () => {
  const posts = [post('a', 'es-AR', '2026-12-01'), post('b', 'en-US', '2026-12-02')];
  const feed = buildFeed('es-AR', posts);
  assert.match(feed, /<rss version="2\.0"/);
  assert.match(feed, /<link>https:\/\/nahuel\.app\/es\/blog\/a<\/link>/);
  assert.equal(feed.includes('/blog/b'), false);

  const base = '# X\n\n## Sitio\n\n- a\n\n## MCP para agentes\n\n- b\n';
  const once = updateLlms(base, posts);
  assert.match(once, /## Blog/);
  assert.equal(updateLlms(once, posts), once); // idempotente
  assert.ok(updateLlms(once, []).startsWith('# X\n\n## Sitio\n\n- a\n\n'));
  assert.equal(updateLlms(once, []).includes('/blog/a'), false);
  assert.ok(blogLlmsSection(posts).includes('/en/blog/b'));
});
