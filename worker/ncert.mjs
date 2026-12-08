// NCERT textbooks for the reader at /ncert/.
//
// ncert.nic.in sends no CORS headers and forbids framing (X-Frame-Options: SAMEORIGIN), so a
// page on pigsfield.com can neither fetch a chapter for PDF.js nor embed NCERT's own viewer.
// Before this route the only way to read a chapter was to leave the site for a raw PDF.
//
// This endpoint fetches one NCERT file at the edge and streams it back same-origin:
//   - one host only (ncert.nic.in), so it cannot be pointed anywhere else,
//   - only the file types the library reads (PDF chapters, JPEG/PNG covers),
//   - NCERT's HTML "page not found" answer is refused, not passed off as a PDF,
//   - Cloudflare's cache keeps each file, so NCERT serves a chapter once per PoP per month
//     instead of once per reader, which also makes NCERT's slow server fast for everyone
//     after the first visitor. (A missing file's HTML answer is cached the same way, which
//     is harmless: it is refused by type on every read, and expires with the rest.)
//
// The body is streamed, never buffered, so a 40 MB book costs the isolate no memory and the
// reader can show download progress from Content-Length.
//
// The library's Rajasthan shelf (tools/rajasthan-catalog.mjs) reads RSCERT's textbooks and
// covers from DIKSHA's file store the same way, so a visitor's browser still contacts only
// pigsfield.com. They are reached through a "diksha:" prefix and the one path shape DIKSHA
// uses, never a free URL. (RBSE's own PDFs sit behind a bot firewall, so the library links
// to them instead of fetching them.)

const NCERT_ORIGIN = "https://ncert.nic.in";
const SOURCES = {
  diksha: {
    origin: "https://files.odev.oci.diksha.gov.in",
    base: "ntp-content-production/",
    shape: /^(?:content\/assets\/do_\d+\/[^/]+\.pdf|(?:content|collection)\/do_\d+\/artifact\/[^/]+\.(?:png|jpe?g))$/i
  }
};
const HIT_TTL = 2592000; // 30 days. A published NCERT chapter changes about once a syllabus.
const MISS_TTL = 3600; // 1 hour, so an NCERT outage is not remembered.
const FETCH_TIMEOUT_MS = 20000; // Headers only; NCERT is slow, but not this slow.
const MAX_BYTES = 120 * 1024 * 1024; // Largest NCERT publication PDFs are ~60 MB.

const TYPES = {
  pdf: ["application/pdf"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"]
};
// Some NCERT folders answer with a generic binary type; the extension then decides.
const GENERIC_TYPES = new Set(["application/octet-stream", "binary/octet-stream", "application/x-download", ""]);

function ncertResponse(status, headers = {}) {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": status === 429 ? "no-store" : `public, max-age=${MISS_TTL}`,
      "X-Content-Type-Options": "nosniff",
      ...headers
    }
  });
}

/**
 * Turn the ?p= value into an ncert.nic.in URL (or a DIKSHA one for a "diksha:" path), or null.
 *
 * NCERT's own file names contain spaces, apostrophes, "&", ":" and en dashes, so the rule is
 * structural rather than a character whitelist: a relative path (no scheme, no leading
 * slash), no traversal in any spelling, no query or fragment, no control characters, a
 * known extension, and the resolved URL must still be on the source's host. DIKSHA paths are
 * also held to the one folder shape its books use.
 */
export function ncertTarget(raw) {
  let path = String(raw || "");
  let origin = NCERT_ORIGIN;
  const prefix = /^(diksha):/.exec(path);
  if (prefix) {
    const source = SOURCES[prefix[1]];
    path = path.slice(prefix[0].length);
    if (!source.shape.test(path)) return null;
    path = source.base + path;
    origin = source.origin;
  }
  if (!path || path.length > 400) return null;
  if (/[\u0000-\u001f\u007f\\?#]/.test(path)) return null;
  if (path.startsWith("/") || path.includes("//")) return null;
  if (/(^|\/)\.\.?(\/|$)/.test(path) || /%2e/i.test(path) || /%2f|%5c/i.test(path)) return null;
  const ext = /\.([a-z]+)$/i.exec(path);
  if (!ext || !TYPES[ext[1].toLowerCase()]) return null;
  let url;
  try {
    url = new URL(path, `${origin}/`);
  } catch (_) {
    return null;
  }
  if (url.origin !== origin || url.search || url.hash || url.username || url.password) return null;
  return { url, ext: ext[1].toLowerCase(), origin };
}

/**
 * Validate a single HTTP Range header for PDF byte-range streaming, or return "".
 * Only PDFs use progressive loading; multi-ranges and unbounded extremes fall back to GET.
 */
export function ncertRange(raw, ext) {
  if (ext !== "pdf" || !raw) return "";
  const match = /^bytes=(?:(\d+)-(\d+)|(\d+)-|-(\d+))$/.exec(String(raw).trim());
  if (!match) return "";
  if (match[1] !== undefined) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) return "";
    if (start > MAX_BYTES || end - start + 1 > MAX_BYTES) return "";
    return `bytes=${start}-${end}`;
  }
  if (match[3] !== undefined) {
    const start = Number(match[3]);
    return Number.isSafeInteger(start) && start <= MAX_BYTES ? `bytes=${start}-` : "";
  }
  const suffix = Number(match[4]);
  return Number.isSafeInteger(suffix) && suffix >= 1 && suffix <= MAX_BYTES ? `bytes=-${suffix}` : "";
}

