#!/usr/bin/env node
// NCERT Library catalogue packer.
//
// The library at /ncert/ lists every NCERT textbook (Class 1 to 12, vocational and
// third-language shelves) and twelve collections of other NCERT publications. The source
// catalogue was crawled from ncert.nic.in into a 1.6 MB catalog.js whose every book repeats
// its PDF base, cover, ZIP and twelve "Chapter N" objects. Nearly all of that can be
// derived from the book code, so this writes the same information as js/data/ncert.js at
// a fraction of the size:
//
//   book        [code, class, subject, language, title, chapters, extras, vocationalBase]
//   chapters    a count when they are "Chapter 1..N" with codes 01..N, else [[label, code]]
//   extras      "ps" style codes, or [label, path] for a file outside the book's code
//   item        [group, title, path-or-url, format, cover-path]
//
// Paths on https://ncert.nic.in/ are stored without that prefix; js/ncert.js adds it back.
//
//   node tools/ncert-catalog.mjs <path to catalog.js>
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "js", "data", "ncert.js");
const NCERT = "https://ncert.nic.in/";

const source = process.argv[2];
if (!source) {
  console.error("Usage: node tools/ncert-catalog.mjs <path to catalog.js>");
  process.exit(1);
}
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(source, "utf8"), context);
const catalog = context.window.NCERT_CATALOG;

const EXTRA_LABELS = {
  ps: "Prelims",
  an: "Answers",
  gl: "Glossary",
  ax: "Annexure",
  a1: "Appendix I",
  a2: "Appendix II",
  wc: "Warm-up and cool-down",
  lp: "Lekhak parichay",
  sm: "Supplementary material"
};

// Shorter, plainer names for the collections than the crawl's section titles.
const COLLECTIONS = {
  exemplar: ["Exemplar problems", "Extra practice for Maths and Science, Class 6 to 12"],
  labs: ["Lab manuals and kits", "Activity manuals and science kit guides"],
  primers: ["Language primers", "First readers in 40+ Indian languages"],
  barkha: ["Storybooks", "Barkha graded readers and children's books"],
  modules: ["Special modules", "Chandrayaan, AI, Constitution Day, G20 and more"],
  syllabus: ["Syllabus, NEP and NCF", "Syllabi, frameworks and learning outcomes"],
  practice: ["Model papers and bridge courses", "Board sample papers, bridge and CCE packages"],
  reference: ["Dictionaries, B.Ed and careers", "Trilingual dictionaries, B.Ed books, career guides"],
  journals: ["Journals and magazines", "School Science, Primary Teacher and more"],
  publications: ["Handbooks and other books", "Yoga, arts, health and ECCE handbooks"],
  epubs: ["State and skill e-books", "SCERT textbooks and PSSCIVE job-role books (EPUB)"],
  digital: ["Audio, accessibility and apps", "Talking books, sign language, DIKSHA and ePathshala"]
};

const SUBJECT_FIX = {
  "Creative Writing & Translation": "Creative Writing and Translation",
  "Graphics design": "Graphic Design",
  "New Age Graphics Design": "Graphic Design",
  "Apparal, Made-ups and Home Furnishing": "Apparel, Made-ups and Home Furnishing",
  Automative: "Automotive",
  Telcom: "Telecom",
  IT: "IT-ITeS"
};

// Spellings the crawl uses inside titles for a book's own language.
const LANGUAGE_ALIASES = { Odia: ["Oriya"], Maithili: ["Maithli"], Gujarati: ["Gujrati"], Assamese: ["Assemese"], Santhali: ["Santali"] };

