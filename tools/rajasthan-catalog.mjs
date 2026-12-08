#!/usr/bin/env node
// Rajasthan shelf of the library at /ncert/.
//
// Rajasthan's own textbooks come from two official places, and nowhere else is current:
//
//   Class 1 to 8   RSCERT Udaipur writes them and publishes the PDFs on DIKSHA, the Ministry
//                  of Education's platform (board "State (Rajasthan)"). rstbraj.in, the old
//                  textbook-board site, now answers 410 Gone, and RSCERT's own site links
//                  guides and workbooks but not the textbooks.
//   Class 9 to 12  RBSE Ajmer lists the Rajasthan-only books on its "Books 2026-27" page;
//                  every other subject uses an NCERT book, already on the class shelves.
//
// DIKSHA books are pinned by id below, so a new edition is a deliberate one-line change; the
// RBSE list is pinned too (see RBSE_BOOKS). The library reads DIKSHA's PDFs through
// /api/ncert and links RBSE's.
// Each record in js/data/rajasthan.js is
//
//   [code, class, subject, language, title, cover, items, extras, source, alias?]
//   items/extras  [[label, file], ...]
//
// where a DIKSHA file is stored without DIKSHA_FILES in front (a PDF's "content/assets/"
// folder shortened to "a/") and an RBSE file as "rbse:<path on rajeduboard.rajasthan.gov.in>";
// js/ncert.js adds the prefixes back. cover is the book's own WebP in assets/rajasthan/,
// made from DIKSHA's poster by tools/rajasthan-covers.py (DIKSHA's thumbnails are ~56 px);
// RBSE books have none.
// source is the DIKSHA id (its public page is diksha.gov.in/play/...) or "rbse"; alias is a
// romanised title, so "nanhe kadam" finds नन्हे कदम.
//
//   node tools/rajasthan-catalog.mjs            write js/data/rajasthan.js
//   node tools/rajasthan-catalog.mjs --report   also print what each book contains
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "js", "data", "rajasthan.js");
const REPORT = process.argv.includes("--report");

const DIKSHA_API = "https://diksha.gov.in/api/";
const DIKSHA_FILES = "https://files.odev.oci.diksha.gov.in/ntp-content-production/";
const RBSE = "https://rajeduboard.rajasthan.gov.in/";
const RBSE_LIST = `${RBSE}books-2019/2026-27.htm`;

// RSCERT's 2025 textbooks (Class 1 to 5) are DIKSHA "Digital Textbook" collections: the
// whole book sits in a first "E-Textbook" unit and each lesson has its own PDF.
const COLLECTIONS = [
  // class, subject, DIKSHA id, title, romanised title for search
  [1, "Hindi", "do_31429542814681497613783", "नन्हे कदम भाग 1", "Nanhe Kadam"],
  [1, "English", "do_31429541410808627213846", "Little Learners, Part 1", ""],
  [1, "Mathematics", "do_31429550659794534413797", "गिनती का खेल भाग 1", "Ginti ka Khel"],
  [2, "Hindi", "do_31429548200919040013793", "नन्हे कदम भाग 2", "Nanhe Kadam"],
  [2, "English", "do_31429544724484096013791", "Little Learners, Part 2", ""],
  [2, "Mathematics", "do_31429550210943385613796", "गिनती का खेल भाग 2", "Ginti ka Khel"],
  [3, "Hindi", "do_31429679907566387214013", "हिन्दी सुमन भाग 1", "Hindi Suman"],
  [3, "English", "do_31429679175561216013967", "Step into English, Part 1", ""],
  [3, "Mathematics", "do_31429962893819084815503", "इकतारा भाग 1", "Iktara Ektara"],
  [3, "Environmental Studies", "do_31429682195852492814020", "हमारा परिवेश भाग 1", "Hamara Parivesh EVS"],
  [4, "Hindi", "do_31429964053748940815434", "हिन्दी सुमन भाग 2", "Hindi Suman"],
  [4, "English", "do_31429681309031628814017", "Step into English, Part 2", ""],
  [4, "Mathematics", "do_31430389047706419217380", "इकतारा भाग 2", "Iktara Ektara"],
  [4, "Environmental Studies", "do_31429966094887321615546", "हमारा परिवेश भाग 2", "Hamara Parivesh EVS"],
  [5, "Hindi", "do_31430390650056704017013", "हिन्दी सुमन भाग 3", "Hindi Suman"],
  [5, "English", "do_31429970824142848015487", "Step into English, Part 3", ""],
  [5, "Mathematics", "do_31430392656669900817814", "इकतारा भाग 3", "Iktara Ektara"],
  [5, "Environmental Studies", "do_31429969585527193615698", "हमारा परिवेश भाग 3", "Hamara Parivesh EVS"]
];

