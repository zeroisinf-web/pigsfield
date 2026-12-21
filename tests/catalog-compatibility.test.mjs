// The catalogue used to be assembled in the browser on four hub pages. It is now generated
// into one page per topic, and these are the guarantees that survived the move:
//
//   * a resource keeps the element id it had, so an old deep link and a shared link still
//     point at the same thing;
//   * every card shares a link to its own anchor;
//   * nothing was dropped on the way — including the groups too thin for a page of their
//     own, which stay on the hub.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { DESTINATIONS, loadCatalog, sourceFor, topicPayload } from "../tools/build-topics.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Normalize CRLF so the source-slice markers below match on Windows checkouts too.
const read = (name) => fs.readFileSync(path.join(ROOT, name), "utf8").replace(/\r\n/g, "\n");

/** Mirrors PF.slug in js/site.js. */
function slug(value) {
  const result = String(value || "resource")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 88);
  return result || "resource";
}

/** Every element id the browser catalogue produced. */
function legacyIds(data) {
  const ids = new Map();
  for (const [key] of Object.entries({ school: 1, teach: 1, tools: 1, govt: 1 })) {
    (data[key].sections || []).forEach((section, sectionIndex) => {
      (section.groups || []).forEach((group, groupIndex) => {
        (group.items || []).forEach((item, itemIndex) => {
          const id = item.resourceId || slug(`${item.title}-${section.resourceIdSection || sectionIndex + 1}-${groupIndex + 1}-${itemIndex + 1}`);
          ids.set(id, item.title);
        });
      });
    });
  }
  return ids;
}

function groupedItemCount(data) {
  return (data.sections || []).reduce((sectionTotal, section) =>
    sectionTotal + (section.groups || []).reduce((groupTotal, group) => groupTotal + (group.items || []).length, 0), 0);
}

test("moved catalogs preserve their original resource ID section numbers", () => {
  const data = loadCatalog();
  const teacherTraining = data.teacherTraining;
  const vocational = data.teach.sections[0];

  assert.equal(teacherTraining.resourceIdSection, 1);
  assert.equal(vocational.resourceIdSection, 2);
  // 148 after removing Tiwari Academy (3 cards) and folding Pathyacharya into the Sampark card.
  assert.ok(groupedItemCount(data.school) >= 148);
  // 23 since the misfiled duplicate of Rajasthan Sampark was merged into /rights/.
  assert.ok(groupedItemCount(data.teach) >= 23);

  const legacy = legacyIds(data);
  let checked = 0;
  for (const destination of DESTINATIONS) {
    for (const topic of destination.topics) {
      for (const item of topicPayload(sourceFor(data, destination, topic))) {
        assert.ok(legacy.has(item.id), `${destination.dest}/${topic.slug} invented the id ${item.id}`);
        checked++;
      }
    }
  }
  // 18 entries moved to AI Studio or were removed; four creative tools returned.
  // 2026-10-09: +10 state portal cards (/rights/your-state/) and +9 job and business portals (/skills/jobs-and-business/).
  // 2026-10-27: Nursery to Class 5 merged RSCERT and e-Jaadui Pitara into the NCERT card, and
  // StoryWeaver and Literacy Cloud into Read Along's card (-4); the rest keep their old ids.
  // Its apps, Hindi lessons, animated science, study help and rhymes channels became five
  // named cards (-12), each keeping the id of its first member.
  // 2026-12-08: Purnima Bharat moved out of the Nursery to Class 5 Arvind Gupta card into a
  // card of its own (+1, id purnima-bharat-nursery).
  // 2026-12-08: the NCERT card became the featured NCERT Library card (same id), and RSCERT
  // with e-Jaadui Pitara moved to a card of their own (+1, id rscert-ejaadui-pitara-1-1-1).
  // 2026-12-08: Sampark, Mission Gyan and Magnet Brains merged into one card on Nursery–5 (-2)
  // and Class 6–8 (-2), and Magnet Brains & Mission Gyan merged on Class 9–12 (-1); remaining
  // cards pin their old ids.
  // 2026-12-08: RSCERT (now the Rajasthan shelf) and e-Jaadui Pitara folded back into the
  // Nursery–5 NCERT Library card (-1, id rscert-ejaadui-pitara-1-1-1 retired).
  // 2026-12-21: Tiwari Academy removed (tiwari-academy-2-1-14, tiwari-academy-3-1-28) and
  // Pathyacharya shifted into sampark-foundation-1-1-3 (pathyacharya-1-1-13 retired).
  assert.equal(checked, 269, "every resource that has a page of its own must keep its id");
});

test("every topic card shares a link to its own anchor", () => {
  const page = read("learn/teacher-training/index.html");
  const cards = [...page.matchAll(/<article class="topic-item" id="([^"]+)">[\s\S]*?<\/article>/g)];
  assert.ok(cards.length >= 20, "the Teacher Training page must list its resources");
  for (const [card, id] of cards) assert.ok(card.includes(`data-share="${id}"`), `#${id} must share its own anchor`);
  assert.doesNotMatch(page, /data-save=|♡/, "the save heart was replaced by sharing");
});

test("every resource is reachable at its own anchor without running any JavaScript", () => {
  const data = loadCatalog();
  for (const destination of DESTINATIONS) {
    for (const topic of destination.topics) {
      const page = read(`${destination.dest}/${topic.slug}/index.html`);
      for (const item of topicPayload(sourceFor(data, destination, topic))) {
        assert.ok(page.includes(`id="${item.id}"`), `/${destination.dest}/${topic.slug}/ is missing #${item.id}`);
      }
    }
  }
});

test("splitting the catalogue across pages dropped nothing", () => {
  const data = loadCatalog();
  for (const destination of DESTINATIONS) {
    const total = (data[destination.module].sections || []).reduce((sum, section) =>
      sum + (section.groups || []).reduce((count, group) => count + (group.items || []).length, 0), 0);
    const hub = read(`${destination.dest}/index.html`);
    const onPages = destination.topics.reduce((sum, topic) =>
      sum + topicPayload(sourceFor(data, destination, topic)).length, 0);
    // Whatever did not earn a page of its own has to still be on the hub.
    const onHub = (hub.match(/<article class="topic-item"/g) || []).length;
    assert.equal(onPages + onHub, total, `/${destination.dest}/ lost ${total - onPages - onHub} resources in the split`);
  }
});

test("generated pages nest one H3 per resource beneath the page H1", () => {
  const page = read("learn/nursery-to-class-5/index.html");
  const headings = (page.match(/<h1>/g) || []).length;
  assert.equal(headings, 1);
  assert.equal((page.match(/<article class="topic-item"/g) || []).length, (page.match(/<span class="topic-symbol" aria-hidden="true">[^<]*<\/span><h3>/g) || []).length);
  assert.doesNotMatch(page, /<h2 class="catalog-direct-title">/);
});
