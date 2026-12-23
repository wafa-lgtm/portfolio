// Run with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const temp = () => mkdtempSync(join(tmpdir(), "portfolio-"));

// Copies the content, applies a change, and runs the real build on the copy.
function build(change = () => {}, raw) {
  const dir = temp();
  for (const f of ["content", "images", "assets"]) cpSync(join(root, f), join(dir, f), { recursive: true });
  const file = join(dir, "content/projects.json"), siteFile = join(dir, "content/site.json");
  if (raw) writeFileSync(file, raw(readFileSync(file, "utf8")));
  else {
    const data = JSON.parse(readFileSync(file, "utf8")), site = JSON.parse(readFileSync(siteFile, "utf8"));
    change(data, site);
    writeFileSync(file, JSON.stringify(data)); writeFileSync(siteFile, JSON.stringify(site));
  }
  const run = spawnSync(process.execPath, [join(root, "scripts/build.mjs"), dir], { encoding: "utf8" });
  return { dir, code: run.status, text: run.stdout + run.stderr, read: (f) => readFileSync(join(dir, "_site", f), "utf8") };
}
const refused = (r, ...words) => {
  assert.notEqual(r.code, 0, "the build should stop");
  assert.ok(!existsSync(join(r.dir, "_site")), "nothing should be written");
  for (const w of words) assert.ok(r.text.includes(w), `expected "${w}" in:\n${r.text}`);
};
const sample = { id: "sample-project", title: "Sample project", summary: "A short text.", status: "live", section: "more", order: 9 };

test("broken JSON stops the build and says where", () => {
  refused(build(null, (t) => t.replace('"title": "Wordtrail",', '"title": "Wordtrail"')), "projects.json", 'just after "wordtrail"', "missing comma");
});
for (const field of ["id", "title", "summary", "status", "section", "order"]) {
  test(`missing "${field}" stops the build`, () => refused(build((d) => { const p = { ...sample }; delete p[field]; d.projects.push(p); }), `field "${field}"`, "required"));
}
test("two projects cannot share an id", () => refused(build((d) => d.projects.push({ ...sample, id: "wordtrail" })), '"wordtrail"', "already uses this id"));
test("values that are not allowed are refused", () => {
  refused(build((d) => d.projects.push({ ...sample, status: "finished" })), "sample-project", "status", "live, private, paused, in-progress");
  refused(build((d) => d.projects.push({ ...sample, section: "top" })), "section", "featured, more, business");
  refused(build((d) => d.projects.push({ ...sample, color: "purple" })), "color", "yellow");
  refused(build((d) => d.projects.push({ ...sample, order: "9" })), "order", "number");
  refused(build((d) => d.projects.push({ ...sample, sumary: "x" })), "sumary", "not known");
});
test("pictures must exist and be described", () => {
  refused(build((d) => d.projects.push({ ...sample, image: "nothing.png", imageAlt: "x" })), "nothing.png", "not in the images folder");
  refused(build((d) => d.projects.push({ ...sample, image: "Wordtrail.webp", imageAlt: "x" })), 'Did you mean "wordtrail.webp"');
  refused(build((d) => d.projects.push({ ...sample, image: "wordtrail.webp" })), "imageAlt", "describe the picture");
});
test("a private project cannot have a link", () => refused(build((d) => d.projects.push({ ...sample, status: "private", demo: "https://example.org/" })), "private", "demo"));
test("an unsafe link is refused", () => refused(build((d) => d.projects.push({ ...sample, demo: "javascript:alert(1)" })), "demo", "https://"));

test("a project with only the required fields works in each section", () => {
  for (const section of ["featured", "more", "business"]) {
    const r = build((d) => d.projects.push({ ...sample, section }));
    assert.equal(r.code, 0, r.text);
    assert.ok(r.read("index.html").includes("Sample project"));
    if (section === "featured") assert.ok(r.read("projects/sample-project/index.html").includes("Sample project"));
  }
});
test("a new study subject appears", () => {
  const r = build((d) => d.subjects.push({ id: "new-subject", title: "New subject", summary: "Text.", order: 9 }));
  assert.ok(r.read("index.html").includes("New subject") && r.read("projects/study-sites/index.html").includes("New subject"));
});
test("text is escaped", () => {
  const r = build((d) => d.projects.push({ ...sample, title: "<script>x</script>" }));
  assert.ok(!r.read("index.html").includes("<script>x"));
});
test("the site stays hidden from search engines until it is approved", () => {
  assert.ok(build((d, s) => { s.approved = false; }).read("index.html").includes('content="noindex"'));
  assert.ok(!build((d, s) => { s.approved = true; }).read("index.html").includes("noindex"));
});
test("the CV link appears only when there is a CV", () => {
  assert.ok(!build().read("index.html").includes("CV (PDF)"));
  refused(build((d, s) => { s.cv = "missing.pdf"; }), "cv", "PDF");
});

test("every page is complete and every internal link works", () => {
  const r = build();
  assert.equal(r.code, 0, r.text);
  const site = join(r.dir, "_site");
  const pages = readdirSync(site, { recursive: true }).filter((f) => f.endsWith(".html"));
  assert.equal(pages.length, JSON.parse(readFileSync(join(root, "content/projects.json"))).projects.filter((p) => p.section === "featured").length + 2);
  for (const f of pages) {
    const html = r.read(f);
    assert.equal(html.match(/<h1/g)?.length, 1, `${f}: one main title`);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /name="description" content="[^"]+"/);
    assert.doesNotMatch(html, /undefined|\[object|NaN|lorem|TODO|coming soon/i, f);
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [tag] of html.matchAll(/<img[^>]*>/g)) { assert.match(tag, /alt="[^"]+"/); assert.match(tag, /width="\d+" height="\d+"/); }
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (url.startsWith("#")) { assert.ok(ids.has(url.slice(1)), `${f}: ${url}`); continue; }
      if (/^(https|mailto):/.test(url)) continue;
      assert.ok(url.startsWith("/portfolio/"), `${f}: ${url}`);
      const [path, hash] = url.slice("/portfolio/".length).split("?")[0].split("#");
      const target = path === "" || path.endsWith("/") ? `${path}index.html` : path;
      assert.ok(existsSync(join(site, target)), `${f}: ${url}`);
      if (hash) assert.ok(r.read(target).includes(` id="${hash}"`), `${f}: ${url}`);
    }
  }
});