// Books RSCERT publishes as one PDF.
const SINGLE = [
  // class, subject, language, DIKSHA id, title, romanised title
  [3, "Computer", "Hindi", "do_31438959936671744011800", "आओ कम्प्यूटर सीखें", "Aao Computer Seekhen"],
  [4, "Computer", "Hindi", "do_31439880808363622413637", "आओ कम्प्यूटर सीखें", "Aao Computer Seekhen"],
  [5, "Computer", "Hindi", "do_31440936693200486412237", "आओ कम्प्यूटर सीखें", "Aao Computer Seekhen"],
  [6, "Hamara Rajasthan", "Hindi", "do_3139737150158192641275", "हमारा राजस्थान भाग 1", "Hamara Rajasthan"],
  [7, "Hamara Rajasthan", "Hindi", "do_3139743921498767361413", "हमारा राजस्थान भाग 2", "Hamara Rajasthan"],
  [8, "Hamara Rajasthan", "Hindi", "do_3139757050006814721697", "हमारा राजस्थान भाग 3", "Hamara Rajasthan"],
  [6, "Urdu", "Urdu", "do_31401186669100236814705", "जान पहचान", "Jaan Pehchaan"],
  [7, "Urdu", "Urdu", "do_31401186911333580817481", "जान पहचान", "Jaan Pehchaan"],
  [8, "Urdu", "Urdu", "do_31401187370965401617995", "जान पहचान", "Jaan Pehchaan"]
];

const TEACHER = /संदर्शिका|teacher/i;

