const origin = process.env.AUDIT_ORIGIN || "http://127.0.0.1:3000";
const expectedCanonicalOrigin = process.env.EXPECTED_CANONICAL_ORIGIN || "https://desentupidorabrava24h.com.br";
const errors = [];
const titles = new Map();
const h1s = new Map();

const sitemapResponse = await fetch(new URL("/sitemap.xml", origin));
if (!sitemapResponse.ok) throw new Error(`Sitemap HTTP ${sitemapResponse.status}`);
const sitemap = await sitemapResponse.text();
const rawUrls = sitemap.split("<loc>").slice(1).map(part => part.split("</loc>")[0].trim()).filter(Boolean);
const seenUrls = new Set();
const urls = [];

for (const rawUrl of rawUrls) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    errors.push(`URL inválida no sitemap: ${rawUrl}`);
    continue;
  }
  if (parsed.origin !== expectedCanonicalOrigin) errors.push(`Domínio incorreto no sitemap: ${rawUrl}`);
  if (seenUrls.has(parsed.href)) errors.push(`URL duplicada no sitemap: ${rawUrl}`);
  seenUrls.add(parsed.href);
  urls.push(parsed.pathname);
}

if (!urls.includes("/")) errors.push("Homepage ausente do sitemap");

const robotsResponse = await fetch(new URL("/robots.txt", origin));
if (!robotsResponse.ok) errors.push(`robots.txt HTTP ${robotsResponse.status}`);
const robots = robotsResponse.ok ? await robotsResponse.text() : "";
const robotsLower = robots.toLowerCase();
if (!robotsLower.includes("user-agent: *")) errors.push("robots.txt sem regra geral para User-agent: *");
if (!robotsLower.includes("allow: /")) errors.push("robots.txt não libera o rastreamento público");
if (!robots.includes(`Sitemap: ${expectedCanonicalOrigin}/sitemap.xml`)) errors.push("robots.txt aponta para sitemap incorreto ou sem domínio oficial");
if (robotsLower.includes("disallow: /")) errors.push("robots.txt bloqueia o site inteiro");

let redirectCount = 0;
let noindexCount = 0;
for (const path of urls) {
  const response = await fetch(new URL(path, origin), { redirect: "follow" });
  const html = await response.text();
  if (response.status !== 200) errors.push(`${path}: HTTP ${response.status}`);
  if (response.redirected) {
    redirectCount++;
    errors.push(`${path}: redirecionamento até ${response.url}`);
  }
  if ((response.headers.get("x-robots-tag") || "").toLowerCase().includes("noindex")) {
    noindexCount++;
    errors.push(`${path}: X-Robots-Tag contém noindex`);
  }

  const title = html.match(new RegExp("<title>(.*?)</title>", "i"))?.[1]?.replaceAll("&amp;", "&").trim();
  const h1 = html.match(new RegExp("<h1[^>]*>(.*?)</h1>", "i"))?.[1]?.replace(new RegExp("<[^>]+>", "g"), "").trim();
  const canonical = html.match(new RegExp("<link[^>]*rel=[\"']canonical[\"'][^>]*href=[\"']([^\"']+)[\"']", "i"))?.[1]
    || html.match(new RegExp("<link[^>]*href=[\"']([^\"']+)[\"'][^>]*rel=[\"']canonical[\"']", "i"))?.[1];

  if (!title) errors.push(`${path}: sem title`);
  else if (titles.has(title)) errors.push(`${path}: title duplicado com ${titles.get(title)}`);
  else titles.set(title, path);

  if (!h1) errors.push(`${path}: sem H1`);
  else if (h1s.has(h1)) errors.push(`${path}: H1 duplicado com ${h1s.get(h1)}`);
  else h1s.set(h1, path);

  if (!canonical) errors.push(`${path}: canonical ausente`);
  else {
    try {
      const canonicalUrl = new URL(canonical);
      if (canonicalUrl.origin !== expectedCanonicalOrigin || canonicalUrl.pathname !== path) {
        errors.push(`${path}: canonical incorreta (${canonical})`);
      }
    } catch {
      errors.push(`${path}: canonical inválida (${canonical})`);
    }
  }

  if (!html.includes("application/ld+json")) errors.push(`${path}: sem JSON-LD`);
  if (!html.includes("FAQPage")) errors.push(`${path}: sem schema FAQPage`);
  if (!html.includes("Perguntas frequentes") && !html.includes("Perguntas sobre desentupimento")) {
    errors.push(`${path}: sem FAQ visível`);
  }
  if (!html.includes('class="budget-form"')) errors.push(`${path}: sem formulário de orçamento`);
  if (html.toLowerCase().includes("créditos das imagens") || html.includes("/creditos-de-imagens/")) {
    errors.push(`${path}: referência pública a créditos de imagens`);
  }
}

if (urls.length < 200) errors.push(`Sitemap insuficiente: ${urls.length} URLs; mínimo esperado 200`);

console.log("Relatório de auditoria técnica");
console.log(JSON.stringify({
  sitemapUrls: rawUrls.length,
  uniqueSitemapUrls: seenUrls.size,
  pagesChecked: urls.length,
  uniqueTitles: titles.size,
  uniqueH1s: h1s.size,
  redirects: redirectCount,
  noindexHeaders: noindexCount,
  errors: errors.length
}, null, 2));

if (errors.length) {
  console.error(errors.join(String.fromCharCode(10)));
  process.exit(1);
}
console.log(`Auditoria HTTP concluída: ${urls.length} URLs sem erros de status, canonical, metadados, JSON-LD, FAQ ou formulário.`);
