// One line-icon per page: drawn on a 24×24 grid as strokes only, so every icon shares the
// same weight and corners. Stroke width, caps and colour come from css/site.css
// (.page-icon, .topic-card-icon), which keeps each icon to a few hundred bytes of path data.
//
// Generated pages (topic pages, hubs, exam pages) call pageIcon() from their generators.
// Hand-written pages are stamped by running this file:
//
//   node tools/page-icons.mjs           # write the icon before each page's <h1>
//   node tools/page-icons.mjs --check   # fail if a page's icon is missing or stale
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const ICONS = {
  // Pillar hubs
  learn: '<path d="M12 20.5V12"/><path d="M12 12c0-4.1 2.4-6.6 7-6.6 0 4.6-2.4 6.6-7 6.6Z"/><path d="M12 14.6c0-3.3-2-5.1-5.6-5.1 0 3.5 2 5.1 5.6 5.1Z"/><path d="M7 20.5h10"/>',
  skills: '<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5"/><path d="M3 12.8h18"/><path d="M10.5 12.8v1.8h3v-1.8"/>',
  tools: '<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M3 8.2h18"/><path d="M6.2 6.1h.01M8.7 6.1h.01"/><path d="m11 11.2 6.2 2.4-2.6 1-1 2.6-2.6-6Z"/>',
  rights: '<path d="M3.5 9 12 4.2 20.5 9"/><path d="M4.5 9.2h15"/><path d="M6.5 11.5v5.2M10 11.5v5.2M14 11.5v5.2M17.5 11.5v5.2"/><path d="M4.5 19.5h15M3 21h18"/>',
  exams: '<circle cx="11" cy="13" r="7.5"/><circle cx="11" cy="13" r="3.8"/><circle cx="11" cy="13" r=".6"/><path d="m11 13 8-8"/><path d="M16.2 4.6 19 5l.4 2.8"/>',

  // Nursery to PhD
  "nursery-to-class-5": '<rect x="3.5" y="12.5" width="8" height="8" rx="1.6"/><rect x="12.5" y="12.5" width="8" height="8" rx="1.6"/><rect x="8" y="3.5" width="8" height="8" rx="1.6"/>',
  "class-6-to-8": '<path d="M12 6.6C10.2 5.3 7.7 4.6 3.8 4.6v13.2c3.9 0 6.4.7 8.2 2 1.8-1.3 4.3-2 8.2-2V4.6c-3.9 0-6.4.7-8.2 2Z"/><path d="M12 6.6v13.2"/>',
  "class-9-to-12": '<path d="M9.3 3.5h5.4"/><path d="M10.4 3.5v5.4l-5.2 8.8a1.9 1.9 0 0 0 1.6 2.8h10.4a1.9 1.9 0 0 0 1.6-2.8l-5.2-8.8V3.5"/><path d="M7.4 14.2h9.2"/>',
  undergraduate: '<path d="M2 9.6 12 5l10 4.6-10 4.6L2 9.6Z"/><path d="M6 11.5v4.6c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.6"/><path d="M22 9.6v5.2"/>',
  postgraduate: '<rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M7 8h10M7 11.2h5.5"/><circle cx="16.5" cy="15.5" r="2.6"/><path d="m15.2 17.8-.8 3.4 2.1-1 2.1 1-.8-3.4"/>',
  "phd-and-research": '<ellipse cx="12" cy="12" rx="9.5" ry="3.7"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r=".9"/>',
  // Books on a shelf, one leaning: the NCERT Library at /ncert/.
  ncert: '<rect x="3.5" y="4" width="4.2" height="16.5" rx="1"/><rect x="8.7" y="6.5" width="4.2" height="14" rx="1"/><path d="m14.4 7.4 4-1.1 3.6 13.3-4 1.1-3.6-13.3Z"/><path d="M3 20.5h18"/>',
  "teacher-training": '<rect x="3" y="3.5" width="18" height="11.5" rx="1.6"/><path d="M7 7.8h6.5M7 11h4"/><path d="m8.2 20.5 2-5.5M15.8 20.5l-2-5.5"/>',

  // Digital Tools
  "privacy-and-browsers": '<path d="M12 3 4.5 6v5.6c0 4.5 3.2 8.2 7.5 9.4 4.3-1.2 7.5-4.9 7.5-9.4V6L12 3Z"/><path d="m8.8 12.1 2.2 2.2 4.3-4.4"/>',
  "files-and-remote-access": '<path d="M7.4 18.5h9.9a3.7 3.7 0 0 0 .4-7.4 5.7 5.7 0 0 0-11.1-1.4 4.4 4.4 0 0 0 .8 8.8Z"/><path d="M12 16v-5.2"/><path d="M9.8 13 12 10.8l2.2 2.2"/>',
  "creative-tools": '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="m21 15.6-5-5-8.6 8.9"/>',
  "research-tools": '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5.2 5.2"/><path d="M8 9h5M8 12h3.4"/>',
  directory: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5 5-2.2Z"/>',

  // Make Govt Accountable
  "information-and-records": '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5l-5-5Z"/><path d="M14 3.5v5h5"/><path d="M8.8 13h6.4M8.8 16.5h4.2"/>',
  "anti-corruption": '<rect x="2.5" y="6.5" width="19" height="11" rx="1.6"/><circle cx="12" cy="12" r="2.4"/><path d="M4 20 20 4"/>',
  "courts-and-legal-remedies": '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M2.5 13.5 5 7l2.5 6.5M16.5 13.5 19 7l2.5 6.5"/><path d="M2.5 13.5a2.5 2.5 0 0 0 5 0M16.5 13.5a2.5 2.5 0 0 0 5 0"/>',
  "commissions-and-regulators": '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v3H9V4.5"/><path d="m9 13.3 2 2 4-4.1"/>',
  "grievance-portals": '<path d="M5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 4v-4h-1A1.5 1.5 0 0 1 4 14.5v-9A1.5 1.5 0 0 1 5.5 4Z"/><path d="M12 7.5v3.6M12 13.3h.01"/>',
  "social-audit": '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c0-3.1 2.4-5.1 5.5-5.1s5.5 2 5.5 5.1"/><circle cx="17" cy="9" r="2.3"/><path d="M16.2 14.1c2.6-.2 4.3 1.6 4.3 4.4"/>',
  "parliament-and-representatives": '<path d="M3.5 20.5h17"/><path d="M5.5 20.5V13h13v7.5"/><path d="M9 13v7.5M12 13v7.5M15 13v7.5"/><path d="M6.5 13a5.5 5.5 0 0 1 11 0"/><path d="M12 7.5V3.5h2.6v1.6H12"/>',
  "media-and-fraud-reporting": '<path d="M3.5 10.2v3.6h3.2l9.3 5V5.2l-9.3 5H3.5Z"/><path d="m6.7 13.8 1.4 5.2h2.6l-1.2-4.4"/><path d="M19 9.5v5"/>',
  "criminal-and-financial-law": '<path d="m13.6 3.2 7.2 7.2"/><path d="m11.4 5.4 7.2 7.2"/><path d="m12.5 4.3-4.6 4.6 7.2 7.2 4.6-4.6"/><path d="m11.5 12.5-7.6 7.6"/><path d="M13 21h7.5"/>',
  "digital-governance": '<rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M10.5 18.5h3"/><path d="m9.4 10.6 1.8 1.8 3.4-3.6"/>',
  "your-state": '<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',

  // Vocational & Business
  "government-skill-portals": '<circle cx="12" cy="9" r="5.5"/><path d="m8.8 13.5-1.3 7.5 4.5-2.5 4.5 2.5-1.3-7.5"/><path d="m10 9 1.4 1.4 2.8-2.8"/>',
  "corporate-training": '<rect x="3.5" y="4.5" width="17" height="11.5" rx="1.6"/><path d="M2 19.5h20"/><path d="m7 12.8 3-3 2.5 2 4-4.2"/>',
  "coding-platforms": '<path d="M8.5 7.5 4 12l4.5 4.5M15.5 7.5 20 12l-4.5 4.5"/><path d="m13.5 5-3 14"/>',
  "jobs-and-business": '<path d="M4 9.5 5.5 4.5h13L20 9.5"/><path d="M4 9.5c0 1.4 1.1 2.5 2.7 2.5s2.6-1.1 2.6-2.5c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.1 2.5 2.6 2.5S20 10.9 20 9.5"/><path d="M5.5 12v8.5h13V12"/><path d="M10 20.5v-4.6h4v4.6"/>',

  // Competitive Exams
  upsc: '<path d="M3.5 20.5h17M3.5 8h17M5 5.5h14"/><path d="M5 8v12.5M19 8v12.5"/><path d="M9.5 20.5v-6a2.5 2.5 0 0 1 5 0v6"/>',
  ras: '<path d="M4 20.5V9h2.5V7H9v2h2V7h2v2h2V7h2.5v2H20v11.5"/><path d="M3 20.5h18"/><path d="M10 20.5v-4a2 2 0 0 1 4 0v4"/>',
  ssc: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/><path d="M13 20h7"/>',
  "ncert-books-for-upsc-ras-ssc": '<rect x="4" y="15" width="16" height="5" rx="1"/><rect x="5.5" y="10" width="13" height="5" rx="1"/><rect x="4.5" y="5" width="15" height="5" rx="1"/><path d="M7.5 17.5h4M8.5 12.5h3M7.5 7.5h4"/>',

  // Trust and community pages
  about: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"/>',
  submit: '<path d="M21 3 10.2 13.8"/><path d="M21 3 14.4 21l-4.2-7.2L3 9.6 21 3Z"/>',
  editorial: '<path d="M10.5 6.5h9.5M10.5 12h9.5M10.5 17.5h9.5"/><path d="m4 6.5 1.4 1.4 2.5-2.6M4 12l1.4 1.4 2.5-2.6M4 17.5l1.4 1.4 2.5-2.6"/>',
  privacy: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.6V17"/>',
  accessibility: '<circle cx="12" cy="4.8" r="1.7"/><path d="m5 8.6 7 1.4 7-1.4"/><path d="M12 10v4.6l-3 6M12 14.6l3 6"/>'
};