async function getJson(url, body) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, body
        ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : {});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt >= 3) throw new Error(`${url}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

/** A DIKSHA file URL, from either of its two hosts, without the shared prefix. PDFs all sit
 *  under content/assets/, so that folder is dropped too and written back as "a/". */
function dikshaFile(url) {
  const match = /^https:\/\/(?:files\.odev\.oci\.diksha\.gov\.in|obj\.diksha\.gov\.in)\/ntp-content-production\/(.+)$/.exec(String(url || ""));
  if (!match) throw new Error(`Not a DIKSHA file: ${url}`);
  return match[1].replace(/^content\/assets\//, "a/");
}

const tidy = (value) => String(value || "").replace(/^\((?:new)\)\s*/i, "").replace(/\s+/g, " ").replace(/\s+([:,])/g, "$1").trim();
const isPdf = (node) => node.mimeType === "application/pdf" && node.artifactUrl;
// "Lesson 1. My Home", "Chapter-1 The Wheels", "अध्याय 1. शगुन का घर" all read "1. ..." and
// "Let Us Revise-l" (a lower-case L) reads "Let Us Revise I".
const unitName = (node) => tidy(node.name)
  .replace(/^(?:lesson|chapter|अध्याय)\s*-?\s*(\d+)\s*\.?\s*/i, "$1. ")
  .replace(/^(\d+)\s*\.\s*/, "$1. ")
  .replace(/\s*-\s*(l|I{1,3}|IV)$/, (_, numeral) => ` ${numeral === "l" ? "I" : numeral}`);

function pdfsUnder(node) {
  const found = [];
  const walk = (n) => {
    if (isPdf(n)) found.push(n);
    (n.children || []).forEach(walk);
  };
  (node.children || []).forEach(walk);
  return found;
}

async function collectionBook([cls, subject, id, title, alias]) {
  const { result } = await getJson(`${DIKSHA_API}course/v1/hierarchy/${id}`);
  const root = result.content;
  const units = root.children || [];
  const bookUnit = units.find((unit) => /e-?\s*textbook/i.test(unit.name) && pdfsUnder(unit).length);
  const whole = bookUnit ? pdfsUnder(bookUnit) : [];
  const extras = [];
  const books = whole.filter((pdf) => !TEACHER.test(pdf.name));
  books.forEach((pdf, i) => extras.push([books.length > 1 ? `Whole book, part ${i + 1}` : "Whole book", dikshaFile(pdf.artifactUrl)]));
  whole.filter((pdf) => TEACHER.test(pdf.name)).forEach((pdf) => extras.push(["Teacher guide", dikshaFile(pdf.artifactUrl)]));

  // A lesson's own PDF is the one in its "E-Textbook" unit; "Teacher Resource" copies are
  // annotated for teachers and are left out.
  const items = [];
  const missing = [];
  for (const unit of units) {
    if (unit === bookUnit || !/collection/.test(unit.mimeType || "")) continue;
    const ebook = (unit.children || []).find((child) => /e-?\s*textbook/i.test(child.name));
    const pdf = ebook ? pdfsUnder(ebook).find((node) => !TEACHER.test(node.name)) : null;
    if (pdf) items.push([unitName(unit), dikshaFile(pdf.artifactUrl)]);
    else if (tidy(unit.name)) missing.push(unitName(unit));
  }
  const language = subject === "English" ? "English" : "Hindi";
  return { cls, subject, language, title, alias, items, extras, source: id, missing, published: tidy(root.name) };
}

async function singleBook([cls, subject, language, id, title, alias]) {
  const { result } = await getJson(`${DIKSHA_API}content/v1/read/${id}?fields=name,artifactUrl,appIcon,mimeType`);
  const content = result.content;
  if (!isPdf(content)) throw new Error(`${id} is not a PDF`);
  return { cls, subject, language, title, alias, published: tidy(content.name), items: [["Whole book", dikshaFile(content.artifactUrl)]], extras: [], source: id, missing: [] };
}

// RBSE's "Books 2026-27" page (RBSE_LIST) names the Rajasthan-only books for Class 9 to 12.
// The site sits behind a bot firewall, so the list is copied here by hand rather than fetched,
// with RBSE's typing slips corrected ("Itihat", "Julies-Ceaser", "Krashi"). The files stay on
// RBSE's site and the library links to them. Each row is
//   [class, subject, language, title, file under books-2019/]
// where a language subject's book is in that language and the rest are Hindi-medium.
// Check the page each school year and update the rows when RBSE posts a new list.
const RBSE_BOOKS = [
  [9, "Computer", "English", "Information Technology", "books-2026/cls9/it.pdf"],
  [9, "Computer", "Hindi", "Information Technology (Hindi)", "books-2026/cls9/ithindi.pdf"],
  [9, "Gujarati", "Gujarati", "Gujarati", "books-2026/cls9/Gujrati.pdf"],
  [9, "Punjabi", "Punjabi", "Punjabi", "books-2026/cls9/Punjabi.pdf"],
  [9, "Sindhi", "Sindhi", "Sindhi", "books-2026/cls9/Sindhi.pdf"],
  [9, "Arts", "Hindi", "Kala Kunj", "books-2026/cls9/KalaKunj.pdf"],
  [9, "Sanskrit", "Sanskrit", "Kavya Kaumudi (Sanskrit II)", "books-2026/cls9/KavyaKaumudi.pdf"],
  [9, "Physical Education", "Hindi", "Sharirik evam Swasthya Shiksha", "books-2026/cls9/ssshiksha.pdf"],
  [9, "SUPW", "Hindi", "SUPW", "books-2026/cls9/SUPW.pdf"],
  [9, "Sanskrit", "Sanskrit", "Vyakaran Kaumudi (Sanskrit I)", "books-2026/cls9/VyakaranKaumudi.pdf"],
  [9, "Hamara Rajasthan", "Hindi", "Rajasthan Ko Jano, Part 1", "books-2026/cls9/rajasthanpart1.pdf"],
  [10, "Physical Education", "Hindi", "Sharirik evam Swasthya Shiksha", "books-2026/cls10/SHARIRIKSHIKSHA.pdf"],
  [10, "SUPW", "Hindi", "SUPW", "books-2026/cls10/SUPW.pdf"],
  [10, "Computer", "English", "Information Technology", "books-2026/cls10/it.pdf"],
  [10, "Computer", "Hindi", "Information Technology (Hindi)", "books-2026/cls10/ithindi.pdf"],
  [10, "Gujarati", "Gujarati", "Gujarati", "books-2026/cls10/Gujrati.pdf"],
  [10, "Arts", "Hindi", "Kala Kunj", "books-2026/cls10/KalaKunj.pdf"],
  [10, "Sanskrit", "Sanskrit", "Kavya Kaumudi (Sanskrit II)", "books-2026/cls10/KavyaKaumudi.pdf"],
  [10, "Punjabi", "Punjabi", "Punjabi", "books-2026/cls10/Punjabi.pdf"],
  [10, "Sindhi", "Sindhi", "Sindhi", "books-2026/cls10/Sindhi.pdf"],
  [10, "Sanskrit", "Sanskrit", "Vyakaran Kaumudi (Sanskrit I)", "books-2026/cls10/Vyakarankaumudi.pdf"],
  [10, "Hamara Rajasthan", "Hindi", "Rajasthan Ko Jano, Part 2", "books-2026/cls10/Rajasthanpart2.pdf"],
  [11, "English", "English", "The Guide", "books-2026/CLS11/TheGuide.pdf"],
  [11, "English", "English", "Julius Caesar", "books-2026/CLS11/JuliesCeaser.pdf"],
  [11, "Geology", "Hindi", "Bhu Vigyan", "books-2026/cls11/BhuVigyan.pdf"],
  [11, "Gujarati", "Gujarati", "Gujarati", "books-2026/cls11/Gujarati.pdf"],
  [11, "Life Skills", "Hindi", "Jeevan Kaushal", "books-2026/cls11/JeevanKaushal.pdf"],
  [11, "Prakrit", "Hindi", "Prakrit Bhasha", "books-2026/cls11/PrakatBhasha.pdf"],
  [11, "Rajasthani", "Rajasthani", "Sahitya Sujas", "books-2026/cls11/SahityaSujas.pdf"],
  [11, "Sindhi", "Sindhi", "Sindhi Sahitya", "books-2026/cls11/SindhiSahitya.pdf"],
  [11, "Persian", "Persian", "Persian", "books-2026/cls11/Persian.pdf"],
  [11, "Philosophy", "Hindi", "Darshan Shastra", "books-2026/cls11/DarshanShastra.pdf"],
  [11, "Hindi", "Hindi", "Kavyashastralok", "books-2026/cls11/Kawayashastralok.pdf"],
  [11, "Agriculture", "Hindi", "Krishi Rasayan", "books-2026/cls11/KrishiRasayan.pdf"],
  [11, "Agriculture", "English", "Agriculture Chemistry", "books-2026/cls11/AGRI_CHEM_11.pdf"],
  [11, "Agriculture", "Hindi", "Krishi Vigyan", "books-2026/cls11/KrishiVigyan.pdf"],
  [11, "Agriculture", "English", "Agriculture Science", "books-2026/cls11/AGRI_SCI_11.pdf"],
  [11, "Agriculture", "Hindi", "Krishi Jeev Vigyan", "books-2026/cls11/krashijeev.pdf"],
  [11, "Agriculture", "English", "Agriculture Biology", "books-2026/cls11/AGRI_BIO_11.pdf"],
  [11, "Biology", "Hindi", "Jeev Vigyan Prayogik", "books-2026/cls11/BIO_PRAC_11.pdf"],
  [11, "Public Administration", "Hindi", "Lok Prashasan", "books-2026/cls11/LokPrashasan.pdf"],
  [11, "Music", "Hindi", "Swar Vihar (Sangeet)", "books-2026/cls11/SangeetSwarVihar.pdf"],
  [11, "Environmental Science", "Hindi", "Paryavaran Vigyan", "books-2026/cls11/PrayavaranVigyan.pdf"],
  [11, "Punjabi", "Punjabi", "Punjabi", "books-2026/cls11/Punjabi.pdf"],
  [11, "Sanskrit", "Sanskrit", "Samanya Vigyan (Sanskrit)", "books-2026/cls11/SamanayVigyan.pdf"],
  [11, "Sanskrit", "Sanskrit", "Sanskrit Vangmayadarsh", "books-2026/cls11/SanskritVangmayadarsh.pdf"],
  [11, "Physical Education", "Hindi", "Sharirik Shiksha", "books-2026/cls11/SharirikShiksha.pdf"],
  [11, "Sanskrit", "Sanskrit", "Vyakaran Shastram", "books-2026/cls11/VyakaranShastram.pdf"],
  [11, "History", "Hindi", "Bharat Ke Itihas Ki Jhalak", "books-2026/cls11/Bharat_Ke_Itihas_Ki_Jhalak.pdf"],
  [12, "Agriculture", "Hindi", "Krishi Vigyan", "books-2026/cls12/KrishiVigyan.pdf"],
  [12, "Agriculture", "English", "Agriculture Science", "books-2026/cls12/AGRI_SCI_12.pdf"],
  [12, "Philosophy", "Hindi", "Darshan Shastra", "books-2026/cls12/DarshanShastra.pdf"],
  [12, "Music", "Hindi", "Swar Vihar (Sangeet)", "books-2026/cls12/SwarVihar.pdf"],
  [12, "Urdu", "Urdu", "Adabi Sugandh", "books-2026/cls12/AdhbiSugandh.pdf"],
  [12, "Sindhi", "Sindhi", "Ajho", "books-2026/cls12/Ajhosindhi.pdf"],
  [12, "Geology", "Hindi", "Bhu Vigyan", "books-2026/cls12/BhuVigyan.pdf"],
  [12, "Persian", "Persian", "Nigaristan-e-Farsi", "books-2026/cls12/Farsi.pdf"],
  [12, "Gujarati", "Gujarati", "Gujarati", "books-2026/cls12/Gujrati.pdf"],
  [12, "Hindi", "Hindi", "Kavyashastralok", "books-2026/cls12/Kavyashastralok.pdf"],
  [12, "Environmental Science", "Hindi", "Paryavaran Vigyan", "books-2026/cls12/ParyakaranVigyan.pdf"],
  [12, "Punjabi", "Punjabi", "Punjabi", "books-2026/cls12/Punjabi.pdf"],
  [12, "Public Administration", "Hindi", "Lok Prashasan", "books-2026/cls12/LokPrasasan.pdf"],
  [12, "Sanskrit", "Sanskrit", "Samanya Vigyan (Sanskrit)", "books-2026/cls12/SamanyaVigyan.pdf"],
  [12, "Rajasthani", "Rajasthani", "Sahitya Sujas", "books-2026/cls12/sahityasujasrajasthani.pdf"],
  [12, "Sanskrit", "Sanskrit", "Sanskrit Vangmayadarsh", "books-2026/cls12/SanskritVagmayadarsh.pdf"],
  [12, "Physical Education", "Hindi", "Sharirik Shiksha", "books-2026/cls12/SharirikShiksha.pdf"],
  [12, "Sanskrit", "Sanskrit", "Vyakaran Shastram", "books-2026/cls12/Vyakaranshashtram.pdf"],
  [12, "Agriculture", "Hindi", "Krishi Rasayan", "books-2026/cls12/KrashiRasayan.pdf"],
  [12, "Agriculture", "English", "Agriculture Chemistry", "books-2026/cls12/AGRI_CHEM_12.pdf"],
  [12, "Agriculture", "Hindi", "Krishi Jeev Vigyan", "books-2026/cls12/KrishiJeevVigyan.pdf"],
  [12, "Agriculture", "English", "Agriculture Biology", "books-2026/cls12/AGRI_BIO_12.pdf"],
  [12, "Biology", "Hindi", "Jeev Vigyan Prayogik", "books-2026/cls12/BIO_PRAC_12.pdf"],
  [12, "Prakrit", "Hindi", "Prakrit Bhasha", "books-2026/cls12/PrakratBhasha.pdf"],
  [12, "English", "English", "A Tiger for Malgudi", "books-2026/cls12/ATigerMalgudi.pdf"],
  [12, "Political Science", "Hindi", "Rashtra Nirman aur Bhavishya ki Chunautiyan", "books-2026/cls12/rashtranirman.pdf"]
];

const rbseBooks = () => RBSE_BOOKS.map(([cls, subject, language, title, file]) => (
  { cls, subject, language, title, alias: "", items: [["Whole book", `rbse:books-2019/${file}`]], extras: [], source: "rbse", missing: [] }
));

const SUBJECT_CODE = {
  Hindi: "hi", English: "en", Mathematics: "ma", "Environmental Studies": "ev", Computer: "it", "Hamara Rajasthan": "hr", Urdu: "ur"
};

function codeFor(book, taken) {
  const base = book.source === "rbse"
    ? `rb${book.cls}${book.items[0][1].split("/").pop().replace(/\.pdf$/i, "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 14)}`
    : `rj${book.cls}${SUBJECT_CODE[book.subject] || "x"}`;
  let code = base;
  for (let n = 2; taken.has(code); n++) code = `${base}${n}`;
  taken.add(code);
  return code;
}

const dikshaBooks = [];
for (const spec of COLLECTIONS) dikshaBooks.push(await collectionBook(spec));
for (const spec of SINGLE) dikshaBooks.push(await singleBook(spec));
const all = [...dikshaBooks, ...rbseBooks()];

const taken = new Set();
const missingCovers = [];
const records = all.map((book) => {
  const code = codeFor(book, taken);
  const cover = book.source === "rbse" ? "" : `assets/rajasthan/${code}.webp`;
  if (cover && !fs.existsSync(path.join(ROOT, cover))) missingCovers.push(code);
  const record = [code, book.cls, book.subject, book.language, book.title, cover, book.items, book.extras, book.source];
  if (book.alias) record.push(book.alias);
  return record;
});

if (REPORT) {
  for (const book of all) {
    console.log(`${String(book.cls).padStart(2)} ${book.subject.padEnd(22)} ${book.title.padEnd(34)} ${book.published && book.published !== book.title ? `[DIKSHA: ${book.published}] ` : ""} lessons ${String(book.items.length).padStart(2)}${book.missing.length ? ` (no PDF: ${book.missing.join(" | ")})` : ""}  extras ${book.extras.map((extra) => extra[0]).join(", ") || "-"}`);
  }
}

const data = {
  updated: new Date().toISOString().slice(0, 10),
  files: { diksha: DIKSHA_FILES, rbse: RBSE, rbseList: RBSE_LIST },
  books: records
};
const banner = `// Rajasthan shelf of the NCERT Library, written by tools/rajasthan-catalog.mjs from DIKSHA\n// (RSCERT, Class 1 to 8) and RBSE Ajmer's book list (Class 9 to 12). Read by js/ncert.js.\n`;
fs.writeFileSync(OUT, `${banner}window.PF_RAJASTHAN = ${JSON.stringify(data)};\n`, "utf8");
if (missingCovers.length) console.warn(`No cover yet for ${missingCovers.join(", ")}: run python tools/rajasthan-covers.py`);
console.log(`Wrote ${path.relative(ROOT, OUT)}: ${records.length} books, ${(fs.statSync(OUT).size / 1024).toFixed(1)} KiB.`);
