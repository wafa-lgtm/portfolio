// Checks the content files and explains every mistake in plain English.
// Used by the build, so a mistake stops the deployment and the old site stays online.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const COLORS = { yellow: "#ffe04a", green: "#86eba8", blue: "#8cd3ff", pink: "#ffb0be", orange: "#ffc078", teal: "#7fe3dc" };
export const STATUSES = { live: "Live", private: "Private", paused: "Paused", "in-progress": "In progress" };
export const SECTIONS = ["featured", "more", "business"];

const TEXT = "text", LIST = "text or list of texts", NUMBER = "number", GALLERY = "gallery";
const SUBJECT_FIELDS = { id: TEXT, title: TEXT, summary: TEXT, image: TEXT, imageAlt: TEXT, demo: TEXT, code: TEXT, order: NUMBER };
const PROJECT_FIELDS = {
  ...SUBJECT_FIELDS, short: TEXT, problem: LIST, built: LIST, howItWorks: LIST, myRole: LIST, improve: LIST, facts: LIST,
  highlight: TEXT, tags: LIST, status: TEXT, section: TEXT, color: TEXT, label: TEXT, note: TEXT, caption: TEXT, gallery: GALLERY,
};
const isText = (v) => typeof v === "string";
const filled = (v) => isText(v) && v.trim() !== "";
const isLink = (v) => { try { return isText(v) && new URL(v).protocol === "https:"; } catch { return false; } };

function readJson(root, file, errors) {
  let text;
  try { text = readFileSync(join(root, file), "utf8"); } catch { errors.push(`${file}: the file is missing.`); return null; }
  try { return JSON.parse(text.replace(/^\uFEFF/, "")); } catch (e) {
    const pos = Number(/position (\d+)/.exec(e.message)?.[1] ?? text.trimEnd().length);
    const before = text.slice(0, pos);
    const line = before.split("\n").length;
    const lastId = [...before.matchAll(/"id"\s*:\s*"([^"]*)"/g)].at(-1)?.[1];
    errors.push(`${file}: the file cannot be read. The problem is at line ${line} or just above it` +
      `${lastId ? `, in or just after "${lastId}"` : ""}. Look for a missing comma between two lines, an extra comma before } or ], or a missing quote mark.`);
    return null;
  }
}

function checkItem(item, i, kind, fields, required, images, errors) {
  if (typeof item !== "object" || item === null || Array.isArray(item)) { errors.push(`${kind} number ${i + 1}: it must be written between { and }.`); return; }
  const name = filled(item.id) ? `${kind} "${item.id}"` : `${kind} number ${i + 1}${filled(item.title) ? ` ("${item.title}")` : ""}`;
  const bad = (field, why) => errors.push(`${name}, field "${field}": ${why}`);

  for (const f of required) if (item[f] === undefined || item[f] === null || item[f] === "") bad(f, "it is required, but it is missing or empty.");
  for (const [f, v] of Object.entries(item)) {
    const type = fields[f];
    if (!type) { bad(f, `this field name is not known. Check the spelling. Allowed names: ${Object.keys(fields).join(", ")}.`); continue; }
    if (type === TEXT && !isText(v)) bad(f, "it must be text between quote marks.");
    if (type === NUMBER && !Number.isFinite(v)) bad(f, "it must be a number without quote marks, for example 5.");
    if (type === LIST && !(isText(v) || (Array.isArray(v) && v.every(filled)))) bad(f, 'it must be a text, or a list of texts such as ["first", "second"].');
  }
  if (filled(item.id) && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id)) bad("id", "use only small letters, numbers and single hyphens, for example my-new-project.");
  const choice = (f, allowed) => { if (filled(item[f]) && !allowed.includes(item[f])) bad(f, `"${item[f]}" is not allowed. Choose one of: ${allowed.join(", ")}.`); };
  if (fields.status) { choice("status", Object.keys(STATUSES)); choice("section", SECTIONS); choice("color", Object.keys(COLORS)); }
  for (const f of ["demo", "code"]) {
    if (filled(item[f]) && !isLink(item[f])) bad(f, "it must be a full address that starts with https://");
    if (filled(item[f]) && item.status === "private") bad(f, 'a project with status "private" cannot have a link. Remove the link, or change the status.');
  }
  if (filled(item.highlight) && isText(item.summary) && !item.summary.includes(item.highlight)) bad("highlight", "these exact words must also appear in the summary, with the same capital letters.");

  const picture = (file, alt, fileField, altField) => {
    if (!images.includes(file)) {
      const close = images.find((x) => x.toLowerCase() === String(file).toLowerCase());
      bad(fileField, `the picture "${file}" is not in the images folder.${close ? ` Did you mean "${close}"? Capital letters count.` : ""}`);
    } else if (!/\.(webp|png|jpe?g)$/i.test(file)) bad(fileField, "use a .webp, .png or .jpg picture.");
    if (!filled(alt)) bad(altField, "describe the picture in one sentence, for people who cannot see it.");
  };
  if (filled(item.image)) picture(item.image, item.imageAlt, "image", "imageAlt");
  if (item.gallery !== undefined) {
    if (!Array.isArray(item.gallery)) bad("gallery", "it must be a list between [ and ].");
    else item.gallery.forEach((g, n) => picture(g?.image, g?.alt, `gallery, picture ${n + 1}, image`, `gallery, picture ${n + 1}, alt`));
  }
}