async function fetchHeaders(target, range = "") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const headers = {
      Accept: target.ext === "pdf" ? "application/pdf" : "image/jpeg,image/png",
      // NCERT compresses nothing useful (PDF and JPEG are already compressed), and an
      // identity body keeps Content-Length honest for the reader's progress bar.
      "Accept-Encoding": "identity"
    };
    if (range) headers.Range = range;
    return await fetch(target.url.href, {
      redirect: "follow",
      signal: controller.signal,
      headers,
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: { "200-299": HIT_TTL, "404": MISS_TTL, "500-599": 0 }
      }
    });
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * GET /api/ncert?p=<path on ncert.nic.in, or a diksha: path>
 *
 * Answers the file's bytes, 404 when NCERT has no such file (or answers with a web page
 * instead), 502 when NCERT cannot be reached. The reader shows "Open on ncert.nic.in" for
 * anything but a 200, so a failure here never strands a reader.
 */
export async function handleNcert(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return ncertResponse(405, { Allow: "GET, HEAD" });
  }
  const target = ncertTarget(url.searchParams.get("p"));
  if (!target) return ncertResponse(400);

  if (env.NCERT_IP_RATE_LIMITER && typeof env.NCERT_IP_RATE_LIMITER.limit === "function") {
    const address = request.headers.get("CF-Connecting-IP") || "unknown";
    const limit = await env.NCERT_IP_RATE_LIMITER.limit({ key: address });
    if (!limit.success) return ncertResponse(429);
  }

  const range = ncertRange(request.headers.get("Range"), target.ext);
  const upstream = await fetchHeaders(target, range);
  if (!upstream) return ncertResponse(502);
  // A redirect is followed only while it stays on the source's own host.
  let landed = target.origin;
  try { landed = new URL(upstream.url || target.url.href).origin; } catch (_) {}
  if (upstream.status === 404 || upstream.status === 410 || landed !== target.origin) {
    try { await upstream.body?.cancel(); } catch (_) {}
    return ncertResponse(404);
  }
  if (upstream.status === 416) {
    const contentRange = upstream.headers.get("Content-Range");
    try { await upstream.body?.cancel(); } catch (_) {}
    return ncertResponse(416, contentRange ? { "Content-Range": contentRange } : {});
  }
  if (!upstream.ok || !upstream.body) {
    try { await upstream.body?.cancel(); } catch (_) {}
    return ncertResponse(502);
  }

  // NCERT answers a missing file with "200 OK" and its HTML error page. Only the type
  // tells the two apart, so anything that is not the file's own type is a miss.
  const type = String(upstream.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  const allowed = TYPES[target.ext];
  if (!allowed.includes(type) && !GENERIC_TYPES.has(type)) {
    try { await upstream.body.cancel(); } catch (_) {}
    return ncertResponse(404);
  }
  const length = Number(upstream.headers.get("Content-Length") || 0);
  if (length > MAX_BYTES) {
    try { await upstream.body.cancel(); } catch (_) {}
    return ncertResponse(413);
  }

  const partial = Boolean(range && upstream.status === 206);
  const contentRange = partial ? String(upstream.headers.get("Content-Range") || "").trim() : "";
  let status = 200;
  if (partial) {
    const rangeMatch = /^bytes \d+-\d+\/(\d+|\*)$/i.exec(contentRange);
    if (!rangeMatch) {
      try { await upstream.body.cancel(); } catch (_) {}
      return ncertResponse(502);
    }
    if (rangeMatch[1] !== "*" && Number(rangeMatch[1]) > MAX_BYTES) {
      try { await upstream.body.cancel(); } catch (_) {}
      return ncertResponse(413);
    }
    status = 206;
  }

  const headers = {
    "Content-Type": allowed[0],
    "Cache-Control": `public, max-age=${HIT_TTL}, stale-while-revalidate=${HIT_TTL}`,
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    // Never rendered as a document on our origin, whatever NCERT put inside the file.
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": "inline"
  };
  if (target.ext === "pdf") headers["Accept-Ranges"] = "bytes";
  if (partial) headers["Content-Range"] = contentRange;
  const encoded = String(upstream.headers.get("Content-Encoding") || "identity").toLowerCase();
  if (length && encoded === "identity") headers["Content-Length"] = String(length);
  if (request.method === "HEAD") {
    try { await upstream.body.cancel(); } catch (_) {}
    return new Response(null, { status, headers });
  }
  return new Response(upstream.body, { status, headers });
}
