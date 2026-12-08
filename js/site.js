(function () {
  "use strict";

  const PF = (window.PF = window.PF || {});
  const root = document.documentElement;
  const base = root.dataset.base || "./";
  const page = document.body.dataset.page || "home";
  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  function relocateTool() {
    if (location.pathname.endsWith("/tools/creative-tools/") && location.hash === "#pdf-resizer-1-4-9") {
      location.replace("../files-and-remote-access/" + location.hash);
      return true;
    }
  }
  if (relocateTool()) return;
  window.addEventListener("hashchange", relocateTool);

  const pageMap = {
    home: "",
    learn: "learn/",
    skills: "skills/",
    tools: "tools/",
    exams: "exams/",
    watch: "watch/",
    rights: "rights/",
    ncert: "ncert/",
    ai: "ai/",
    about: "about/",
    editorial: "editorial/",
    accessibility: "accessibility/",
    privacy: "privacy/",
    submit: "submit/"
  };

  const dataScripts = {
    school: "js/data/school.js?v=012e911f45c6",
    teach: "js/data/teach.js?v=ba0ee06e1d0e",
    tools: "js/data/tools.js?v=78e7d4748c46",
    exams: "js/data/exams.js?v=2e1a8226c4ee",
    pigbang: "js/data/pigbang.js?v=9395c3e9ca34",
    govt: "js/data/govt.js?v=05e292fad015",
    ncert: "js/data/ncert.js?v=6c65c96851fa",
    rajasthan: "js/data/rajasthan.js?v=51f64fd869cd"
  };

  const dataPages = {
    school: "learn",
    teach: "skills",
    tools: "tools",
    exams: "exams",
    pigbang: "watch",
    govt: "rights"
  };

  // Search destinations must match DESTINATIONS in tools/build-topics.mjs.
  const topicRoutes = {
    school: { by: "section", slugs: ["nursery-to-class-5", "class-6-to-8", "class-9-to-12", "undergraduate", "postgraduate", "phd-and-research", "teacher-training"] },
    teach: { by: "group", slugs: ["government-skill-portals", "corporate-training", "coding-platforms", "jobs-and-business"] },
    tools: { by: "group", slugs: ["privacy-and-browsers", "files-and-remote-access", "creative-tools", "research-tools"] },
    govt: { by: "group", slugs: ["information-and-records", "anti-corruption", "courts-and-legal-remedies", "commissions-and-regulators", "grievance-portals", "social-audit", "parliament-and-representatives", "media-and-fraud-reporting", "criminal-and-financial-law", "digital-governance", "your-state"] }
  };

  const dataLabels = {
    school: "Nursery to PhD",
    teach: "Vocational & Business",
    tools: "Digital Tools",
    exams: "Competitive Exams",
    pigbang: "PigBang",
    govt: "Make Govt Accountable"
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  PF.escapeHtml = escapeHtml;

  PF.slug = function (value) {
    const slug = String(value || "resource")
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 88);
    return slug || "resource";
  };

  PF.path = function (key) {
    return base + (pageMap[key] || "");
  };

  /* pf:source-marks:start
   * One source-button vocabulary for the whole site. It used to live three times over —
   * js/catalog.js, js/watch.js and js/exams-page.js each carried their own copy of the
   * same marks, the same host tests and the same brand names, and they had already drifted.
   * tools/build-topics.mjs evaluates this exact slice when it generates the static topic
   * pages, so a generated page and a runtime page cannot disagree about what a YouTube
   * link looks like.
   */
  const SOURCE_MARK_PARTS = {
    "youtube": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><rect x=\"1\" y=\"4\" width=\"22\" height=\"16\" rx=\"5\" fill=\"#e62117\"/><path d=\"m10 8 6 4-6 4Z\" fill=\"white\"/></svg>",
    "google-play": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><path d=\"M3 2v20l11-10Z\" fill=\"#00a9e0\"/><path d=\"m3 2 14 8-3 2Z\" fill=\"#00c06b\"/><path d=\"m14 12 3 2 5-2-5-2Z\" fill=\"#ffcf00\"/><path d=\"m3 22 14-8-3-2Z\" fill=\"#f24c55\"/></svg>",
    "apple-store": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><rect width=\"24\" height=\"24\" rx=\"5\" fill=\"#147ce5\"/><path d=\"m9 5 10 16M15 5 5 21M4 15h16\" stroke=\"white\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
    "app": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><g fill=\"currentColor\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/></g></svg>",
    "download": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><path d=\"M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "document": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><path d=\"M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8M8 16h8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/></svg>",
    "website": "<svg viewBox=\"0 0 24 24\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><ellipse cx=\"12\" cy=\"12\" rx=\"4\" ry=\"9\"/><path d=\"M3 12h18\"/></g></svg>"
  };
  const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com", "www.youtube-nocookie.com"]);

  // A youtube.com/results link is a search, not a video: 96 catalogue links point there,
  // and treating them as video gives a red play affordance to a page that plays nothing.
  function isYouTubeSearch(url) {
    try {
      const parsed = new URL(url);
      return /(?:^|\.)youtube\.com$/i.test(parsed.hostname) && parsed.pathname === "/results";
    } catch (_) {
      return false;
    }
  }

  // A search the catalogue labels as a tutorial ("Tutorial", "YouTube Tutorial") is drawn as
  // a YouTube button that says "Tutorial", because that is where it takes you and what it
  // finds. It stays a plain link with no play affordance: a results page has no one video
  // for the in-site player to play.
  function isTutorialSearch(url, label) {
    return isYouTubeSearch(url) && /tutorial/i.test(String(label || ""));
  }

  function classifySource(url) {
    const value = String(url || "");
    if (isYouTubeSearch(value)) return "website";
    try {
      const parsed = new URL(value);
      if (parsed.protocol === "https:" && YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) return "video";
    } catch (_) {}
    if (/play\.google|apps\.apple|microsoft\.com\/store|apps\.microsoft/i.test(value)) return "app";
    if (/\.pdf(?:$|\?)|drive\.google\.com|docs\.google\.com/i.test(value)) return "document";
    return "website";
  }

  function sourceBrand(url, type) {
    const lower = String(url || "").toLowerCase();
    if (type === "video" && /(?:youtube\.com|youtu\.be|youtube-nocookie\.com)/.test(lower)) return "youtube";
    if (/play\.google\.com/.test(lower)) return "google-play";
    if (/apps\.apple\.com/.test(lower)) return "apple-store";
    // A release asset link starts a file download, so it says so rather than showing a globe.
    if (type === "website" && /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/(?:latest\/)?download\//.test(lower)) return "download";
    return type === "app" ? "app" : type;
  }

  function sourceMark(url, type) {
    const brand = sourceBrand(url, type);
    return '<span class="source-icon source-mark source-mark-' + brand + '" aria-hidden="true">' + (SOURCE_MARK_PARTS[brand] || SOURCE_MARK_PARTS.website) + "</span>";
  }

  PF.isYouTubeSearch = isYouTubeSearch;
  PF.isTutorialSearch = isTutorialSearch;
  PF.classifySource = classifySource;
  PF.sourceBrand = sourceBrand;
  PF.sourceMark = sourceMark;
  /* pf:source-marks:end */

  PF.safeUrl = function (value, protocols = ["https:", "http:"]) {
    try {
      const parsed = new URL(value, location.href);
      return protocols.includes(parsed.protocol) ? parsed.href : "";
    } catch (_) {
      return "";
    }
  };

  /* pf:resource-symbols:start
   * The deterministic symbol a resource is drawn with — its organization's mark where one
   * is known, otherwise its subject, otherwise its kind. tools/build-topics.mjs evaluates
   * this slice at build time so the symbol printed into a generated page is the same one
   * js/watch.js resolves at runtime, from the same table.
   */
  const RESOURCE_ORGANIZATIONS = [
    { key: "ncert", symbol: "📚", match: /\bncert\b|epathshala|ncert\.nic\.in|epathshala\.nic\.in/ },
    { key: "swayam-nptel", symbol: "🎓", match: /\bswayam\b|\bnptel\b|swayam\.gov\.in|nptel\.ac\.in/ },
    { key: "diksha", symbol: "🏫", match: /\bdiksha\b|diksha\.gov\.in/ },
    { key: "ignou", symbol: "🏫", match: /\bignou\b|egyankosh|ignou\.ac\.in/ },
    { key: "pratham", symbol: "📖", match: /\bpratham\b|storyweaver|pratham(?:books|openschool|digital)?\.org|storyweaver\.org\.in/ },
    { key: "ndli", symbol: "📚", match: /national digital library|\bndli\b|ndl\.gov\.in/ },
    { key: "scratch", symbol: "🐱", match: /\bscratch(?:jr)?\b|scratch\.mit\.edu|scratchjr\.org/ },
    { key: "khan-academy", symbol: "🧮", match: /khan academy|khanacademy\.org/ },
    { key: "duolingo", symbol: "🦉", match: /\bduolingo\b|duolingo\.com/ },
    { key: "ted", symbol: "🎤", match: /\bted(?:-ed)?\b|ted\.com|ed\.ted\.com/ },
    { key: "mit", symbol: "🎓", match: /mit opencourseware|\bmit ocw\b|ocw\.mit\.edu/ },
    { key: "harvard", symbol: "🎓", match: /\bharvard\b|harvard\.edu/ },
    { key: "coursera", symbol: "🎓", match: /\bcoursera\b|coursera\.org/ },
    { key: "edx", symbol: "🎓", match: /\bedx\b|edx\.org/ },
    { key: "sampark-foundation", symbol: "🤝", match: /sampark foundation|samparkfoundation\.org/ },
    { key: "magnet-brains", symbol: "🧲", match: /magnet brains|magnetbrains\.com/ },
    { key: "mission-gyan", symbol: "💡", match: /mission gyan|missiongyan\.com/ },
    { key: "arvind-gupta-toys", symbol: "🧸", match: /arvind gupta toys|arvindguptatoys\.com/ },
    { key: "tiwari-academy", symbol: "📐", match: /tiwari academy|tiwariacademy\.com/ },
    { key: "bodhaguru", symbol: "🧠", match: /\bbodhaguru\b/ },
    { key: "aumsum", symbol: "🧪", match: /aumsum/ },
    { key: "veritasium", symbol: "🔬", match: /\bveritasium\b/ },
    { key: "pbs", symbol: "📺", match: /\bpbs(?: kids)?\b|pbs\.org|pbskids\.org/ },
    { key: "national-geographic", symbol: "🌍", match: /national geographic|natgeo|nationalgeographic\.com/ },
    { key: "bbc", symbol: "📡", match: /\bbbc\b|bbc\.(?:com|co\.uk)/ },
    { key: "internet-archive", symbol: "🏛️", match: /internet archive|archive\.org/ },
    { key: "netflix", symbol: "🍿", match: /\bnetflix\b|netflix\.com/ },
    { key: "prime-video", symbol: "🎞️", match: /prime video|primevideo\.com/ },
    { key: "hotstar", symbol: "⭐", match: /\bhotstar\b|hotstar\.com/ },
    { key: "sony-liv", symbol: "🎭", match: /sony\s*liv|sonyliv\.com/ },
    { key: "zee5", symbol: "🎬", match: /\bzee5\b|zee5\.com/ },
    { key: "steam", symbol: "🎮", match: /\bsteam\b|store\.steampowered\.com/ },
    { key: "vimeo", symbol: "🎥", match: /\bvimeo\b|vimeo\.com/ },
    { key: "dailymotion", symbol: "🎥", match: /\bdailymotion\b|dailymotion\.com/ },
    { key: "canva", symbol: "🎨", match: /\bcanva\b|canva\.com/ },
    { key: "github", symbol: "🐙", match: /\bgithub\b|github\.com/ },
    { key: "hugging-face", symbol: "🤗", match: /hugging face|huggingface\.co/ },
    { key: "openai", symbol: "🤖", match: /\bopenai\b|\bchatgpt\b|openai\.com/ },
    { key: "anthropic", symbol: "🤖", match: /\banthropic\b|\bclaude\b|claude\.ai|anthropic\.com/ },
    { key: "zerodha", symbol: "📈", match: /\bzerodha\b|zerodha\.com/ },
    { key: "investopedia", symbol: "💹", match: /\binvestopedia\b|investopedia\.com/ },
    { key: "pubmed", symbol: "🧬", match: /\bpubmed\b|pubmed\.ncbi\.nlm\.nih\.gov/ },
    { key: "arxiv", symbol: "📄", match: /\barxiv\b|arxiv\.org/ },
    { key: "kaggle", symbol: "📊", match: /\bkaggle\b|kaggle\.com/ },
    { key: "election-commission", symbol: "🗳️", match: /election commission|\beci\b|eci\.gov\.in|cvigil\.eci\.gov\.in|nvsp\.in/ },
    { key: "indian-courts", symbol: "⚖️", match: /supreme court|high court|e-?courts?|sci\.gov\.in|hcraj\.nic\.in|ecourts\.gov\.in/ }
  ];

  const RESOURCE_TOPIC_SYMBOLS = [
    [/legal|law|rights?|rti|grievance|consumer|citizen|justice|court|लोकपाल|अधिकार|शिकायत/, "⚖️"],
    [/government|govt|scheme|portal|certificate|aadhaar|passport|voter|ration|सरकार|योजना|प्रमाण/, "🏛️"],
    [/exam|test|quiz|competitive|upsc|ias|ssc|railway|prelims|mains|syllabus|परीक्षा/, "🎯"],
    [/math|mathematics|algebra|geometry|calculus|arithmetic|statistics|गणित/, "➗"],
    [/physics|chemistry|biology|science|laboratory|experiment|विज्ञान/, "🔬"],
    [/health|medical|medicine|doctor|hospital|nursing|wellness|mental|स्वास्थ्य/, "🩺"],
    [/artificial intelligence|machine learning|\bai\b|chatbot/, "🤖"],
    [/code|coding|developer|programming|python|javascript|computer|software|तकनीक/, "💻"],
    [/book|textbook|ncert|library|reading|literature|pdf|पुस्तक/, "📚"],
    [/teacher|teaching|pedagogy|classroom|educator|school|college|university|शिक्षक|विद्यालय/, "🏫"],
    [/career|job|employment|internship|resume|interview|skill|काम|नौकरी/, "💼"],
    [/language|english|hindi|grammar|writing|speaking|communication|भाषा|हिंदी/, "🔤"],
    [/art|design|drawing|painting|photography|creative|craft|कला/, "🎨"],
    [/music|song|audio|गीत/, "🎵"],
    [/movie|film|video|channel|playlist|media|वीडियो/, "🎬"],
    [/finance|money|bank|investment|tax|insurance|economics|वित्त|पैसा/, "📈"],
    [/history|geography|culture|heritage|civilization|इतिहास|भूगोल/, "🌍"],
    [/environment|climate|nature|agriculture|farming|water|forest|पर्यावरण|कृषि/, "🌱"],
    [/sport|fitness|cricket|football|yoga|खेल|योग/, "⚽"],
    [/research|journal|citation|paper|scholar|phd|survey|अनुसंधान/, "🔎"],
    [/safety|security|cyber|emergency|disaster|सुरक्षा|आपदा/, "🛡️"],
    [/business|startup|entrepreneur|marketing|commerce|व्यवसाय/, "🚀"],
    [/transport|travel|train|road|aviation|यात्रा|परिवहन/, "🚆"],
    [/child|children|kids|early learning|बाल|बच्चे/, "🧸"],
    [/women|girl|gender|equality|महिला|लड़की/, "🤝"],
    [/accessib|disability|disabled|दिव्यांग/, "♿"],
    [/architecture|engineering|construction|civil|mechanical|इंजीनियर/, "⚙️"],
    [/weather|rain|storm|earthquake|flood|मौसम/, "🌦️"],
    [/food|nutrition|cook|recipe|खाना|पोषण/, "🍎"]
  ];

  const RESOURCE_TYPE_SYMBOLS = {
    rights: "⚖️",
    ai: "🤖",
    code: "💻",
    book: "📚",
    teaching: "🏫",
    research: "🔬",
    video: "🎬",
    app: "📱",
    document: "📄",
    group: "🧭",
    web: "🌐",
    website: "🌐"
  };

  function resourceHosts(values) {
    return (Array.isArray(values) ? values : [values]).map((value) => {
      const candidate = value && typeof value === "object" ? value.url : value;
      try { return new URL(candidate, location.href).hostname.toLowerCase().replace(/^www\./, ""); } catch (_) { return ""; }
    }).filter(Boolean);
  }

  function registrableResourceHost(host) {
    const parts = String(host || "").split(".").filter(Boolean);
    if (parts.length < 3) return parts.join(".");
    const indianInstitution = /\.(?:ac|co|edu|gov|nic|org)\.in$/.test(host);
    return parts.slice(indianInstitution ? -3 : -2).join(".");
  }

  function isGenericResourceHost(host) {
    return /^(?:www\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com|play\.google\.com|apps\.apple\.com|drive\.google\.com|docs\.google\.com)$/.test(String(host || ""));
  }

  function normalizeResourceTitle(value) {
    return String(value || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/\([^)]*\)/g, " ")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function resolveResourceIdentity(options = {}) {
    const title = String(options.title || options.name || "");
    const type = String(options.type || "website").toLowerCase();
    const hosts = resourceHosts(options.urls || options.url || []);
    const organizationHosts = [...new Set(hosts.filter((host) => !isGenericResourceHost(host)))].sort();
    const organizationHost = organizationHosts[0] || "";
    const organizationSearchable = `${title} ${organizationHosts.join(" ")}`.toLowerCase();
    const organization = RESOURCE_ORGANIZATIONS.find((candidate) => candidate.match.test(organizationSearchable));
    const canonicalTitle = normalizeResourceTitle(title).replace(/\s+/g, "-");
    const organizationKey = organization
      ? organization.key
      : (organizationHost ? registrableResourceHost(organizationHost) : canonicalTitle) || type;
    // Prose cannot change resource identity.
    const topic = RESOURCE_TOPIC_SYMBOLS.find(([pattern]) => pattern.test(title.toLowerCase()));
    const publicInstitution = hosts.some((host) => /\.(?:gov|nic)\.in$/.test(host));
    const symbol = organization && organization.symbol
      ? organization.symbol
      : topic ? topic[1]
        : publicInstitution ? "🏛️"
          : (RESOURCE_TYPE_SYMBOLS[type] || RESOURCE_TYPE_SYMBOLS.website);
    return { key: organizationKey, organization: organizationKey, symbol, type };
  }

  PF.resourceIdentityFor = function (options) {
    return resolveResourceIdentity(options);
  };

  PF.resourceOrganizationKeyFor = function (options) {
    return resolveResourceIdentity(options).key;
  };

  PF.resourceSymbolFor = function (options) {
    return resolveResourceIdentity(options).symbol;
  };

  // Kept for older page modules. Legacy seeds are ignored so card indexes can never affect identity.
  PF.resourceEmoji = function (text, _seed, type, urls) {
    return PF.resourceSymbolFor({ title: text, type, urls });
  };
  /* pf:resource-symbols:end */

  // Clear pf-recent-v2 and deprecated pf-language client keys.
  try {
    localStorage.removeItem("pf-recent-v2");
    localStorage.removeItem("pf-language");
  } catch (_) {}

  const ICON_MOON = '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  const ICON_SUN = '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';

  function setTheme(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    try { localStorage.setItem("pf-theme", theme); } catch (_) {}
    qsa("[data-theme-toggle]").forEach((button) => {
      const dark = theme === "dark";
      button.innerHTML = dark ? ICON_SUN : ICON_MOON;
      button.setAttribute("aria-label", dark ? "Use light theme" : "Use dark theme");
      button.title = dark ? "Use light theme" : "Use dark theme";
    });
  }

  function initialTheme() {
    try {
      const saved = localStorage.getItem("pf-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  setTheme(initialTheme());

  /* pf:chrome:start — also written into every page by tools/build-chrome.mjs */
  /* The six pillars, named once.
   *
   * The header called them Learn / PigBang / Exams / Skills / Tools / Rights while the
   * footer, the home cards and every page title called them by their real names, so the
   * same destination had two names depending on where a reader was standing. There is one
   * list now and everything that names a pillar reads it. */
  const PILLARS = [
    { key: "learn", name: "Nursery to PhD", blurb: "Books, courses, lectures, teacher training and research support, stage by stage." },
    { key: "watch", name: "PigBang", blurb: "The educational OTT: films, shows, channels, playlists and learning apps." },
    { key: "exams", name: "Competitive Exams", blurb: "NCERT roadmaps, mock tests and UPSC, RAS and SSC preparation." },
    { key: "skills", name: "Vocational & Business", blurb: "Government and industry training, coding and employability." },
    { key: "tools", name: "Digital Tools", blurb: "AI, research, privacy, file and creative tools with tutorials." },
    { key: "rights", name: "Make Govt Accountable", blurb: "RTI, grievance, legal aid and accountability routes." }
  ];
  PF.pillars = PILLARS;

  function navLink(key, label) {
    const current = page === key || page.startsWith(`${key}-`) ? ' aria-current="page"' : "";
    const pigbang = key === "watch" ? " data-pigbang-link" : "";
    return `<a href="${escapeHtml(PF.path(key))}"${pigbang}${current}>${escapeHtml(label)}</a>`;
  }

  function headerMarkup() {
    return `
      <div class="container header-inner">
        <a class="brand-lockup" href="${escapeHtml(PF.path("home"))}" aria-label="Pigsfield home">
          <img src="${escapeHtml(base + "assets/pigsfield-logo-ui.webp?v=5e3e55d40854")}" alt="" width="38" height="38" decoding="async">
          <span>Pigsfield</span>
        </a>
        <nav class="site-nav" id="site-nav" aria-label="The six pillars">
          ${PILLARS.map((pillar) => navLink(pillar.key, pillar.name)).join("")}
        </nav>
        <div class="header-actions">
          <button class="search-trigger" type="button" data-open-search aria-label="Search all Pigsfield resources">
            <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.6 15.6 4.6 4.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>Search</span><kbd>Ctrl K</kbd>
          </button>
          <button class="icon-button" type="button" data-theme-toggle aria-label="Change theme"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>
          <button class="icon-button menu-toggle" type="button" data-open-menu aria-controls="site-sidebar" aria-haspopup="dialog" aria-label="Open menu"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
        </div>
      </div>`;
  }

  function footerMarkup(year) {
    return `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand-lockup" href="${escapeHtml(PF.path("home"))}">
              <img src="${escapeHtml(base + "assets/pigsfield-logo-ui.webp?v=5e3e55d40854")}" alt="" width="38" height="38" loading="lazy" decoding="async">
              <span>Pigsfield</span>
            </a>
            <p>Free-first learning, skills and civic resources for India. Volunteer-led.</p>
            <nav class="footer-social" aria-labelledby="official-social-title" translate="no">
              <h2 class="sr-only" id="official-social-title">Our Official Social Media Handles</h2>
              <ul class="footer-social-list">
                <li><a href="https://www.facebook.com/61579505132769/" target="_blank" rel="noopener noreferrer" aria-label="Pigsfield on Facebook"><span class="social-mark facebook-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13.6 22v-8h2.8l.4-3h-3.2V9.1c0-.9.3-1.5 1.6-1.5H17V5c-.4-.1-1.4-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.5v3h2.8v8h3.3Z"/></svg></span><span>Facebook</span></a></li>
                <li><a href="https://www.youtube.com/@pigsfield" target="_blank" rel="noopener noreferrer" aria-label="Pigsfield on YouTube"><span class="social-mark youtube-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m9.5 7.8 7 4.2-7 4.2V7.8Z"/></svg></span><span>YouTube</span></a></li>
                <li><a href="https://www.instagram.com/pigsfield" target="_blank" rel="noopener noreferrer" aria-label="Pigsfield on Instagram"><span class="social-mark instagram-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.2" y="4.2" width="15.6" height="15.6" rx="4.4"/><circle cx="12" cy="12" r="3.5"/><circle class="social-dot" cx="17.4" cy="6.8" r="1"/></svg></span><span>Instagram</span></a></li>
                <li><a href="https://x.com/pigsfield" target="_blank" rel="noopener noreferrer" aria-label="Pigsfield on X"><span class="social-mark x-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M18.24 2.25h3.31l-7.23 8.26 8.51 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"/></svg></span><span>X</span></a></li>
                <li><a href="https://in.linkedin.com/in/priyadarshan-meghwal-431656210" target="_blank" rel="noopener noreferrer" aria-label="Pigsfield on LinkedIn"><span class="social-mark linkedin-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.4 8.2H3.2V21h3.2V8.2ZM4.8 3a1.9 1.9 0 1 0 0 3.8A1.9 1.9 0 0 0 4.8 3ZM20.8 13.7c0-3.9-2.1-5.8-4.9-5.8-2.3 0-3.3 1.2-3.9 2.1V8.2H8.8V21H12v-6.3c0-1.7.3-3.3 2.4-3.3 2 0 2.1 1.9 2.1 3.4V21h3.2l1.1-7.3Z"/></svg></span><span>LinkedIn</span></a></li>
              </ul>
            </nav>
          </div>
          <div>
            <div class="footer-title">Explore</div>
            <div class="footer-links">
              ${PILLARS.map((pillar) => navLink(pillar.key, pillar.name)).join("")}
            </div>
          </div>
          <div>
            <div class="footer-title">About</div>
            <div class="footer-links">
              ${navLink("about", "Why Pigsfield")}${navLink("submit", "Suggest a resource")}${navLink("ai", "AI Studio")}
            </div>
          </div>
          <div>
            <div class="footer-title">Trust</div>
            <div class="footer-links">
              ${navLink("editorial", "How we choose resources")}${navLink("accessibility", "Accessibility")}${navLink("privacy", "Privacy & terms")}
              <a href="mailto:zeroisinf@gmail.com?subject=Pigsfield%20correction">Report a problem</a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© <span data-year>${year}</span> Pigsfield</span>
          <span>Resources belong to their original providers.</span>
        </div>
      </div>`;
  }
  /* pf:chrome:end */

  function buildHeader() {
    const mount = qs("[data-site-header]");
    if (!mount) return;
    mount.className = "site-header";
    if (!mount.firstElementChild) mount.innerHTML = headerMarkup();
  }

  function buildFooter() {
    const mount = qs("[data-site-footer]");
    if (!mount) return;
    mount.className = "site-footer";
    if (!mount.firstElementChild) mount.innerHTML = footerMarkup(new Date().getFullYear());
    else qsa("[data-year]", mount).forEach((year) => { year.textContent = new Date().getFullYear(); });
  }

  /**
   * The header carries no border until the page has moved.
   *
   * A hairline drawn across the top of an untouched page cuts the hero's artwork off at the
   * fold, which is the one thing this design cannot afford. It appears on the first scroll
   * and goes again at the top, so the chrome only asserts itself once there is content
   * behind it to separate.
   */
  function watchHeaderScroll() {
    const header = qs("[data-site-header]");
    if (!header) return;
    let scrolled = null;
    let lastY = window.scrollY;
    let direction = "up";
    const sync = () => {
      const y = window.scrollY;
      const nextDirection = y < 120 ? "up" : y > lastY + 6 ? "down" : y < lastY - 6 ? "up" : direction;
      if (Math.abs(y - lastY) > 6 || y < 120) lastY = y;
      if (nextDirection !== direction) {
        direction = nextDirection;
        root.dataset.scrollDir = direction;
      }
      const next = y > 8;
      if (next === scrolled) return;
      scrolled = next;
      header.dataset.scrolled = String(next);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
  }

  /** The dock and dialog heads all draw from one 24-grid; this is that tag, written once. */
  const TAB_ICONS = "assets/tab-icons.svg?v=744e95cba16e";
  const uiIcon = (d) => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

  function dialogMarkup() {
    const mount = document.createElement("div");
    const tabIcon = (id) => `<svg aria-hidden="true" focusable="false"><use href="${escapeHtml(base + TAB_ICONS)}#${id}"/></svg>`;
    const tab = (key, label, icon) => `<a href="${escapeHtml(PF.path(key))}"${page === key ? ' aria-current="page"' : ""}>${tabIcon(icon)}<span>${label}</span></a>`;
    mount.innerHTML = `
      <nav class="tab-bar" aria-label="App navigation">
        ${tab("home", "Home", "home")}${tab("learn", "Learn", "learn")}${tab("watch", "PigBang", "watch")}${tab("exams", "Exams", "exams")}
        <button type="button" data-open-menu aria-controls="site-sidebar" aria-haspopup="dialog">${tabIcon("more")}<span>More</span></button>
      </nav>
      <aside class="support-dock support-dock-left" aria-label="AI Studio">
        <div class="support-action support-pair ai-pair">
          <a href="${escapeHtml(PF.path("ai"))}" data-open-ai aria-label="Open AI Studio"><span class="ai-dock-mark" aria-hidden="true">${uiIcon('M12 3.4 13.7 9l5.6 1.7-5.6 1.7L12 18l-1.7-5.6L4.7 10.7 10.3 9 12 3.4Z')}</span> AI Studio</a>
        </div>
      </aside>
      <aside class="support-dock support-dock-right" aria-label="Donate or give feedback">
        <div class="support-action support-pair">
          <button type="button" data-open-support aria-haspopup="dialog" aria-controls="support-dialog">${uiIcon('M3 8h18v4H3Zm2 5h14v8H5ZM12 8c-2-4-6-4-5-1Zm0 0c2-4 6-4 5-1Z')} Donate or Feedback</button>
        </div>
      </aside>

      <dialog class="site-sidebar" id="site-sidebar" aria-labelledby="site-sidebar-title">
        <div class="sidebar-head">
          <a class="brand-lockup" href="${escapeHtml(PF.path("home"))}" aria-label="Pigsfield home">
            <img src="${escapeHtml(base + "assets/pigsfield-logo-ui.webp?v=5e3e55d40854")}" alt="" width="34" height="34" loading="lazy" decoding="async">
            <span>Pigsfield</span>
          </a>
          <button class="icon-button" type="button" data-close-dialog aria-label="Close menu">×</button>
        </div>
        <div class="sidebar-body">
          <h2 class="sidebar-title" id="site-sidebar-title">Six pillars</h2>
          <nav class="sidebar-nav" aria-labelledby="site-sidebar-title">
            ${PILLARS.map((pillar) => `<a href="${escapeHtml(PF.path(pillar.key))}"${pillar.key === "watch" ? " data-pigbang-link" : ""}${page === pillar.key ? ' aria-current="page"' : ""}><span>${escapeHtml(pillar.name)}</span><small>${escapeHtml(pillar.blurb)}</small></a>`).join("")}
          </nav>
          <h2 class="sidebar-title" id="site-sidebar-more">About Pigsfield</h2>
          <nav class="sidebar-nav sidebar-nav-plain" aria-labelledby="site-sidebar-more">
            ${navLink("about", "Why Pigsfield")}${navLink("editorial", "How we choose resources")}${navLink("submit", "Suggest a resource")}${navLink("accessibility", "Accessibility")}${navLink("privacy", "Privacy & terms")}
          </nav>
        </div>
      </dialog>

      <dialog class="site-dialog wide" id="search-dialog" aria-labelledby="search-title">
        <div class="dialog-head"><h2 id="search-title">Search all resources</h2><button class="icon-button" type="button" data-close-dialog aria-label="Close search">×</button></div>
        <div class="dialog-body">
          <form class="global-search-form" id="global-search-form" role="search">
            <label class="sr-only" for="global-search-input">Search Pigsfield</label>
            <input id="global-search-input" type="search" autocomplete="off" placeholder="Try “NCERT physics”, “UPSC”, “RTI” or “coding”">
            <button class="button small" type="submit">Search</button>
          </form>
          <div class="search-status" id="global-search-status">Search curated resources and NCERT books across every Pigsfield path.</div>
          <div class="global-results" id="global-search-results"></div>
        </div>
      </dialog>

      <dialog class="site-dialog" id="share-dialog" aria-labelledby="share-title">
        <div class="dialog-head"><h2 id="share-title">Share with a friend</h2><button class="icon-button" type="button" data-close-dialog aria-label="Close sharing">×</button></div>
        <div class="dialog-body">
          <p class="share-preview" id="share-preview"></p>
          <div class="action-grid">
            <a class="action-option" id="share-whatsapp" href="https://wa.me/" target="_blank" rel="noopener noreferrer"><b aria-hidden="true">✆</b><span><strong>WhatsApp</strong><small>Send to a chat or group</small></span></a>
            <a class="action-option" id="share-telegram" href="https://t.me/" target="_blank" rel="noopener noreferrer"><b aria-hidden="true">✈</b><span><strong>Telegram</strong><small>Post to a channel or group</small></span></a>
            <button class="action-option" type="button" data-share-copy><b aria-hidden="true">⧉</b><span><strong>Copy link</strong><small>Paste it anywhere</small></span></button>
            <a class="action-option" id="share-email" href="mailto:"><b aria-hidden="true">@</b><span><strong>Email</strong><small>Send it to a teacher or parent</small></span></a>
          </div>
        </div>
      </dialog>

      <dialog class="site-dialog" id="support-dialog" aria-labelledby="support-title">
        <div class="dialog-head"><h2 id="support-title">You are why Pigsfield stays free</h2><button class="icon-button" type="button" data-close-dialog aria-label="Close">×</button></div>
        <div class="dialog-body">
          <p>No paywall, no ads, no sign-up. Pigsfield keeps going because people like you give a little, or tell us what to fix.</p>
          <div class="action-grid">
            <button class="action-option action-option-donate" type="button" data-open-donate><b aria-hidden="true">₹</b><span><strong>Donate</strong><small>Keep learning free for the next student</small></span></button>
            <button class="action-option" type="button" data-open-feedback><b aria-hidden="true">✎</b><span><strong>Feedback</strong><small>Report a broken link, suggest a resource or share an idea</small></span></button>
            <button class="action-option" type="button" data-share data-share-url="${escapeHtml(base)}"><b aria-hidden="true">↗</b><span><strong>Share Pigsfield</strong><small>Free for you, free for a friend</small></span></button>
          </div>
        </div>
      </dialog>

      <dialog class="site-dialog" id="donate-dialog" aria-labelledby="donate-title">
        <div class="dialog-head"><h2 id="donate-title">Keep Pigsfield free</h2><button class="icon-button" type="button" data-close-dialog aria-label="Close donation details">×</button></div>
        <div class="dialog-body donate-body">
          <p class="donate-ask">No ads, no paywall, no sign-up. Pigsfield stays free because people like you chip in. <strong>If it saved you time or money, please pass it forward.</strong></p>
          <div class="donate-amounts" role="group" aria-label="Choose an amount">
            <a class="button ghost" href="upi://pay?pa=zeroisinf@ibl&amp;pn=Pigsfield&amp;am=51&amp;cu=INR&amp;tn=Keep%20Pigsfield%20free">₹51</a>
            <a class="button ghost" href="upi://pay?pa=zeroisinf@ibl&amp;pn=Pigsfield&amp;am=101&amp;cu=INR&amp;tn=Keep%20Pigsfield%20free">₹101</a>
            <a class="button ghost" href="upi://pay?pa=zeroisinf@ibl&amp;pn=Pigsfield&amp;am=251&amp;cu=INR&amp;tn=Keep%20Pigsfield%20free">₹251</a>
            <a class="button ghost" href="upi://pay?pa=zeroisinf@ibl&amp;pn=Pigsfield&amp;am=501&amp;cu=INR&amp;tn=Keep%20Pigsfield%20free">₹501</a>
          </div>
          <div class="upi-box">
            <div class="upi-code"><span>UPI ID</span><code>zeroisinf@ibl</code><button class="button small ghost" type="button" data-copy="zeroisinf@ibl">Copy</button></div>
            <a class="button brand" href="upi://pay?pa=zeroisinf@ibl&amp;pn=Pigsfield&amp;cu=INR">Give any amount with UPI</a>
          </div>
          <p class="donate-note">Check the receiver name in your UPI app before paying. Thank you!</p>
          <p class="donate-note">Can't give right now? Telling one friend helps just as much. <button class="button small ghost" type="button" data-share data-share-url="${escapeHtml(base)}">Share Pigsfield</button></p>
        </div>
      </dialog>

      <dialog class="site-dialog" id="feedback-dialog" aria-labelledby="feedback-title">
        <div class="dialog-head"><h2 id="feedback-title">Help Pigsfield improve</h2><button class="icon-button" type="button" data-close-dialog aria-label="Close feedback">×</button></div>
        <div class="dialog-body">
          <p>Found a broken link, missing resource or unclear explanation? Tell us. Corrections, volunteers and thoughtful criticism are welcome.</p>
          <div class="action-grid">
            <a class="action-option" href="mailto:zeroisinf@gmail.com?subject=Pigsfield%20feedback"><b>@</b><span><strong>Send feedback</strong><small>zeroisinf@gmail.com</small></span></a>
            <a class="action-option" href="${escapeHtml(PF.path("submit"))}"><b>+</b><span><strong>Suggest a resource</strong><small>Use the contribution guide</small></span></a>
          </div>
        </div>
      </dialog>
      <div class="toast" id="site-toast" role="status" aria-live="polite"></div>`;
    document.body.append(...mount.children);
  }

  function showDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    const focusTarget = qs("input, button, a", dialog);
    if (focusTarget) setTimeout(() => focusTarget.focus(), 30);
  }

  PF.showDialog = showDialog;

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  PF.closeDialog = closeDialog;

  let toastTimer;
  PF.toast = function (message) {
    const toast = qs("#site-toast");
    if (!toast) return;
    toast.textContent = String(message || "").trim();
    if (!toast.textContent) {
      toast.classList.remove("show");
      return;
    }
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
      toast.textContent = "";
    }, 2600);
  };

  PF.copy = async function (text, success = "Copied") {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    PF.toast(success);
  };

  /* Sharing. A free site travels by word of mouth, so every resource card, every PigBang
   * title and the support dialogs carry a share button. Phones get the native share sheet,
   * which already lists WhatsApp; elsewhere a small dialog offers WhatsApp, Telegram, email
   * and a copyable link. Nothing is tracked: the link is the page, plus the card's anchor.
   */
  const SHARE_PITCH = "Free learning for India: NCERT, exam prep, skills and RTI help in one place.";
  let shareData = null;

  PF.share = function ({ title, text, url }) {
    shareData = {
      title: title || document.title,
      text: [title, text || SHARE_PITCH, "Free on Pigsfield · Pigsfield पर मुफ़्त"].filter(Boolean).join("\n"),
      url: url || location.href.split("#")[0]
    };
    if (navigator.share && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
      navigator.share(shareData).catch((error) => { if (!error || error.name !== "AbortError") openShareDialog(); });
      return;
    }
    openShareDialog();
  };

  function openShareDialog() {
    const { title, text, url } = shareData;
    const message = `${text}\n${url}`;
    qs("#share-preview").textContent = title;
    qs("#share-whatsapp").href = `https://wa.me/?text=${encodeURIComponent(message)}`;
    qs("#share-telegram").href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    qs("#share-email").href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(message)}`;
    showDialog(qs("#share-dialog"));
  }

  /* A share button names its card's anchor in data-share (empty for the page itself) and
   * may carry its own title, text or URL; otherwise the card's first paragraph is the text.
   * Generated topic pages and PigBang both rely on this one delegated listener. */
  function shareFrom(button) {
    const from = button.closest("dialog");
    if (from && /^(support|donate)-dialog$/.test(from.id)) closeDialog(from);
    const anchor = button.dataset.share;
    const blurb = !button.dataset.shareText && button.closest("article") && button.closest("article").querySelector("p");
    const text = (button.dataset.shareText || (blurb ? blurb.textContent : "")).trim().replace(/\s+/g, " ");
    PF.share({
      title: button.dataset.shareTitle || "",
      text: text.length > 160 ? `${text.slice(0, 157)}…` : text,
      url: button.dataset.shareUrl
        ? new URL(button.dataset.shareUrl, location.href).href
        : `${location.origin}${location.pathname}${anchor ? `#${encodeURIComponent(anchor)}` : ""}`
    });
  }

  function initShareButtons() {
    document.addEventListener("click", (event) => {
      const button = event.target.closest && event.target.closest("[data-share]");
      if (button) shareFrom(button);
    });
    qs("[data-share-copy]").addEventListener("click", () => shareData && PF.copy(shareData.url, "Link copied"));
    // The know-your-rights image card is drawn by js/rights-card.js, fetched on first use.
    document.addEventListener("click", (event) => {
      const button = event.target.closest && event.target.closest("[data-rights-card]");
      if (button) loadScript("js/rights-card.js?v=c2acd70afc92").then(() => PF.rightsCard(button.closest("article")), () => PF.toast("The image card could not load. Please try again."));
    });
  }

  PF.openExternal = function (url, title = "Resource") {
    const safe = PF.safeUrl(url);
    if (!safe) {
      PF.toast("This link could not be opened safely.");
      return;
    }
    const opened = window.open(safe, "_blank", "noopener");
    if (opened) opened.opener = null;
  };

  let scriptPromises = {};
  function loadScript(src) {
    if (scriptPromises[src]) return scriptPromises[src];
    scriptPromises[src] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = base + src;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        delete scriptPromises[src];
        reject(new Error(`Could not load ${src}`));
      };
      document.head.appendChild(script);
    });
    return scriptPromises[src];
  }

  function warmAIStudio() {
    return loadScript("js/ai-studio.js?v=ce8230bdada4");
  }

  function openAIStudio(event) {
    if (page === "ai") return;
    const trigger = event && event.target && event.target.closest && event.target.closest("[data-open-ai]");
    if (!trigger || trigger.closest("#ai-studio-mount") || trigger.closest(".ai-page-content")) return;
    if (event && typeof event.preventDefault === "function") {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
    }
    window.location.assign(PF.path("ai"));
  }
  PF.openAIStudio = openAIStudio;

  function loadData(key) {
    // The library's catalogues set their own globals; the rest share window.PF_DATA.
    const own = { ncert: "PF_NCERT", rajasthan: "PF_RAJASTHAN" }[key];
    if (own) {
      if (window[own]) return Promise.resolve(window[own]);
      return loadScript(dataScripts[key]).then(() => window[own]);
    }
    window.PF_DATA = window.PF_DATA || {};
    if (window.PF_DATA[key]) return Promise.resolve(window.PF_DATA[key]);
    return loadScript(dataScripts[key]).then(() => window.PF_DATA[key]);
  }

  let searchIndex = null;
  function genericSearchEntries(key, data) {
    const entries = [];
    (data.sections || []).forEach((section, sectionIndex) => {
      (section.groups || []).forEach((group, groupIndex) => {
        (group.items || []).forEach((item, itemIndex) => {
          const id = item.resourceId || PF.slug(`${item.title}-${section.resourceIdSection||1+sectionIndex}-${1+groupIndex}-${1+itemIndex}`);
          const route = topicRoutes[key];
          const slug = route ? route.slugs[route.by === "section" ? sectionIndex : groupIndex] : "";
          entries.push({
            title: item.title || item.desc || "Resource",
            description: item.desc || group.title || section.title || "",
            section: dataLabels[key],
            url: `${PF.path(dataPages[key])}${slug ? `${slug}/` : ""}#${encodeURIComponent(id)}`,
            haystack: `${item.title || ""} ${item.desc || ""} ${group.title || ""} ${section.title || ""}`.toLowerCase()
          });
        });
      });
    });
    return entries;
  }

  function examSearchEntries(data) {
    const entries = [];
    (data.roadmap && data.roadmap.rows || []).forEach((row) => {
      const id = `ncert-${PF.slug(row.subject)}`;
      entries.push({ title: `${row.subject} NCERT roadmap`, description: row.books || "UPSC, RAS and SSC reading path", section: "Competitive Exams", url: `${PF.path("exams")}ncert-books-for-upsc-ras-ssc/#${id}`, haystack: JSON.stringify(row).toLowerCase() });
    });
    (data.common && data.common.subjects || []).forEach((subject) => {
      const id = `subject-${PF.slug(subject.subject)}`;
      entries.push({ title: subject.subject, description: `${subject.exam || "Competitive Exams"} courses, marathons and books`, section: "Competitive Exams", url: `${PF.path("exams")}ssc/#${id}`, haystack: JSON.stringify(subject).toLowerCase() });
    });
    return entries;
  }

  function watchSearchEntries(data) {
    const entries = [];
    (data.tabs || []).forEach((tab) => {
      (tab.items || []).forEach((item, itemIndex) => {
        const id = PF.slug(`${item.name}-${tab.id}-${itemIndex + 1}`);
        entries.push({
          title: item.name || "PigBang resource",
          description: `${item.subject || ""}${item.desc ? ` · ${item.desc}` : ""}`,
          section: "PigBang",
          kind: "pigbang",
          url: `${PF.path("watch")}#${encodeURIComponent(id)}`,
          haystack: `${item.name || ""} ${item.subject || ""} ${item.desc || ""} ${(item.classes || []).join(" ")} ${item.price || ""}`.toLowerCase()
        });
      });
    });
    return entries;
  }

  const NCERT_ALIASES = {
    Mathematics: "maths math ganit",
    Science: "vigyan",
    "Social Science": "sst social samajik history geography civics",
    "The World Around Us": "evs environmental",
    "Political Science": "polity civics",
    Accountancy: "accounts"
  };

  function ncertSearchEntries(data) {
    const entries = [];
    const seen = new Set();
    const shelves = data.shelves || {};
    const subjects = data.subjects || [];
    const languages = data.languages || [];
    const base = PF.path("ncert");

    // A regional-language edition of a Hindi or English book is listed only when the search
    // names its language, so "maths" is not answered with one "Maths Mela" per language.
    const twins = new Set();
    for (const shelf of ["textbooks", "vocational", "r3"]) {
      for (const [, cls, , languageIndex, title] of shelves[shelf] || []) {
        const language = languages[languageIndex] || "";
        if (language === "Hindi" || language === "English") twins.add(`${cls}|${String(title).toLowerCase()}`);
      }
    }

    for (const shelf of ["textbooks", "vocational", "r3"]) {
      for (const record of shelves[shelf] || []) {
        const [code, cls, subjectIndex, languageIndex, title] = record;
        if (seen.has(code)) continue;
        seen.add(code);
        const subject = subjects[subjectIndex] || "";
        const language = languages[languageIndex] || "";
        const translation = language !== "Hindi" && language !== "English" && twins.has(`${cls}|${String(title).toLowerCase()}`);
        const clsLabel = cls >= 1 && cls <= 12 ? `Class ${cls}` : cls === 13 ? "Class 11–12" : "Special";
        const where = shelf === "vocational" ? "shelf=vocational" : shelf === "r3" ? "shelf=r3" : cls >= 1 && cls <= 12 ? `class=${cls}` : cls === 13 ? "class=11-12" : "class=all";
        const shelfNote = shelf === "vocational" ? " · Vocational" : shelf === "r3" ? " · Third language" : "";
        const displayTitle = language === "Hindi" || language === "English" ? `${title} · ${clsLabel}` : `${title} · ${clsLabel} · ${language}`;
        entries.push({
          title: displayTitle,
          description: `${subject} · ${language}${shelfNote}`,
          section: "NCERT Library",
          url: `${base}?${where}&book=${encodeURIComponent(code)}`,
          haystack: `ncert ${title} ${clsLabel} ${cls === 13 ? "class 11 class 12" : ""} ${subject} ${NCERT_ALIASES[subject] || ""} ${code} ${shelf}`.toLowerCase(),
          // The medium narrows a search ("science hindi") but never matches on its own, or
          // "english" would list every English-medium book.
          language: language.toLowerCase(),
          translation
        });
      }
    }

    for (const collection of data.collections || []) {
      const groups = collection.groups || [];
      const itemTitles = groups.map(() => []);
      for (const item of collection.items || []) itemTitles[item[0]]?.push(item[1]);
      entries.push({
        title: collection.name,
        description: collection.blurb || "NCERT collection",
        section: "NCERT Library",
        url: `${base}?collection=${encodeURIComponent(collection.id)}`,
        haystack: `ncert ${collection.name} ${collection.blurb || ""} ${groups.join(" ")}`.toLowerCase()
      });
      groups.forEach((group, groupIndex) => {
        entries.push({
          title: `${group} · ${collection.name}`,
          description: collection.name,
          section: "NCERT Library",
          url: `${base}?collection=${encodeURIComponent(collection.id)}&section=${encodeURIComponent(group)}`,
          haystack: `ncert ${group} ${collection.name} ${(itemTitles[groupIndex] || []).join(" ")}`.toLowerCase()
        });
      });
    }
    return entries;
  }

  function rajasthanSearchEntries(data) {
    const base = PF.path("ncert");
    return (data.books || []).map(([code, cls, subject, language, title, , , , source, alias]) => {
      const board = source === "rbse" ? "RBSE" : "RSCERT";
      return {
        title: `${title} · Class ${cls}`,
        description: `${subject} · ${language} · ${board}`,
        section: "Rajasthan books",
        url: `${base}?shelf=rajasthan&book=${encodeURIComponent(code)}`,
        haystack: `rajasthan ${board} ${title} ${alias || ""} class ${cls} ${subject} ${NCERT_ALIASES[subject] || ""} ${code}`.toLowerCase(),
        language: language.toLowerCase()
      };
    });
  }

  async function ensureSearchIndex() {
    if (searchIndex) return searchIndex;
    const keys = Object.keys(dataScripts);
    const datasets = await Promise.all(keys.map((key) => loadData(key)));
    searchIndex = [];
    keys.forEach((key, index) => {
      const data = datasets[index];
      if (!data) return;
      if (key === "pigbang") searchIndex.push(...watchSearchEntries(data));
      else if (key === "exams") searchIndex.push(...examSearchEntries(data));
      else if (key === "ncert") searchIndex.push(...ncertSearchEntries(data));
      else if (key === "rajasthan") searchIndex.push(...rajasthanSearchEntries(data));
      else searchIndex.push(...genericSearchEntries(key, data));
    });
    return searchIndex;
  }

  function searchEntries(query, entries) {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return entries
      .map((entry) => {
        const title = entry.title.toLowerCase();
        const inLanguage = (term) => Boolean(entry.language) && term.length > 2 && entry.language.startsWith(term);
        if (!terms.every((term) => entry.haystack.includes(term) || inLanguage(term))) return null;
        if (entry.language && !terms.some((term) => entry.haystack.includes(term))) return null;
        if (entry.translation && !terms.some(inLanguage)) return null;
        let score = 0;
        terms.forEach((term) => {
          if (title === term) score += 12;
          else if (title.startsWith(term)) score += 8;
          else if (title.includes(term)) score += 5;
          else score += 1;
        });
        return { entry, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
      .slice(0, 48)
      .map((result) => result.entry);
  }

  function renderSearchResults(results, query) {
    const target = qs("#global-search-results");
    const status = qs("#global-search-status");
    if (!results.length) {
      status.textContent = `No close matches for “${query}”. Try a broader stage, subject, exam or tool.`;
      target.innerHTML = `<div class="empty-state"><strong>No dead end</strong><p>Suggest the missing resource and help the next learner find it.</p><a class="button ghost small" href="${escapeHtml(PF.path("submit"))}">Suggest a resource</a></div>`;
      return;
    }
    status.textContent = `${results.length} best matches. Results open the exact collection and resource.`;
    target.innerHTML = results.map((item) => `
      <a class="global-result"${item.kind === "pigbang" ? " data-pigbang-link" : ""} href="${escapeHtml(item.url)}">
        <span class="result-monogram">${escapeHtml(item.section.slice(0, 2).toUpperCase())}</span>
        <span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.description)}</small></span>
        <em>${escapeHtml(item.section)}</em>
      </a>`).join("");
  }

  async function performGlobalSearch(query) {
    const status = qs("#global-search-status");
    const target = qs("#global-search-results");
    if (!query.trim()) {
      status.textContent = "Search curated resources and NCERT books across every Pigsfield path.";
      target.innerHTML = "";
      return;
    }
    status.textContent = "Opening the full Pigsfield map…";
    target.innerHTML = `<div class="empty-state"><strong>Searching every path</strong><p>The catalog loads only when you need it, keeping the rest of the site fast.</p></div>`;
    try {
      const entries = await ensureSearchIndex();
      renderSearchResults(searchEntries(query, entries), query);
    } catch (_) {
      status.textContent = "The catalog could not load. Check your connection and try again.";
      target.innerHTML = "";
    }
  }

  function openSearch(query = "") {
    const dialog = qs("#search-dialog");
    const input = qs("#global-search-input");
    showDialog(dialog);
    input.value = query;
    if (query) performGlobalSearch(query);
    setTimeout(() => input.focus(), 40);
  }

  const detailsMotion = new WeakMap();
  let detailsObserver = null;
  let pinnedSummaryTimer = 0;

  function isDetailsElement(element) {
    return Boolean(element && element.tagName === "DETAILS");
  }

  function directDetailsSummary(details) {
    return Array.from(details.children || []).find((child) => child.tagName === "SUMMARY") || null;
  }

  function detailsKind(details) {
    const explicit = details.getAttribute("data-accordion-key");
    if (explicit) return `key:${explicit}`;
    const kinds = ["exam-panel", "faq-item", "resource-notes"];
    return kinds.find((kind) => details.classList.contains(kind)) || "generic-details";
  }

  function detailsScope(details) {
    const parent = details.parentElement;
    if (!parent) return null;
    const directPeers = Array.from(parent.children).filter(isDetailsElement);
    if (directPeers.length > 1) return { root: parent, direct: true };
    const root = details.closest("[data-accordion-scope]");
    return root && root !== details ? { root, direct: false } : { root: parent, direct: true };
  }

  function accordionPeers(details) {
    // A card's Practical guide is an independent disclosure, not a catalog-level tab.
    if (details.classList.contains("resource-notes") || details.hasAttribute("data-accordion-independent")) return [];
    const scope = detailsScope(details);
    if (!scope) return [];
    const kind = detailsKind(details);
    const candidates = scope.direct
      ? Array.from(scope.root.children)
      : Array.from(scope.root.querySelectorAll("details")).filter((candidate) => candidate.closest("[data-accordion-scope]") === scope.root);
    return candidates.filter((candidate) => candidate !== details && isDetailsElement(candidate) && detailsKind(candidate) === kind);
  }

  function motionState(details) {
    let state = detailsMotion.get(details);
    if (!state) {
      state = { desired: Boolean(details.open), animation: null, frame: 0, token: 0, initialized: false, internalTransitions: [] };
      detailsMotion.set(details, state);
    }
    return state;
  }

  function writeNativeDetailsState(details, open) {
    if (details.open === open) return;
    motionState(details).internalTransitions.push(Boolean(open));
    details.open = Boolean(open);
  }

  function syncDetailsAria(details) {
    const summary = directDetailsSummary(details);
    if (summary) summary.setAttribute("aria-expanded", String(Boolean(details.open)));
  }

  function clearDetailsMotion(details) {
    details.style.removeProperty("height");
    details.style.removeProperty("overflow");
    details.style.removeProperty("will-change");
  }

  function cancelDetailsMotion(details) {
    const state = motionState(details);
    if (state.frame) {
      window.cancelAnimationFrame(state.frame);
      state.frame = 0;
    }
    if (state.animation) {
      state.animation.onfinish = null;
      state.animation.oncancel = null;
      state.animation.cancel();
      state.animation = null;
    }
  }

  function reducedDetailsMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function nativeDetailsMotion() {
    return Boolean(window.CSS && typeof window.CSS.supports === "function"
      && window.CSS.supports("selector(details::details-content)")
      && window.CSS.supports("interpolate-size: allow-keywords"));
  }

  function detailBorderHeight(details) {
    if (typeof window.getComputedStyle !== "function") return 0;
    const style = window.getComputedStyle(details);
    return (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0);
  }

  function closedDetailsHeight(details, summary) {
    return Math.max(0, summary.getBoundingClientRect().height + detailBorderHeight(details));
  }

  function expandedDetailsHeight(details, summary) {
    return Math.max(closedDetailsHeight(details, summary), Number(details.scrollHeight || 0) + detailBorderHeight(details));
  }

  function settleDetails(details, open, token) {
    const state = motionState(details);
    if (token !== state.token || state.desired !== open) return;
    state.animation = null;
    state.frame = 0;
    writeNativeDetailsState(details, open);
    clearDetailsMotion(details);
    syncDetailsAria(details);
  }

  function animateDetailsState(details, open, options = {}) {
    const summary = directDetailsSummary(details);
    if (!summary) return;
    const state = motionState(details);
    const wasDesired = state.desired;
    const wasAnimating = Boolean(state.animation || state.frame);
    const currentHeight = details.getBoundingClientRect().height;
    state.desired = Boolean(open);
    const token = ++state.token;
    cancelDetailsMotion(details);

    // Browsers with ::details-content use the CSS transition; older browsers get WAAPI.
    if (options.instant || reducedDetailsMotion() || nativeDetailsMotion() || typeof details.animate !== "function") {
      writeNativeDetailsState(details, open);
      clearDetailsMotion(details);
      syncDetailsAria(details);
      return;
    }

    let fromHeight = currentHeight;
    if (open) {
      if (!details.open || (options.fromNativeMutation && !wasAnimating && !wasDesired)) fromHeight = closedDetailsHeight(details, summary);
      writeNativeDetailsState(details, true);
    } else if (!details.open) {
      // An external `.open = false` has already hidden the content. Restore it before paint so it can close smoothly.
      writeNativeDetailsState(details, true);
      fromHeight = expandedDetailsHeight(details, summary);
    }
    if (!fromHeight) fromHeight = open ? closedDetailsHeight(details, summary) : expandedDetailsHeight(details, summary);

    details.style.height = `${fromHeight}px`;
    details.style.overflow = "hidden";
    details.style.willChange = "height";
    syncDetailsAria(details);

    const startAnimation = () => {
      if (state.token !== token || state.desired !== open) return;
      state.frame = 0;
      const liveFrom = details.getBoundingClientRect().height || fromHeight;
      const target = open ? expandedDetailsHeight(details, summary) : closedDetailsHeight(details, summary);
      if (Math.abs(target - liveFrom) < 1) {
        settleDetails(details, open, token);
        return;
      }
      const duration = Math.max(180, Math.min(420, 170 + Math.abs(target - liveFrom) * 0.16));
      const animation = details.animate(
        [{ height: `${liveFrom}px` }, { height: `${target}px` }],
        { duration, easing: "cubic-bezier(.22, 1, .36, 1)" }
      );
      state.animation = animation;
      animation.onfinish = () => settleDetails(details, open, token);
      animation.oncancel = () => {};
    };

    // Opening a catalog section can render its contents in response to `toggle`.
    // Measuring on the next frame includes that dynamic content in the target height.
    state.frame = window.requestAnimationFrame(startAnimation);
  }

  function pinActivatedSummary(summary, peers, activeDetails) {
    if (!summary || reducedDetailsMotion() || typeof window.scrollBy !== "function") return;
    const siblings = activeDetails.parentElement ? Array.from(activeDetails.parentElement.children) : [];
    const activeIndex = siblings.indexOf(activeDetails);
    const closingAbove = peers.some((peer) => siblings.indexOf(peer) > -1 && siblings.indexOf(peer) < activeIndex && motionState(peer).desired);
    if (!closingAbove) return;
    if (pinnedSummaryTimer) clearTimeout(pinnedSummaryTimer);
    const originalTop = summary.getBoundingClientRect().top;
    const originalScrollY = window.scrollY;
    // Let native scroll anchoring handle the transition. Correct once after it
    // settles instead of forcing layout on every animation frame.
    pinnedSummaryTimer = setTimeout(() => {
      pinnedSummaryTimer = 0;
      if (!summary.isConnected || Math.abs(window.scrollY - originalScrollY) > 2) return;
      const delta = summary.getBoundingClientRect().top - originalTop;
      if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, left: 0, behavior: "smooth" });
    }, nativeDetailsMotion() ? 320 : 460);
  }

  function setDetailsOpen(details, open, options = {}) {
    if (!isDetailsElement(details)) return;
    const state = motionState(details);
    if (state.desired === Boolean(open) && !options.force && details.open === Boolean(open)) {
      syncDetailsAria(details);
      return;
    }
    if (open) {
      const peers = accordionPeers(details);
      pinActivatedSummary(directDetailsSummary(details), peers, details);
      peers.forEach((peer) => {
        if (motionState(peer).desired || peer.open) animateDetailsState(peer, false);
      });
    }
    animateDetailsState(details, Boolean(open), options);
  }

  function initializeDetails(details, preserveCurrentState = false) {
    if (!isDetailsElement(details)) return;
    const state = motionState(details);
    cancelDetailsMotion(details);
    state.desired = preserveCurrentState ? Boolean(details.open) : false;
    state.initialized = true;
    state.token += 1;
    if (!preserveCurrentState) writeNativeDetailsState(details, false);
    // Initialization happens before observation (or represents one added subtree),
    // so no queued native transition should leak into a later user activation.
    state.internalTransitions.length = 0;
    clearDetailsMotion(details);
    syncDetailsAria(details);
  }

  function detailsInNode(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return [];
    return [isDetailsElement(node) ? node : null, ...Array.from(node.querySelectorAll ? node.querySelectorAll("details") : [])].filter(Boolean);
  }

  function processOpenMutations(records, initialized) {
    const byTarget = new Map();
    records.filter((record) => record.type === "attributes" && record.attributeName === "open" && isDetailsElement(record.target)).forEach((record) => {
      if (!byTarget.has(record.target)) byTarget.set(record.target, []);
      byTarget.get(record.target).push(record);
    });
    byTarget.forEach((targetRecords, details) => {
      if (initialized.has(details)) return;
      const state = motionState(details);
      targetRecords.forEach((record, index) => {
        const next = targetRecords[index + 1];
        const newOpen = next ? next.oldValue !== null : details.hasAttribute("open");
        if (state.internalTransitions.length && state.internalTransitions[0] === newOpen) {
          state.internalTransitions.shift();
          return;
        }
        setDetailsOpen(details, newOpen, { fromNativeMutation: true, force: true });
      });
    });
  }

  function initializeAccordions(scope = document) {
    const initial = scope === document
      ? qsa("details")
      : [isDetailsElement(scope) ? scope : null, ...qsa("details", scope)].filter(Boolean);
    initial.forEach(initializeDetails);

    if (!detailsObserver && "MutationObserver" in window) {
      detailsObserver = new MutationObserver((records) => {
        const initialized = new Set();
        records.filter((record) => record.type === "childList").forEach((record) => {
          record.addedNodes.forEach((node) => detailsInNode(node).forEach((details) => {
            if (motionState(details).initialized) return;
            // Preserve a same-task deep-link opening while still requiring every
            // authored/generated disclosure to be closed in its markup.
            initializeDetails(details, true);
            initialized.add(details);
          }));
        });
        processOpenMutations(records, initialized);
      });
      detailsObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["open"] });
    }
  }

  function handleSummaryActivation(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    const summary = event.target.closest && event.target.closest("summary");
    if (!summary) return;
    const details = summary.parentElement;
    if (!isDetailsElement(details) || directDetailsSummary(details) !== summary) return;
    const interactive = event.target.closest("a, button, input, select, textarea, [contenteditable='true']");
    if (interactive && interactive !== summary) return;
    event.preventDefault();
    const state = motionState(details);
    setDetailsOpen(details, !state.desired);
  }

  PF.setDetailsOpen = setDetailsOpen;
  PF.initializeAccordions = initializeAccordions;

  function bindUi() {
    document.addEventListener("click", handleSummaryActivation);
    qsa("[data-theme-toggle]").forEach((button) => button.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark")));

    // The three-line button opens the sidebar. It is a <dialog>, so Escape, the backdrop
    // click, the focus trap and returning focus to the button are the platform's job
    // rather than three more listeners here.
    qsa("[data-open-menu]").forEach((button) => button.addEventListener("click", () => showDialog(qs("#site-sidebar"))));
    qsa("#site-sidebar a").forEach((link) => link.addEventListener("click", () => closeDialog(qs("#site-sidebar"))));

    qsa("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => closeDialog(button.closest("dialog"))));
    qsa("dialog").forEach((dialog) => dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    }));
    qsa("[data-open-search]").forEach((button) => button.addEventListener("click", () => openSearch()));
    if (page !== "ai") {
      qsa("[data-open-ai]").forEach((element) => {
        element.addEventListener("click", openAIStudio);
        element.addEventListener("pointerenter", warmAIStudio, { once: true });
        element.addEventListener("focus", warmAIStudio, { once: true });
      });
    }
    const openFrom = (target) => (event) => {
      const from = event.currentTarget.closest("dialog");
      if (from && from.open) from.close();
      showDialog(qs(target));
    };
    qsa("[data-open-support]").forEach((button) => button.addEventListener("click", openFrom("#support-dialog")));
    qsa("[data-open-donate]").forEach((button) => button.addEventListener("click", openFrom("#donate-dialog")));
    qsa("[data-open-feedback]").forEach((button) => button.addEventListener("click", openFrom("#feedback-dialog")));
    qsa("[data-copy]").forEach((button) => button.addEventListener("click", () => PF.copy(button.dataset.copy)));

    const globalForm = qs("#global-search-form");
    globalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = qs("#global-search-input").value.trim();
      performGlobalSearch(query);
      if (query) history.replaceState(null, "", `${location.pathname}?q=${encodeURIComponent(query)}`);
    });

    let searchTimer;
    qs("#global-search-input").addEventListener("input", (event) => {
      clearTimeout(searchTimer);
      const query = event.target.value.trim();
      searchTimer = setTimeout(() => performGlobalSearch(query), 220);
    });

    document.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        event.preventDefault();
        openSearch();
      }
    });

    const params = new URLSearchParams(location.search);
    if (params.get("q")) openSearch(params.get("q"));
    if (params.get("studio") === "ai" && page !== "ai") openAIStudio();
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
    window.addEventListener("load", () => {
      const register = () => navigator.serviceWorker.register(base + "sw.js").catch(() => {});
      if ("requestIdleCallback" in window) window.requestIdleCallback(register, { timeout: 4000 });
      else window.setTimeout(register, 1500);
    }, { once: true });
  }

  function init() {
    buildHeader();
    watchHeaderScroll();
    buildFooter();
    dialogMarkup();
    initializeAccordions();
    bindUi();
    initShareButtons();
    setTheme(root.dataset.theme || initialTheme());
    registerServiceWorker();
    document.documentElement.classList.add("js-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