export function iconSvg(name) {
  const body = ICONS[name];
  if (!body) throw new Error(`No page icon named ${name}`);
  return `<svg viewBox="0 0 24 24" focusable="false">${body}</svg>`;
}

/** The tile shown above a page's <h1>. */
export const pageIcon = (name) => `<span class="page-icon" aria-hidden="true">${iconSvg(name)}</span>`;

/** The smaller tile at the top of a hub card. */
export const cardIcon = (name) => `<span class="topic-card-icon" aria-hidden="true">${iconSvg(name)}</span>`;

/** Hand-written pages and the icon each one carries. */
export const STATIC_PAGES = {
  "learn/index.html": "learn",
  "skills/index.html": "skills",
  "tools/index.html": "tools",
  "rights/index.html": "rights",
  "exams/index.html": "exams",
  "ncert/index.html": "ncert",
  "about/index.html": "about",
  "submit/index.html": "submit",
  "editorial/index.html": "editorial",
  "privacy/index.html": "privacy",
  "accessibility/index.html": "accessibility"
};

/** Put (or refresh) the icon directly before the page's first <h1>. */
export function stampIcon(html, name) {
  const cleared = html.replace(/<span class="page-icon" aria-hidden="true"><svg[^>]*>[\s\S]*?<\/svg><\/span>/, "");
  return cleared.replace(/<h1\b/, `${pageIcon(name)}<h1`);
}

export function build({ root = ROOT, check = false } = {}) {
  const stale = [];
  for (const [file, name] of Object.entries(STATIC_PAGES)) {
    const full = path.join(root, file);
    const html = fs.readFileSync(full, "utf8");
    const next = stampIcon(html, name);
    if (next === html) continue;
    if (check) stale.push(file);
    else fs.writeFileSync(full, next, "utf8");
  }
  return stale;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = build({ check });
  if (stale.length) {
    console.error(`Page icons are stale on: ${stale.join(", ")}. Run node tools/page-icons.mjs.`);
    process.exit(1);
  }
  console.log(check ? "Page icons are current." : `Page icons stamped on ${Object.keys(STATIC_PAGES).length} pages.`);
}