function cleanTitle(title, language) {
  let value = String(title || "").replace(/\s+/g, " ").trim();
  value = value.replace(/([A-Za-z])\(/g, "$1 (");
  value = value.replace(/Wonderous/g, "Wondrous");
  // "Joyful-Mathematics", "Math-Mela", "Prakash-II": NCERT prints these with a space.
  value = value.replace(/([a-z])-(?=[A-Z])/g, "$1 ");
  // The language is shown beside every title, so "(Hindi)" after a Hindi book says nothing.
  value = value.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  const names = [language, ...(LANGUAGE_ALIASES[language] || [])].join("|");
  const own = new RegExp(`\\s*\\((?:${names})\\)$`, "i");
  if (own.test(value) && value.replace(own, "").length > 2) value = value.replace(own, "");
  return value;
}

function stripNcert(url) {
  // The source has a few hand-typed links: a stray byte-order mark inside a file name and an
  // HTML attribute pasted into two URLs ("…101.epub%20target=", "…/gM29c5dKQjg target=").
  let value = String(url || "").replace(/\uFEFF/g, "").replace(/(?:%20|\s)+target=.*$/i, "").trim();
  value = value.replace(/^https:\/\/ncert\.nic\.in\/https:\/\/ncert\.nic\.in\//, NCERT);
  return value.startsWith(NCERT) ? value.slice(NCERT.length) : value;
}

const languages = [];
const subjects = [];
const index = (list, value) => {
  let at = list.indexOf(value);
  if (at < 0) { list.push(value); at = list.length - 1; }
  return at;
};

function packBook(book) {
  const base = book.pdfBase.includes("/vocational/") ? 1 : 0;
  const expectedBase = base ? `${NCERT}vocational/pdf/` : `${NCERT}textbook/pdf/`;
  if (book.pdfBase !== expectedBase) throw new Error(`${book.code}: unexpected base ${book.pdfBase}`);
  const sequential = book.chapters.length === book.chapterCount && book.chapters.every((chapter, i) => chapter.code === String(i + 1).padStart(2, "0") && chapter.label === `Chapter ${i + 1}`);
  const chapters = sequential ? book.chapters.length : book.chapters.map((chapter) => [chapter.label, chapter.code]);
  const extras = (book.extras || []).map((extra) => {
    if (extra.url) return [extra.label, stripNcert(extra.url)];
    if (!EXTRA_LABELS[extra.code]) throw new Error(`${book.code}: unknown extra ${extra.code}`);
    return extra.code;
  });
  const subject = SUBJECT_FIX[book.subject] || book.subject;
  const record = [book.code, Number(book.classId), index(subjects, subject), index(languages, book.language), cleanTitle(book.title, book.language), chapters, extras];
  if (base) record.push(1);
  return record;
}

const shelves = {
  textbooks: catalog.textbooks.map(packBook),
  vocational: catalog.vocational.map(packBook),
  r3: catalog.r3.map(packBook)
};

const collections = catalog.wings.map((wing) => {
  const [name, blurb] = COLLECTIONS[wing.id] || [wing.name, wing.subtitle];
  const groups = [];
  const items = wing.items
    .filter((item) => item.title && item.url)
    .map((item) => {
      const record = [index(groups, item.group.trim()), item.title.replace(/\s+/g, " ").trim(), stripNcert(item.url), item.format];
      if (item.coverUrl) record.push(stripNcert(item.coverUrl));
      return record;
    });
  return { id: wing.id, name, blurb, source: wing.sourceUrl, groups, items };
});

const data = {
  updated: catalog.generatedAt,
  extras: EXTRA_LABELS,
  languages,
  subjects,
  shelves,
  collections
};

const banner = `// NCERT Library catalogue, packed by tools/ncert-catalog.mjs from a crawl of ncert.nic.in
// (${catalog.generatedAt}). Read by js/ncert.js; the format is described in that tool.
`;
fs.writeFileSync(OUT, `${banner}window.PF_NCERT = ${JSON.stringify(data)};\n`, "utf8");
const books = Object.values(shelves).reduce((sum, list) => sum + list.length, 0);
const items = collections.reduce((sum, item) => sum + item.items.length, 0);
console.log(`Wrote ${path.relative(ROOT, OUT)}: ${books} books, ${items} other items, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KiB.`);
