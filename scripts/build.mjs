// Builds the whole site into _site/ from content/, images/ and assets/. No dependencies.
// Usage: node scripts/build.mjs [project folder] [output folder]
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { validate, report, COLORS, STATUSES } from "./validate.mjs";

const root = resolve(process.argv[2] ?? ".");
const out = resolve(process.argv[3] ?? join(root, "_site"));
const result = validate(root);
if (!report(result)) process.exit(1);
const { site, content } = result;

const base = new URL(site.url).pathname; // "/portfolio/"
const byOrder = (a, b) => a.order - b.order;
const projects = [...content.projects].sort(byOrder);
const subjects = [...content.subjects].sort(byOrder);
const inSection = (s) => projects.filter((p) => p.section === s);
const featured = inSection("featured").map((p, i) => ({ ...p, color: p.color ?? Object.keys(COLORS)[i % 6] }));

/* ---------- small helpers ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]).replaceAll("Algiers 1", "Algiers&nbsp;1");
const heading = (s) => esc(s).replace(/(\w)-(\w)/g, "$1&#8288;-&#8288;$2"); // keeps "third-year" on one line
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const mark = (text, phrase, cls = "") => (phrase ? esc(text).replace(esc(phrase), () => `<mark${cls && ` class="${cls}"`}>${esc(phrase)}</mark>`) : esc(text));
const asList = (v) => (v === undefined || v === "" ? [] : Array.isArray(v) ? v : [v]);
const version = (f) => createHash("sha256").update(readFileSync(join(root, "assets", f))).digest("hex").slice(0, 8);
const asset = (f) => `${base}assets/${f}?v=${version(f)}`;

// Reads the width and height from the picture itself, so pages do not jump while loading.
function size(file) {
  const b = readFileSync(join(root, "images", file));
  if (b.toString("latin1", 0, 4) === "RIFF") {
    const type = b.toString("latin1", 12, 16);
    if (type === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (type === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
    return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue; }
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`The picture ${file} cannot be read. Save it again as .png, .jpg or .webp.`);
}
function img(file, alt, sizes, eager = false) {
  const [w, h] = size(file);
  const small = file.replace(/(\.\w+)$/, "-800$1");
  const srcset = existsSync(join(root, "images", small)) ? ` srcset="${base}images/${small} 800w, ${base}images/${file} ${w}w" sizes="${sizes}"` : "";
  return `<img src="${base}images/${file}"${srcset} width="${w}" height="${h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}
const label = (p) => p.label ?? STATUSES[p.status];
const pageOf = (p) => `${base}projects/${p.id}/`;
const siteLinks = (p, what = p.title) => [
  p.demo && `<a class="link" href="${esc(p.demo)}">Open the site<span class="sr"> of ${esc(what)}</span></a>`,
  p.code && `<a class="link" href="${esc(p.code)}">See the code<span class="sr"> of ${esc(what)}</span></a>`,
].filter(Boolean).join("");
const links = (html) => (html ? `<p class="links">${html}</p>` : "");

/* ---------- page frame ---------- */
function page({ title, description, path, body, script = false }) {
  const url = new URL(path, site.url).href;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${site.approved ? `<link rel="canonical" href="${esc(url)}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(site.url)}assets/social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(site.intro.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${asset("favicon.svg")}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${asset("touch-icon.png")}">
<link rel="preload" href="${base}assets/fonts/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset("style.css")}">
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="top wrap">
<a class="name" href="${base}">${esc(site.name)}</a>
<nav aria-label="Main"><ul>
<li><a href="${base}#projects">Projects</a></li>
<li><a href="${base}#how">How I work</a></li>
<li><a href="${base}#about">About</a></li>
<li><a href="${base}#contact">Contact</a></li>
</ul></nav>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer id="contact" class="contact"><div class="wrap sheet-row">
<h2>Contact</h2>
<ul class="contact-list">
${site.email ? `<li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>` : ""}
<li><a href="${esc(site.links.linkedin)}">LinkedIn</a></li>
<li><a href="${esc(site.links.github)}">GitHub</a></li>
${site.cv ? `<li><a href="${base}files/${esc(site.cv)}">CV (PDF)</a></li>` : ""}
</ul>
</div></footer>
${script ? `<script src="${asset("quiz.js")}" defer></script>` : ""}
</body>
</html>
`.replace(/\n{2,}/g, "\n");
}

/* ---------- home page ---------- */
const summary = (p) => `<p class="summary">${mark(p.summary, p.highlight)}</p>`;
const facts = (p) => (asList(p.facts).length ? `<ul class="facts">${asList(p.facts).map((f) => `<li>${rich(f)}</li>`).join("")}</ul>` : "");
const more = (p) => `<a class="button" href="${pageOf(p)}">Read how it works<span class="sr">: ${esc(p.title)}</span></a>`;
const isStudy = (p) => p.id === "study-sites";

function subjectCards(where) {
  const [first, ...rest] = subjects;
  if (!first) return "";
  const Tag = where === "home" ? "h4" : "h3";
  const card = (s, lead) => `<li class="subject${lead ? " lead" : ""}">
${s.image ? `<div class="shot">${img(s.image, s.imageAlt, lead ? "(min-width: 900px) 660px, 92vw" : "(min-width: 900px) 360px, 92vw")}</div>` : ""}
<div class="subject-text"><${Tag}>${esc(s.title)}</${Tag}>
<p>${esc(s.summary)}</p>
${links(siteLinks(s))}</div>
</li>`;
  return `<ul class="subjects">${card(first, true)}${rest.map((s) => card(s, false)).join("\n")}</ul>
<p class="soon">More subjects are on the way.</p>`;
}

function featuredBlock(p, i) {
  const shape = isStudy(p) || i === 0 ? "wide" : i === 1 ? "split" : "half";
  const tab = `<div class="tab"><h3><a href="${pageOf(p)}">${heading(p.title)}</a></h3>${p.label ? `<p class="label">${esc(p.label)}</p>` : ""}</div>`;
  const shot = !isStudy(p) && p.image ? `<div class="shot">${img(p.image, p.imageAlt, shape === "half" ? "(min-width: 900px) 560px, 92vw" : "(min-width: 900px) 700px, 92vw")}</div>` : "";
  const text = `<div class="body">${summary(p)}${facts(p)}<p class="links">${more(p)}${siteLinks(p)}</p>${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}</div>`;
  return `<article class="project ${shape}" style="--hl:${COLORS[p.color]}">${tab}${shot}${text}${isStudy(p) ? subjectCards("home") : ""}</article>`;
}

const row = (p) => `<li class="row">
<div class="row-shot">${p.image ? img(p.image, p.imageAlt, "(min-width: 700px) 260px, 92vw") : ""}</div>
<div><h3>${esc(p.title)}</h3><p>${mark(p.summary, "")}</p></div>
<div class="row-end">${p.label ? `<p class="label">${esc(p.label)}</p>` : ""}${links(siteLinks(p))}</div>
</li>`;

function quiz() {
  if (!site.quiz?.length) return "";
  const questions = site.quiz.map((q, n) => `<fieldset class="question"><legend>${n + 1}. ${esc(q.question)}</legend>
${q.options.map((o) => `<div class="option"${o.correct ? " data-correct" : ""}><button type="button">${esc(o.text)}</button><p class="why" hidden>${esc(o.explanation)}</p></div>`).join("\n")}
<p class="sr" role="status"></p></fieldset>`).join("\n");
  return `<section id="recall" class="cool" aria-labelledby="recall-title" hidden><div class="wrap sheet-row">
<div><h2 id="recall-title">What do you remember?</h2><p class="aside">Three questions, as in my study sites. <a href="#contact">Skip to contact</a></p></div>
<div class="quiz">${questions}</div>
</div></section>`;
}

const home = `<section class="hero wrap">
<div class="hero-text"><h1>${mark(site.intro.title, site.intro.highlight, "all").replace(". ", ". <br>")}</h1>
<p class="lede">${esc(site.intro.text)}</p>
<p class="links"><a class="button big" href="#projects">See my projects</a><a class="link" href="${esc(site.links.github)}">GitHub</a></p></div>
<nav class="key" aria-labelledby="key-title"><h2 id="key-title">Colour key</h2><ul>
${featured.map((p, i) => `<li style="--hl:${COLORS[p.color]}"><a href="${pageOf(p)}"><span class="swatch" aria-hidden="true"></span><span><strong>${esc(p.title)}</strong>${p.short ? `<span class="short">${esc(p.short)}</span>` : ""}</span>${i === 0 ? '<span class="start">Start here</span>' : ""}</a></li>`).join("\n")}
</ul></nav>
</section>
<section id="projects" class="cool"><div class="wrap">
<h2 class="section-title">Projects</h2>
<div class="featured">${featured.map(featuredBlock).join("\n")}</div>
</div></section>
<section class="wrap sheet-row" aria-labelledby="more-title"><h2 id="more-title">More projects</h2>
<ul class="rows">${inSection("more").map(row).join("\n")}</ul></section>
<section class="wrap sheet-row ruled" aria-labelledby="business-title"><h2 id="business-title">Business software and teamwork</h2>
<ul class="plain">${inSection("business").map((p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${links(siteLinks(p))}</li>`).join("\n")}</ul></section>
<section id="how" class="wrap sheet-row ruled" aria-labelledby="how-title"><h2 id="how-title">How I work</h2>
<ol class="steps">${site.howIWork.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("\n")}</ol></section>
<section id="about" class="wrap sheet-row ruled" aria-labelledby="about-title"><h2 id="about-title">About</h2>
<div class="about"><ul class="about-facts">${site.about.facts.map((f) => `<li>${esc(f)}</li>`).join("\n")}</ul>
<div><h3>Skills</h3><ul class="skills">${site.about.skills.map((s) => `<li>${esc(s)}</li>`).join("\n")}</ul></div></div></section>
${quiz()}`;

/* ---------- project pages ---------- */
function projectPage(p, i) {
  const next = featured[(i + 1) % featured.length];
  const block = (title, value) => {
    const items = asList(value);
    if (!items.length) return "";
    const list = title === "How it works" || title === "What I would improve";
    return `<section class="sheet-row ruled"><h2>${title}</h2>${list ? `<ul class="notes">${items.map((x) => `<li>${rich(x)}</li>`).join("")}</ul>` : `<div class="notes">${items.map((x) => `<p>${rich(x)}</p>`).join("")}</div>`}</section>`;
  };
  const actions = siteLinks(p).replace('class="link"', 'class="button big"');
  const gallery = asList(p.gallery).map((g) => `<figure><div class="shot">${img(g.image, g.alt, "(min-width: 900px) 560px, 92vw")}</div>${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</figure>`).join("\n");
  return `<article class="detail" style="--hl:${COLORS[p.color]}">
<header class="detail-top"><div class="wrap"><p><a class="back" href="${base}#projects">All projects</a></p>
<h1>${heading(p.title)}</h1><p class="label">${esc(label(p))}</p></div></header>
<div class="wrap">
<div class="detail-intro">${summary(p)}<div>${facts(p)}${links(actions)}${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}</div></div>
${p.image && !isStudy(p) ? `<figure class="hero-shot"><div class="shot">${img(p.image, p.imageAlt, "(min-width: 1200px) 1200px, 92vw", true)}</div>${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>` : ""}
${block("The problem", p.problem)}
${block("What I built", p.built)}
${isStudy(p) ? `<section class="sheet-row ruled stacked"><h2>The sites</h2><div>${subjectCards("page")}</div></section>` : ""}
${block("How it works", p.howItWorks)}
${gallery ? `<div class="gallery">${gallery}</div>` : ""}
${block("My part", p.myRole)}
${block("What I would improve", p.improve)}
${asList(p.tags).length ? `<section class="sheet-row ruled"><h2>Built with</h2><p class="notes">${asList(p.tags).map(esc).join(", ")}</p></section>` : ""}
</div>
${next && next.id !== p.id ? `<nav class="next" aria-label="Next project" style="--hl:${COLORS[next.color]}"><div class="wrap"><a href="${pageOf(next)}"><span>Next project</span><strong>${esc(next.title)}</strong></a></div></nav>` : ""}
</article>`;
}

/* ---------- write everything ---------- */
rmSync(out, { recursive: true, force: true });
const write = (file, text) => { mkdirSync(join(out, file, ".."), { recursive: true }); writeFileSync(join(out, file), text); };
write("index.html", page({ title: `${site.name}: tools that help people learn`, description: site.description, path: "", body: home, script: true }));
featured.forEach((p, i) => write(`projects/${p.id}/index.html`, page({ title: `${p.title} | ${site.name}`, description: p.summary, path: `projects/${p.id}/`, body: projectPage(p, i) })));
write("404.html", page({
  title: `Page not found | ${site.name}`, description: "This page does not exist.", path: "404.html",
  body: `<section class="wrap lost"><h1>This page does not exist.</h1><p class="lede">The address may have a typing mistake, or the page may have moved.</p><p class="links"><a class="button big" href="${base}">Go to the home page</a></p></section>`,
}));
write(".nojekyll", "");
cpSync(join(root, "assets"), join(out, "assets"), { recursive: true });
cpSync(join(root, "images"), join(out, "images"), { recursive: true });
if (site.cv) cpSync(join(root, "files", site.cv), join(out, "files", site.cv));
if (process.env.GITHUB_SHA) write("version.txt", `${process.env.GITHUB_SHA}\n`);
console.log(`Built ${featured.length + 2} pages.`);