function checkSite(site, root, errors) {
  const bad = (field, why) => errors.push(`content/site.json, field "${field}": ${why}`);
  for (const f of ["url", "name", "description"]) if (!filled(site[f])) bad(f, "it is required, but it is missing or empty.");
  if (typeof site.approved !== "boolean") bad("approved", "write true or false, without quote marks.");
  if (filled(site.url) && !(isLink(site.url) && site.url.endsWith("/"))) bad("url", "it must start with https:// and end with /");
  if (!filled(site.intro?.title) || !filled(site.intro?.text)) bad("intro", "it needs a title and a text.");
  else if (site.intro.highlight && !site.intro.title.includes(site.intro.highlight)) bad("intro, highlight", "these exact words must also appear in the intro title.");
  if (!Array.isArray(site.howIWork) || !site.howIWork.every((s) => filled(s?.title) && filled(s?.text))) bad("howIWork", "each step needs a title and a text.");
  for (const f of ["facts", "skills"]) if (!Array.isArray(site.about?.[f]) || !site.about[f].every(filled)) bad(`about, ${f}`, "it must be a list of texts.");
  for (const f of ["github", "linkedin"]) if (!isLink(site.links?.[f])) bad(`links, ${f}`, "it must be a full address that starts with https://");
  if (site.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email)) bad("email", "this does not look like an email address.");
  if (site.cv && !(filled(site.cv) && /^[\w.-]+\.pdf$/i.test(site.cv) && existsSync(join(root, "files", site.cv)))) bad("cv", `write only the name of a PDF, and put that PDF in a folder called "files".`);
  if (site.quiz !== undefined) {
    const ok = Array.isArray(site.quiz) && site.quiz.every((q) => filled(q?.question) && Array.isArray(q.options) && q.options.length > 1 &&
      q.options.every((o) => filled(o?.text) && filled(o?.explanation)) && q.options.filter((o) => o.correct === true).length === 1);
    if (!ok) bad("quiz", "each question needs a text, two or more options with an explanation, and exactly one correct option.");
  }
}

export function validate(root) {
  const errors = [], warnings = [];
  const images = existsSync(join(root, "images")) ? readdirSync(join(root, "images")) : [];
  const site = readJson(root, "content/site.json", errors);
  const content = readJson(root, "content/projects.json", errors);
  if (site) checkSite(site, root, errors);
  if (content) {
    const groups = [["projects", "Project", PROJECT_FIELDS, ["id", "title", "summary", "status", "section", "order"]], ["subjects", "Subject", SUBJECT_FIELDS, ["id", "title", "summary", "order"]]];
    const seen = new Set();
    for (const [key, kind, fields, required] of groups) {
      if (!Array.isArray(content[key])) { errors.push(`content/projects.json: the list "${key}" is missing.`); continue; }
      content[key].forEach((item, i) => {
        checkItem(item, i, kind, fields, required, images, errors);
        if (filled(item?.id)) { if (seen.has(item.id)) errors.push(`${kind} "${item.id}", field "id": another project or subject already uses this id. Choose a different one.`); seen.add(item.id); }
      });
    }
  }
  for (const f of images) {
    const kb = Math.round(statSync(join(root, "images", f)).size / 1024);
    if (kb > 400) warnings.push(`images/${f} is ${kb} KB. The site still works, but a picture under 400 KB opens faster on a phone.`);
  }
  return { errors, warnings, site, content };
}

export function report({ errors, warnings }) {
  for (const w of warnings) console.warn(`Note: ${w}`);
  if (!errors.length) return true;
  console.error(`\nThe site was NOT updated. The old version stays online.\nPlease fix ${errors.length === 1 ? "this problem" : `these ${errors.length} problems`}:\n`);
  errors.forEach((e, i) => {
    console.error(`  ${i + 1}. ${e}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=Content problem::${e.replace(/%/g, "%25").replace(/\n/g, " ")}`);
  });
  console.error("");
  return false;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (report(validate(process.cwd()))) console.log("The content files are correct.");
  else process.exit(1);
}
