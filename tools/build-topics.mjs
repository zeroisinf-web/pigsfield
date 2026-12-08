#!/usr/bin/env node
// Topic page generator
//
// Each destination was one URL carrying its whole catalogue: /learn/ held 171 resources
// across seven stages, /rights/ held 47 across ten tiers. That is one landing page
// competing for everything at once, which is the wrong shape for search. Nobody searches
// "nursery to PhD" or "citizen arsenal"; they search "NCERT class 10 science" and "how to
// file an RTI".
//
// This generates a real page per topic, each with its own URL, title, description,
// structured data and — crucially — its resources present in the served HTML rather than
// assembled by JavaScript afterwards. Splitting across pages is also the only thing that
// fits: prerendering a whole catalogue onto its hub needs far more Brotli headroom than
// the budgets in tests/performance.test.mjs allow.
//
// Source of truth stays js/data/*.js. Pages are generated and committed, because
// Cloudflare deploys the repository as-is with no build step. To stop them drifting, each
// page carries a digest of the slice it was built from, and tools/validate-site.mjs fails
// the build when it no longer matches.
//
//   node tools/build-topics.mjs           write the pages
//   node tools/build-topics.mjs --check   exit 1 if any page is stale (used by the validator)

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { applyChrome } from "./build-chrome.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://pigsfield.com";
const DATA_MODULES = ["school", "teach", "tools", "exams", "pigbang", "govt"];

// A topic needs at least this many resources to deserve its own URL. A page with one or
// two links is thin content: bad for a reader and worse for search.
const MIN_RESOURCES = 3;

// Hand-written framing. The resources come from the data; the words that have to read well
// to a person, and in a search result, are written rather than derived from group titles
// like "TIER 4 — मानवाधिकार".
export const DESTINATIONS = [
  {
    dest: "learn",
    module: "school",
    parentName: "Nursery to PhD",
    splitBy: "section",
    topics: [
      { key: "n5", slug: "nursery-to-class-5", name: "Nursery to Class 5", hi: "नर्सरी से कक्षा 5 मुफ़्त पढ़ाई किताबें", h1: "Free learning resources for Nursery to Class 5", tagline: "Early learning that stays playful.", title: "Free Nursery to Class 5 Learning Resources | Pigsfield", description: "Free-first books, videos, phonics, maths practice and activity ideas for children aged 4 to 10, organized for parents and primary teachers in India.", intro: "Curated books, phonics and maths activities for ages 4 to 10 on original public portals." },
      { key: "c68", slug: "class-6-to-8", name: "Class 6 to 8", hi: "कक्षा 6 से 8 एनसीईआरटी किताबें विज्ञान गणित", h1: "Free NCERT books and lessons for Class 6 to 8", tagline: "Middle school, where curiosity needs structure.", title: "Free Class 6 to 8 Study Resources & NCERT | Pigsfield", description: "Free-first NCERT material, science and maths lessons, language practice and reference tools for middle-school students aged 11 to 14 in India.", intro: "NCERT textbooks, science, maths and language practice for ages 11 to 14." },
      { key: "c912", slug: "class-9-to-12", name: "Class 9 to 12", hi: "कक्षा 9 से 12 एनसीईआरटी बोर्ड परीक्षा तैयारी", h1: "Free NCERT books, lessons and revision for Class 9 to 12", tagline: "Board years, without the coaching bill.", title: "Free Class 9 to 12 Study Material & NCERT | Pigsfield", description: "Free-first NCERT solutions, physics, chemistry, biology and maths lessons, past papers and revision tools for secondary and senior-secondary students in India.", intro: "NCERT solutions, board revision and STEM lessons for ages 14 to 18." },
      { key: "ug", slug: "undergraduate", name: "Undergraduate", hi: "स्नातक यूजी कोर्स कॉलेज व्याख्यान", h1: "Free undergraduate courses and degree-level study resources", tagline: "Degree-level learning you can reach for free.", title: "Free Undergraduate Courses & Study Resources | Pigsfield", description: "Free-first university lectures, open courseware, degree-level textbooks and subject resources for undergraduate students across India.", intro: "Open university lectures, textbooks and degree-level references." },
      { key: "pg", slug: "postgraduate", name: "Postgraduate", hi: "स्नातकोत्तर पीजी कोर्स उच्च शिक्षा", h1: "Free postgraduate and master's-level study resources", tagline: "Master's-level depth, openly available.", title: "Free Postgraduate & Master's Study Resources | Pigsfield", description: "Free-first advanced courses, specialist lectures and master's-level academic resources for postgraduate students in India.", intro: "Advanced coursework, open lectures and academic references for master's study." },
      { key: "phd", slug: "phd-and-research", name: "PhD & Research", hi: "पीएचडी शोध पत्र ओपन एक्सेस जर्नल", h1: "Free PhD and research tools, papers and writing support", tagline: "Research support that does not sit behind a paywall.", title: "Free PhD & Research Tools, Papers and Support | Pigsfield", description: "Free-first preprint archives, open-access journals, reference managers, academic writing help and research tools for doctoral scholars in India.", intro: "Open preprints, journals, reference managers and writing tools for researchers." },
      { key: "tt", slug: "teacher-training", name: "Teacher Training", hi: "शिक्षक प्रशिक्षण बीएड टीचिंग कोर्स", h1: "Free teacher training courses and classroom resources", tagline: "Strong teaching helps every stage flourish.", title: "Free Teacher Training Resources & Courses | Pigsfield", description: "Free-first teacher training courses, classroom practice guides, pedagogy resources and professional development material for teachers across India.", intro: "Pedagogy, classroom practice and professional development resources for teachers." }
    ]
  },
  {
    dest: "tools",
    module: "tools",
    parentName: "Digital Tools",
    splitBy: "group",
    topics: [
      { key: 0, slug: "privacy-and-browsers", name: "Privacy & Browsers", hi: "प्राइवेसी ब्राउज़र इंटरनेट सुरक्षा", h1: "Privacy browsers, tracker blockers and breach checkers", tagline: "Browse without being the product.", title: "Privacy Tools, Tor & Brave Browser Guide | Pigsfield", description: "Free-first privacy browsers, tracker blockers, breach checkers and web utilities for safer everyday browsing on Indian phones and laptops.", intro: "Privacy-first browsers, tracker blockers and breach-check utilities." },
      { key: 1, slug: "files-and-remote-access", name: "Files & Remote Access", hi: "डिजिलॉकर पीडीएफ टूल्स क्लाउड ड्राइव", h1: "DigiLocker, PDF tools, cloud drives and remote desktop", tagline: "Your documents, reachable from anywhere.", title: "DigiLocker, PDF Tools & Remote Desktop | Pigsfield", description: "Free-first tools for Indian document storage, PDF editing, cloud drives, file management and controlling a computer remotely from a phone.", intro: "Document storage, PDF utilities, cloud drives and remote desktop tools." },
      { key: 2, slug: "creative-tools", name: "Photo, Video & Design", hi: "मुफ़्त फोटो वीडियो एडिटिंग डिज़ाइन टूल्स", h1: "Free photo, video and design tools", tagline: "Make things without buying a licence.", title: "Photo, Video & Design Tools | Pigsfield", description: "Free-first video compression, photo editing, background removal and design tools, including VideoCompress AI, Remove.bg, Pixelcut and Freepik.", intro: "Photo editors, video compressors, background removers and design tools." },
      { key: 3, slug: "research-tools", name: "Research Tools", hi: "रिसर्च टूल्स मुफ़्त किताबें डेटा", h1: "Free research tools, libraries and data sources", tagline: "Find the source, not the summary.", title: "Free Research Tools, Books & Analytics | Pigsfield", description: "Free-first research libraries, science explainers, community channels and analytics tools for students and independent researchers in India.", intro: "Open libraries, academic explainers and analytics sources (verify local terms at the source)." }
    ],
    extraCards: [
      {
        name: "fmhy.net",
        count: "Free-First Directory",
        note: "The largest curated collection of free software, media, tools and resources on the internet.",
        href: "https://fmhy.net",
        highlight: true,
        external: true
      }
    ]
  },
  {
    dest: "rights",
    module: "govt",
    parentName: "Make Govt Accountable",
    splitBy: "group",
    topics: [
      { key: 0, slug: "information-and-records", name: "Information & Records", hi: "आरटीआई आवेदन कैसे लगाएं सीएजी रिपोर्ट हलफनामा", h1: "How to file an RTI, and find CAG reports and candidate affidavits", tagline: "Ask the state what it already knows.", title: "RTI, CAG Reports & Election Affidavits | Pigsfield", description: "How to obtain government information in India using the RTI Act 2005, CAG audit reports and candidate election affidavits, with links to official portals.", intro: "Official portals for RTI filings, CAG audit reports and election affidavits." },
      { key: 1, slug: "anti-corruption", name: "Anti-Corruption", hi: "भ्रष्टाचार की शिकायत लोकपाल लोकायुक्त सीवीसी सीबीआई एसीबी", h1: "Report corruption to Lokpal, Lokayukta, CVC, CBI or the ACB", tagline: "Where to report someone taking a bribe.", title: "Report Corruption: Lokpal, CVC, CBI, ACB | Pigsfield", description: "Official channels for reporting corruption in India — Lokpal, Lokayukta, CVC, CBI, ED, the Anti-Corruption Bureau and Income Tax evasion reporting.", intro: "Direct reporting routes across Lokpal, Lokayukta, CVC, CBI, ED and ACB." },
      { key: 2, slug: "courts-and-legal-remedies", name: "Courts & Legal Remedies", hi: "जनहित याचिका रिट उपभोक्ता अदालत कानूनी सहायता", h1: "PIL, writ petitions and consumer courts: judicial remedies in India", tagline: "When a complaint is not enough.", title: "PIL, Writ Petition & Consumer Court Guide | Pigsfield", description: "Judicial routes for Indian citizens: public interest litigation, the five constitutional writs under Articles 32 and 226, consumer courts, CAT and civil suits.", intro: "Overview of PIL, constitutional writs, consumer courts and CAT (general guidance—confirm deadlines with a lawyer)." },
      { key: 3, slug: "commissions-and-regulators", name: "Commissions & Regulators", hi: "मानवाधिकार आयोग एनएचआरसी रेरा बैंकिंग लोकपाल शिकायत", h1: "Complain to NHRC, NCW, RERA, the banking ombudsman and other regulators", tagline: "The body that regulates your problem.", title: "NHRC, NCW, RERA & Ombudsman Complaints | Pigsfield", description: "Indian rights commissions and sector regulators — human rights, women, children, elections, banking ombudsman, telecom and real estate — and how to reach each.", intro: "Statutory commissions and sector regulators across rights, banking, telecom and real estate." },
      { key: 4, slug: "grievance-portals", name: "Grievance Portals", hi: "सीपीग्राम्स सरकारी शिकायत पीएमओ पोर्टल सीएम हेल्पलाइन 181", h1: "CPGRAMS, PMO portal and CM Helpline 181: file and escalate a complaint", tagline: "The official complaint box, and how to escalate it.", title: "CPGRAMS, PMO & CM Helpline Grievances | Pigsfield", description: "Government grievance portals for India and Rajasthan — CPGRAMS, the PMO portal, CM Helpline 181, Jan Soochna and the Right to Public Service Act.", intro: "Central and state public grievance portals with defined escalation steps." },
      { key: 5, slug: "social-audit", name: "Social Audit", hi: "सोशल ऑडिट ग्राम सभा जन सुनवाई मनरेगा", h1: "Social audit, Gram Sabha and Jan Sunwai: community accountability", tagline: "Accountability that happens in the village, not the capital.", title: "Social Audit, Gram Sabha & Jan Sunwai | Pigsfield", description: "Community accountability tools in India — MGNREGA social audits, Gram Sabha powers, Jan Sunwai public hearings and whistleblower protection.", intro: "Community oversight tools including MGNREGA social audits, Gram Sabha powers and Jan Sunwai." },
      { key: 6, slug: "parliament-and-representatives", name: "Parliament & Representatives", hi: "सांसद विधायक को पत्र नोटा संसदीय समिति", h1: "How to write to your MP or MLA, and what NOTA means", tagline: "Your representative works for you.", title: "Contact Your MP or MLA + NOTA Guide | Pigsfield", description: "How to make written representations to an MP or MLA in India, reach parliamentary and assembly committees, and understand the NOTA option.", intro: "Official routes to contact your MP or MLA, petition committees and use NOTA." },
      { key: 7, slug: "media-and-fraud-reporting", name: "Media & Fraud Reporting", hi: "प्रेस काउंसिल एनबीडीएसए आधार डीबीटी धोखाधड़ी शिकायत", h1: "Complain to the Press Council or NBDSA, and report Aadhaar or DBT fraud", tagline: "When the story or the money is wrong.", title: "Press Council, NBDSA & Fraud Reporting | Pigsfield", description: "Complain about Indian print and television coverage through the Press Council and NBDSA, run digital accountability campaigns, and report Aadhaar or DBT fraud.", intro: "Media complaint regulators and official channels for reporting Aadhaar and DBT benefit fraud." },
      { key: 8, slug: "criminal-and-financial-law", name: "Criminal & Financial Law", hi: "एफआईआर कैसे दर्ज करें पीएमएलए बेनामी कानून", h1: "Filing an FIR against official wrongdoing, and the PMLA and Benami Acts", tagline: "The heavier instruments.", title: "FIR, PMLA & Benami Act Explained | Pigsfield", description: "Filing an FIR against official wrongdoing in India, plus plain-language explanations of the Prevention of Money Laundering Act and the Benami Transactions Act.", intro: "Filing an FIR plus overview of PMLA and the Benami Act (general educational guidance, not legal advice)." },
      { key: 9, slug: "digital-governance", name: "Digital Governance", hi: "साइबर क्राइम शिकायत ई कोर्ट केस स्टेटस सरकारी ओपन डेटा", h1: "Cyber crime portal, e-Courts case status and open government data", tagline: "Government services that never need a queue.", title: "Cyber Crime, e-Courts & Open Data India | Pigsfield", description: "India's digital governance services — the national cyber crime portal, e-Court case status, Open Government Data, PM Awas grievances and MyGov participation.", intro: "Online portals for reporting cybercrime, checking e-Court case status and accessing open government data." },
      { key: 10, slug: "your-state", name: "Your State", hi: "राज्य आरटीआई पोर्टल सीएम हेल्पलाइन लोकायुक्त", lastmod: "2026-10-10", h1: "State RTI portals, CM helplines and Lokayukta websites", tagline: "Your state's complaint and RTI portals.", title: "State RTI, CM Helpline & Lokayukta Portals | Pigsfield", description: "Official CM helpline, RTI and Lokayukta portals for ten large Indian states, gathered in one place.", intro: "Official CM helplines, state RTI and Lokayukta portals across ten major Indian states." }
    ]
  },
  {
    dest: "skills",
    module: "teach",
    parentName: "Vocational & Business",
    splitBy: "group",
    topics: [
      { key: 0, slug: "government-skill-portals", name: "Government Skill Portals", hi: "स्किल इंडिया एनपीटीईएल स्वयं मुफ़्त सर्टिफिकेट कोर्स", h1: "Free government skill courses with certificates: NPTEL, SWAYAM, Skill India", tagline: "State-backed training that costs nothing.", title: "Free Govt Skill Courses: NPTEL, SWAYAM | Pigsfield", description: "Free Indian government skill platforms — Skill India, BharatSkills, NPTEL, SWAYAM Plus, Spoken Tutorial, Virtual Labs and AICTE internships.", intro: "Government and IIT skill platforms across ITI trades, engineering, IT and virtual labs." },
      { key: 1, slug: "corporate-training", name: "Corporate Training", hi: "फ्री कॉर्पोरेट ट्रेनिंग आईबीएम माइक्रोसॉफ्ट गूगल सर्टिफिकेट", h1: "Free corporate training and certificates from IBM, Microsoft and Google", tagline: "Industry certificates without the invoice.", title: "Free IBM, Microsoft & Google Certificates | Pigsfield", description: "Free corporate training from Infosys Springboard, IBM SkillsBuild, Microsoft Learn, Google Digital Garage, AWS, TCS iON and Cisco, usable from India.", intro: "Industry-led cloud, AI and workplace learning portals—confirm certificate terms at the source." },
      { key: 2, slug: "coding-platforms", name: "Coding Platforms", hi: "मुफ़्त कोडिंग सीखें वेब डेवलपमेंट डेटा साइंस हिंदी", h1: "Free coding courses: CS50, freeCodeCamp, The Odin Project and more", tagline: "Learn to build, project by project.", title: "Free Coding Courses: CS50, freeCodeCamp | Pigsfield", description: "Free project-based programming courses including Harvard CS50, freeCodeCamp, The Odin Project, Kaggle data science and MIT Scratch for beginners.", intro: "Project-based coding courses from beginner logic to full-stack development and data science." },
      { key: 3, slug: "jobs-and-business", name: "Jobs, Business & Trades", hi: "सरकारी रोजगार मुद्रा लोन पीएम विश्वकर्मा आईटीआई व्यापार पोर्टल", lastmod: "2026-10-10", h1: "Government job, apprenticeship, business and trade portals", tagline: "Find work, start a business, learn a trade.", title: "Free Govt Job, Business & Trade Portals | Pigsfield", description: "Official portals for jobs, apprenticeships, MSME registration, Mudra loans, PMEGP, PM Vishwakarma and ITI trades.", intro: "Official portals for jobs, apprenticeships, MSME registration, Mudra/PMEGP loans and ITI trades." }
    ]
  }
];

/** Hindi framing for /hi/rights/. The resource notes are already written in Hindi; these are
 *  the words a Hindi reader and a Hindi search result need around them. Written, not
 *  machine-translated. Each page carries one Roman-script phrase the way people type it. */
export const HINDI = {
  rights: {
    parentName: "सरकार को जवाबदेह बनाएँ",
    hub: {
      title: "सरकार को जवाबदेह बनाएँ: RTI, शिकायत और क़ानूनी सहायता | Pigsfield",
      description: "RTI, सरकारी शिकायत, भ्रष्टाचार की रिपोर्ट, आयोग और अदालत के रास्ते, हिन्दी में व्यावहारिक गाइड और आधिकारिक पोर्टल के सीधे लिंक के साथ।",
      h1: "सरकार को जवाबदेह बनाएँ: RTI, शिकायत और क़ानूनी रास्ते",
      intro: "हर रास्ते का अपना पेज है, जिसमें हिन्दी में व्यावहारिक गाइड और आधिकारिक पोर्टल के सीधे लिंक हैं। यह सामान्य शैक्षिक जानकारी है, क़ानूनी सलाह नहीं।"
    },
    topics: {
      "information-and-records": { name: "सूचना और रिकॉर्ड", title: "RTI कैसे लगाएँ, CAG रिपोर्ट और चुनावी हलफ़नामे | Pigsfield", description: "RTI अधिनियम 2005 के तहत सरकारी सूचना कैसे माँगें (RTI kaise lagayein), CAG ऑडिट रिपोर्ट और उम्मीदवारों के चुनावी हलफ़नामे कहाँ देखें।", h1: "RTI कैसे लगाएँ, और CAG रिपोर्ट व उम्मीदवारों के हलफ़नामे कैसे देखें", intro: "सरकार से दस्तावेज़, ऑडिट और घोषणाएँ निकलवाने के औज़ार। किसी भी शिकायत से पहले यहीं से शुरू करें, क्योंकि रिकॉर्ड साथ हो तो ज़्यादातर शिकायतें मज़बूत होती हैं।" },
      "anti-corruption": { name: "भ्रष्टाचार की शिकायत", title: "भ्रष्टाचार की शिकायत: लोकपाल, लोकायुक्त, CVC, CBI | Pigsfield", description: "भ्रष्टाचार की शिकायत कहाँ करें (bhrashtachar ki shikayat): लोकपाल, लोकायुक्त, CVC, CBI, ED, भ्रष्टाचार निरोधक ब्यूरो और आयकर चोरी की रिपोर्ट।", h1: "रिश्वत या भ्रष्टाचार की शिकायत कहाँ करें: लोकपाल, लोकायुक्त, CVC, CBI और ACB", intro: "हर संस्था एक अलग स्तर और तरह की गड़बड़ी देखती है। ग़लत जगह भेजी गई शिकायत में महीनों बर्बाद होते हैं, इसलिए पहले पढ़ें कि कौन-सी संस्था क्या संभालती है।" },
      "courts-and-legal-remedies": { name: "अदालत और क़ानूनी उपाय", title: "PIL, रिट याचिका और उपभोक्ता अदालत: क़ानूनी उपाय | Pigsfield", description: "नागरिकों के लिए न्यायिक रास्ते: जनहित याचिका (PIL), अनुच्छेद 32 और 226 के तहत पाँच रिट, उपभोक्ता अदालत, CAT और दीवानी मुक़दमे।", h1: "PIL, रिट याचिका और उपभोक्ता अदालत: जब शिकायत काफ़ी न हो", intro: "न्याय तक पहुँचने का रास्ता। यह केवल सामान्य शैक्षिक जानकारी है, क़ानूनी सलाह नहीं; जिस मामले में समय-सीमा हो, उसमें किसी योग्य वकील से मौजूदा स्थिति ज़रूर पूछें।" },
      "commissions-and-regulators": { name: "आयोग और नियामक", title: "NHRC, NCW, RERA और बैंकिंग लोकपाल में शिकायत | Pigsfield", description: "मानवाधिकार, महिला, बाल अधिकार, चुनाव, बैंकिंग लोकपाल, दूरसंचार और रियल एस्टेट के आयोग और नियामक, और हर एक तक कैसे पहुँचें।", h1: "NHRC, NCW, RERA, बैंकिंग लोकपाल और दूसरे नियामकों में शिकायत कैसे करें", intro: "अधिकार आयोग और क्षेत्रीय नियामक, जिनका अपना तय अधिकार-क्षेत्र है। अपनी समस्या को सही संस्था से मिलाना ही आधा काम है।" },
      "grievance-portals": { name: "शिकायत पोर्टल", title: "CPGRAMS, PMO पोर्टल और CM हेल्पलाइन 181 पर शिकायत | Pigsfield", description: "केंद्र और राजस्थान के शिकायत पोर्टल (online shikayat kaise kare): CPGRAMS, PMO पोर्टल, CM हेल्पलाइन 181, जन सूचना पोर्टल और लोक सेवा गारंटी क़ानून।", h1: "CPGRAMS, PMO पोर्टल और CM हेल्पलाइन 181: शिकायत दर्ज करें और ऊपर तक ले जाएँ", intro: "सरकारी शिकायत व्यवस्थाएँ, जिनमें शिकायत को ऊपर के स्तर तक ले जाने की तय सीढ़ी है। एक स्तर पर अटकी शिकायत को आम तौर पर अगले स्तर तक ले जाया जा सकता है।" },
      "social-audit": { name: "सामाजिक अंकेक्षण", title: "सोशल ऑडिट, ग्राम सभा और जन सुनवाई | Pigsfield", description: "सामुदायिक जवाबदेही के औज़ार: मनरेगा सोशल ऑडिट, ग्राम सभा की शक्तियाँ, जन सुनवाई और व्हिसलब्लोअर संरक्षण, आधिकारिक लिंक के साथ।", h1: "सोशल ऑडिट, ग्राम सभा और जन सुनवाई: गाँव से जवाबदेही", intro: "सामूहिक निगरानी, जहाँ एक समूह वह कर सकता है जो अकेली शिकायत नहीं कर पाती। ग्राम सभा के पास ऐसी शक्तियाँ हैं जिनका ज़्यादातर लोग कभी उपयोग नहीं करते।" },
      "parliament-and-representatives": { name: "संसद और जनप्रतिनिधि", title: "अपने सांसद या विधायक को पत्र कैसे लिखें, और NOTA | Pigsfield", description: "सांसद (MP) या विधायक (MLA) को लिखित प्रतिवेदन कैसे दें, संसदीय और विधानसभा समितियों तक कैसे पहुँचें, और NOTA विकल्प क्या है।", h1: "अपने सांसद या विधायक को कैसे लिखें, और NOTA का मतलब क्या है", intro: "चुने हुए प्रतिनिधि का रास्ता। रिकॉर्ड पर दर्ज लिखित प्रतिवेदन शिकायत से धीमा होता है, पर उसका वज़न पोर्टल टिकट से ज़्यादा होता है।" },
      "media-and-fraud-reporting": { name: "मीडिया और धोखाधड़ी की रिपोर्ट", title: "प्रेस काउंसिल, NBDSA और आधार-DBT धोखाधड़ी की शिकायत | Pigsfield", description: "प्रिंट और टीवी कवरेज की शिकायत प्रेस काउंसिल और NBDSA में करें, डिजिटल जवाबदेही अभियान चलाएँ, और आधार या DBT धोखाधड़ी की रिपोर्ट करें।", h1: "प्रेस काउंसिल या NBDSA में शिकायत, और आधार या DBT धोखाधड़ी की रिपोर्ट", intro: "कवरेज को जवाबदेह बनाना और सरकारी लाभ में धोखाधड़ी की रिपोर्ट करना। मीडिया शिकायतों की समय-सीमा छोटी होती है, इसलिए प्रसारण ताज़ा रहते ही कार्रवाई करें।" },
      "criminal-and-financial-law": { name: "आपराधिक और वित्तीय क़ानून", title: "FIR कैसे दर्ज करें, PMLA और बेनामी क़ानून | Pigsfield", description: "सरकारी गड़बड़ी के ख़िलाफ़ FIR कैसे दर्ज करें (FIR kaise darj karein), और धन शोधन निवारण अधिनियम (PMLA) व बेनामी लेनदेन क़ानून की सरल व्याख्या।", h1: "सरकारी गड़बड़ी के ख़िलाफ़ FIR, और PMLA व बेनामी क़ानून", intro: "आपराधिक और संपत्ति-वसूली क़ानून। यह सामान्य शैक्षिक जानकारी है, क़ानूनी सलाह नहीं; इन रास्तों के नतीजे शिकायत करने वाले पर भी पड़ते हैं।" },
      "digital-governance": { name: "डिजिटल शासन", title: "साइबर क्राइम पोर्टल, ई-कोर्ट्स और ओपन डेटा | Pigsfield", description: "डिजिटल शासन सेवाएँ: राष्ट्रीय साइबर क्राइम पोर्टल (cyber crime complaint), ई-कोर्ट केस स्टेटस, ओपन गवर्नमेंट डेटा, PM आवास शिकायत और MyGov।", h1: "साइबर क्राइम की शिकायत, ई-कोर्ट्स केस स्टेटस और सरकारी ओपन डेटा", intro: "साइबर अपराध की रिपोर्ट, अदालती मामले की स्थिति, सार्वजनिक डेटा और नीतिगत परामर्श में हिस्सेदारी की ऑनलाइन सेवाएँ।" },
      "your-state": { name: "आपका राज्य", title: "राज्य RTI पोर्टल, CM हेल्पलाइन और लोकायुक्त | Pigsfield", description: "दस बड़े राज्यों के आधिकारिक CM हेल्पलाइन, RTI और लोकायुक्त पोर्टल एक जगह। फ़ीस, फ़ॉर्म और समय-सीमा हर राज्य में अलग होती है।", h1: "राज्यों के RTI पोर्टल, CM हेल्पलाइन और लोकायुक्त वेबसाइटें", intro: "दस बड़े राज्यों के आधिकारिक CM हेल्पलाइन, RTI और लोकायुक्त पोर्टल। फ़ीस, फ़ॉर्म और समय-सीमा हर राज्य में अलग होती है, इसलिए आवेदन से पहले उसी पोर्टल के निर्देश पढ़ें।" }
    }
  }
};

/** English route -> Hindi route, for every page that has a Hindi version. */
export const HINDI_PAIRS = Object.entries(HINDI).flatMap(([dest, hindi]) => [
  [`/${dest}/`, `/hi/${dest}/`],
  ...Object.keys(hindi.topics).map((slug) => [`/${dest}/${slug}/`, `/hi/${dest}/${slug}/`])
]);
export const HINDI_ROUTES = HINDI_PAIRS.map(([, hindi]) => hindi);

/** The <link rel="alternate"> set for a page that exists in both languages. */
export function alternateLinks(englishRoute) {
  const pair = HINDI_PAIRS.find(([english]) => english === englishRoute);
  if (!pair) return "";
  return `<link rel="alternate" hreflang="en-IN" href="${ORIGIN}${pair[0]}"><link rel="alternate" hreflang="hi-IN" href="${ORIGIN}${pair[1]}"><link rel="alternate" hreflang="x-default" href="${ORIGIN}${pair[0]}">`;
}

/** Flat view of every topic with its destination, used by the validator and the sitemap. */
export const TOPICS = DESTINATIONS.flatMap((destination) =>
  destination.topics.map((topic) => ({ ...topic, dest: destination.dest, route: `/${destination.dest}/${topic.slug}/` }))
);

export const esc = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function loadCatalog(root = ROOT) {
  const context = vm.createContext({ window: {} });
  for (const name of DATA_MODULES) {
    new vm.Script(fs.readFileSync(path.join(root, "js", "data", `${name}.js`), "utf8")).runInContext(context);
  }
  return context.window.PF_DATA;
}

/** The slice of catalogue a topic renders: a whole section, or one group inside it.
 *
 *  The slice is returned with the numbers its resource IDs are built from, because those
 *  IDs have to keep matching what the JavaScript catalogue produced when every resource
 *  lived on the hub. */
export function sourceFor(data, destination, topic) {
  const module = data[destination.module];
  if (!module) throw new Error(`js/data/${destination.module}.js did not register its data`);
  const sections = module.sections || [];
  if (destination.splitBy === "section") {
    const index = sections.findIndex((candidate) => candidate.id === topic.key);
    if (index < 0) throw new Error(`${destination.module} has no section with id "${topic.key}"`);
    const section = sections[index];
    return { ...section, sectionNumber: section.resourceIdSection || index + 1, catalogKey: destination.module };
  }
  const first = sections[0] || {};
  const group = (first.groups || [])[topic.key];
  if (!group) throw new Error(`${destination.module} has no group at index ${topic.key}`);
  return {
    ...group,
    sectionNumber: first.resourceIdSection || 1,
    groupNumber: topic.key + 1,
    catalogKey: destination.module
  };
}

/** The source-button vocabulary, lifted straight out of js/site.js rather than copied.
 *  A generated topic page and a runtime page therefore cannot disagree about what a
 *  YouTube link, a store link or a PDF looks like. */
function siteBlock(root, name) {
  const site = fs.readFileSync(path.join(root, "js", "site.js"), "utf8");
  const start = site.indexOf(`/* pf:${name}:start`);
  const end = site.indexOf(`/* pf:${name}:end */`);
  if (start < 0 || end <= start) throw new Error(`js/site.js no longer marks its pf:${name} block`);
  return site.slice(start, end);
}

function siteHelpers(root = ROOT) {
  const context = vm.createContext({ PF: {}, URL });
  vm.runInContext(
    `${siteBlock(root, "source-marks")}\n${siteBlock(root, "resource-symbols")}\n` +
    ";globalThis.helpers = { classifySource, sourceBrand, sourceMark, isYouTubeSearch, isTutorialSearch, resourceSymbolFor: PF.resourceSymbolFor };",
    context
  );
  return context.helpers;
}

const { classifySource, sourceBrand, sourceMark, isYouTubeSearch, isTutorialSearch, resourceSymbolFor } = siteHelpers();

/** Mirrors PF.slug in js/site.js. tests/catalog-compatibility.test.mjs pins the result. */
export function slug(value) {
  const result = String(value || "resource")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 88);
  return result || "resource";
}

/** Everything a page renders, so the digest changes whenever visible content changes.
 *
 *  The element id is part of it deliberately: it is the anchor a shared link and an old
 *  deep link point at, and it must not move without the page being rebuilt.
 *
 *  Ids keep the scheme the JavaScript catalogue used — slug(title-section-group-item),
 *  with the preserved section number for the two catalogues that were moved between
 *  destinations — so a link shared before the split still resolves afterwards. */
export function topicPayload(source) {
  const groups = source.groups
    ? source.groups.map((group, index) => ({ group, groupNumber: index + 1 }))
    : [{ group: source, groupNumber: source.groupNumber || 1 }];
  const sectionNumber = source.resourceIdSection || source.sectionNumber || 1;
  return groups.flatMap(({ group, groupNumber }) =>
    (group.items || []).map((item, itemIndex) => {
      const id = item.resourceId || slug(`${item.title}-${sectionNumber}-${groupNumber}-${itemIndex + 1}`);
      return {
        id,
        title: item.title || "",
        desc: item.desc || "",
        warning: item.warning || "",
        extra: (item.extra || []).filter((part) => part && part.text && part.text.replace(/[|\s]/g, "")),
        urls: (item.links || []).flatMap((link) => (link.urls || []).map((url) => `${link.label || ""}|${url}`)),
        // A card that gathers several providers names each link and tags what it is for;
        // cards with one provider carry no names, so their payload (and digest) is unchanged.
        ...((item.links || []).some((link) => link.name)
          ? { names: (item.links || []).flatMap((link) => (link.urls || []).map(() => (link.name ? { name: link.name, tag: link.tag || "" } : null))) }
          : {}),
        ...(item.symbol ? { symbol: item.symbol } : {}),
        // A featured resource is pinned to the top of every page it appears on and drawn
        // highlighted. Its id is computed above, before the reordering, so it never moves.
        ...(item.featured ? { featured: true } : {})
      };
    })
  );
}

export function digestFor(source) {
  return crypto.createHash("sha256").update(JSON.stringify(topicPayload(source))).digest("hex").slice(0, 16);
}

/** Most of the civic notes are written in Hindi. Marking a block whose letters are mostly
 *  Devanagari as lang="hi" tells search engines and screen readers which language they are
 *  reading; mixed Hinglish with more Latin letters stays in the page's English. */
export function langAttr(text) {
  const value = String(text || "");
  const devanagari = (value.match(/[\u0900-\u097F]/g) || []).length;
  const latin = (value.match(/[A-Za-z]/g) || []).length;
  return devanagari > latin ? ' lang="hi"' : "";
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

/** "Google Play" reads better than "google-play" in a button's accessible name. */
const BRAND_NAMES = {
  youtube: "YouTube",
  "google-play": "Google Play",
  "apple-store": "the App Store",
  app: "its app store",
  document: "a document",
  website: "the provider's site"
};

function sourceType(url, label) {
  const type = classifySource(url);
  return type === "website" && /^(app|apps|android|ios)\b/i.test(label.trim()) ? "app" : type;
}

const GENERIC_LABELS = new Set(["Web", "Website", "Official Website", "Official Step-by-Step Guide", "Resource Name", "YouTube", "YouTube Tutorial", "Tutorial", "App", "Apps", "सुझाव"]);

/** Rectangular provider controls retain a visible label beside their mark. A named link
 *  shows its provider's name, with a small tag saying what that provider is for. */
function renderSource(pair, title, named) {
  const split = pair.indexOf("|");
  const label = pair.slice(0, split);
  const url = pair.slice(split + 1);
  const host = hostOf(url);
  const type = sourceType(url, label);
  const brand = sourceBrand(url, type);
  const mark = sourceMark(url, type);
  const attributes = `href="${esc(url)}" target="_blank" rel="noopener noreferrer"`;
  if (isTutorialSearch(url, label)) {
    return `<a class="link-button source-tutorial source-brand-youtube" ${attributes} aria-label="${esc(`Search YouTube for ${title} tutorials`)}" title="${esc(host)}">${sourceMark(url, "video")}<span class="source-label">Tutorial</span></a>`;
  }
  const tag = named && named.tag ? `<small class="source-tag">${esc(named.tag)}</small>` : "";
  if (named && (type === "video" || type === "app")) {
    const where = brand === "app" ? "the provider’s app page" : BRAND_NAMES[brand] || host;
    return `<a class="link-button source-${type} source-brand-${brand}" ${attributes} aria-label="${esc(`${type === "video" ? "Watch" : "Get"} ${named.name} on ${where}`)}" title="${esc(host)}">${mark}<span class="source-label">${esc(named.name)}${tag}</span></a>`;
  }
  if (named) {
    return `<a class="link-button source-${type} source-brand-${brand}" ${attributes} title="${esc(host)}">${mark}<span class="source-label">${esc(named.name)}${tag}</span></a>`;
  }
  if (type === "video" || type === "app") {
    const where = brand === "app" ? "the provider’s app page" : BRAND_NAMES[brand] || host;
    const action = type === "video" ? "Watch" : "Get";
    return `<a class="link-button source-${type} source-brand-${brand}" ${attributes} aria-label="${esc(`${action} ${title} on ${where}`)}" title="${esc(host)}">${mark}<span class="source-label">${esc(brand === "app" ? "Get app" : where)}</span></a>`;
  }
  // A youtube.com/results link is a search page, not a video, and its host would say the
  // opposite of what it does. A specific label ("RTI Online", "Lokayukta") says more than
  // the host; the catalogue's generic ones ("Web", "Official Website") do not.
  const text = isYouTubeSearch(url) ? "Search YouTube" : GENERIC_LABELS.has(label.trim()) || !label.trim() ? host : label.trim();
  return `<a class="link-button source-${type} source-brand-${brand}" ${attributes} title="${esc(label || host)}">${mark}<span class="source-label">${esc(text)}</span></a>`;
}

/** Web, then YouTube, then apps. A lane with nothing in it is left out rather than drawn
 *  as "Not listed": on a phone each lane is its own row, so empty ones only add scrolling. */
export function renderSources(item) {
  const lanes = { web: [], video: [], app: [] };
  item.urls.forEach((pair, index) => {
    const url = pair.slice(pair.indexOf("|") + 1);
    const type = sourceType(url, pair.slice(0, pair.indexOf("|")));
    const lane = isYouTubeSearch(url) ? "video" : type === "video" || type === "app" ? type : "web";
    lanes[lane].push(renderSource(pair, item.title, item.names && item.names[index]));
  });
  const filled = ["web", "video", "app"].filter((lane) => lanes[lane].length);
  if (!filled.length) return "";
  return `<div class="topic-sources lanes-${filled.length}">${filled
    .map((lane) => `<div class="topic-lane topic-lane-${lane}"><span class="source-lane-label">${({ web: "Web", video: "YouTube", app: "Apps" })[lane]}</span>${lanes[lane].join("")}</div>`)
    .join("")}</div>`;
}

/** The step-by-step notes some resources carry: who to complain to, which form, which
 *  deadline. 47 entries have them, and they are the most practical writing on the site, so
 *  they follow the resource onto its own page rather than staying behind on the hub. */
function renderExtra(extra, hindi = false) {
  if (!extra.length) return "";
  return `<details class="resource-links resource-notes"><summary>${hindi ? "व्यावहारिक गाइड" : "Practical guide"}</summary><div class="link-list extra-list">${extra
    .map((part) => `<div><strong${langAttr(part.label)}>${esc(part.label || "More information")}</strong><p${langAttr(part.text)}>${esc(part.text)}</p></div>`)
    .join("")}</div></details>`;
}

/** The symbol a resource is drawn with: its organization's mark where one is known. It is
 *  resolved from the same table js/watch.js uses, so NCERT is the same 📚 everywhere. */
export function resourceSymbol(item) {
  if (item.symbol) return item.symbol;
  const urls = item.urls.map((pair) => pair.slice(pair.indexOf("|") + 1));
  const types = urls.map(classifySource);
  const type = types.includes("video") ? "video" : types.includes("app") ? "app" : types[0] || "website";
  return resourceSymbolFor({ title: item.title, urls, type });
}

/** A resource with a helpline and steps can be passed on as a know-your-rights image card,
 *  drawn in the browser by js/rights-card.js from the practical guide below it. */
function hasRightsCard(item) {
  const labels = item.extra.map((part) => part.label || "");
  return labels.some((label) => /Helpline/i.test(label)) && labels.some((label) => /Step-by-Step/i.test(label));
}

function renderResources(source, hindi = false) {
  const items = topicPayload(source);
  return [...items.filter((item) => item.featured), ...items.filter((item) => !item.featured)]
    .map((item) => {
      const image = hasRightsCard(item) ? `<button class="card-tool card-image" type="button" data-rights-card aria-label="${esc(hindi ? `${item.title} को फ़ोटो कार्ड के रूप में साझा करें` : `Share ${item.title} as an image`)}" title="फ़ोटो कार्ड"></button>` : "";
      const share = `<span class="card-tools">${image}<button class="card-tool card-share" type="button" data-share="${esc(item.id)}" data-share-title="${esc(item.title)}" aria-label="${esc(hindi ? `${item.title} साझा करें` : `Share ${item.title}`)}"></button></span>`;
      const badge = item.featured ? `<span class="topic-item-badge">${hindi ? "विशेष" : "Featured"}</span>` : "";
      return `<article class="topic-item"${item.featured ? " data-featured" : ""} id="${esc(item.id)}">${badge}<div class="topic-item-head"><span class="topic-symbol" aria-hidden="true">${resourceSymbol(item)}</span><h3${langAttr(item.title)}>${esc(item.title)}</h3>${share}</div>${item.desc ? `<p${langAttr(item.desc)}>${esc(item.desc)}</p>` : ""}${item.warning ? `<p class="resource-warning" role="note"${langAttr(item.warning)}>${esc(item.warning)}</p>` : ""}${renderSources(item)}${renderExtra(item.extra, hindi)}</article>`;
    })
    .join("\n        ");
}

const HUB_START = "<!--topic-index:start-->";
const HUB_END = "<!--topic-index:end-->";

/** The first sentence of a topic's intro, which is the length a card wants. */
function firstSentence(value) {
  const match = String(value || "").match(/^[\s\S]*?[.?!](?=\s|$)/);
  return (match ? match[0] : String(value || "")).trim();
}

/** "Dev & Design — Build, code, design — everything…" is a title and a description in one
 *  field. Cards want the title. */
function groupLabel(title) {
  return String(title || "").split(/\s+[—–-]\s+/)[0].trim() || "More resources";
}

/** Groups that stayed on the hub because they are too thin for a page of their own.
 *  Rendering them here is what makes removing the hub catalogue lossless. */
function leftoverGroups(data, destination) {
  if (destination.splitBy !== "group") return [];
  const first = (data[destination.module].sections || [])[0] || {};
  return (first.groups || [])
    .map((group, index) => ({ group, index }))
    .filter(({ index }) => !destination.topics.some((topic) => topic.key === index))
    .map(({ group, index }) => ({
      title: groupLabel(group.title),
      source: {
        ...group,
        sectionNumber: first.resourceIdSection || 1,
        groupNumber: index + 1,
        catalogKey: destination.module
      }
    }))
    .filter(({ source }) => topicPayload(source).length);
}

/** Total resources a destination holds, whether or not they earned their own page. */
function destinationCount(data, destination) {
  const sections = data[destination.module].sections || [];
  return sections.reduce((total, section) =>
    total + (section.groups || []).reduce((sum, group) => sum + (group.items || []).length, 0), 0);
}

/** The hub's whole body: what each page holds, and any group that has no page.
 *
 *  The hubs used to re-render the entire catalogue underneath these links — 171 resources
 *  on /learn/ alone, behind a format filter and a search box that duplicated both the
 *  per-stage pages and the site-wide search. That is the same content competing with
 *  itself for the same queries, and it cost every visitor the catalogue data, the catalogue
 *  runtime and the player before the page could paint. This block replaces it. */
export function renderTopicIndex(data, destination) {
  const total = destinationCount(data, destination);
  const cards = destination.topics.map((topic) => {
    const source = sourceFor(data, destination, topic);
    const count = topicPayload(source).length;
    // A pathway the catalogue marks as highlighted keeps its accent and the line written
    // for it; the hub accordion was the only thing that used to show either.
    const note = source.highlight && source.note ? source.note : firstSentence(topic.intro);
    return `<a class="topic-card${source.highlight ? " topic-card-highlight" : ""}" href="${esc(topic.slug)}/"><span class="topic-card-name">${esc(topic.name)}</span><span class="topic-card-count">${count} ${count === 1 ? "resource" : "resources"}</span><span class="topic-card-note">${esc(note)}</span></a>`;
  }).concat(
    (destination.extraCards || []).map((card) =>
      `<a class="topic-card${card.highlight ? " topic-card-highlight" : ""}" href="${esc(card.href)}"${card.external ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="topic-card-name">${esc(card.name)}</span><span class="topic-card-count">${esc(card.count)}</span><span class="topic-card-note">${esc(card.note)}</span></a>`
    )
  ).join("");
  const leftovers = leftoverGroups(data, destination).map(({ title, source }) =>
    `<section class="topic-leftover"><h3>${esc(title)}</h3><div class="topic-list">
        ${renderResources(source)}
      </div></section>`).join("\n      ");
  return [
    `<p class="topic-count"><strong>${total}</strong> free-first ${total === 1 ? "resource" : "resources"}, each opening its original provider.</p>`,
    `<div class="topic-index">${cards}</div>`,
    leftovers
  ].filter(Boolean).join("\n      ");
}

/** Write the generated block into each hub between its markers. */
export function buildHubs({ root = ROOT, check = false, data }) {
  const stale = [];
  const written = [];
  for (const destination of DESTINATIONS) {
    const file = path.join(root, destination.dest, "index.html");
    const source = fs.readFileSync(file, "utf8");
    const start = source.indexOf(HUB_START);
    const end = source.indexOf(HUB_END);
    if (start < 0 || end < start) throw new Error(`/${destination.dest}/index.html has no ${HUB_START} … ${HUB_END} markers`);
    const next = `${source.slice(0, start)}${HUB_START}
      ${renderTopicIndex(data, destination)}
      ${HUB_END}${source.slice(end + HUB_END.length)}`;
    if (next === source) continue;
    if (check) stale.push(`/${destination.dest}/`);
    else {
      fs.writeFileSync(file, next, "utf8");
      written.push(`/${destination.dest}/`);
    }
  }
  return { stale, written };
}

function renderSiblings(destination, current) {
  return destination.topics
    .filter((topic) => topic.slug !== current.slug)
    .map((topic) => `<a class="button ghost" href="../${topic.slug}/">${esc(topic.name)}</a>`)
    .join("");
}

export function renderTopicPage(destination, topic, source) {
  return applyChrome(topicPageHtml(destination, topic, source)).replace(/\?v=[a-f0-9]{12}(?=")/g, "");
}

function topicPageHtml(destination, topic, source) {
  const route = `/${destination.dest}/${topic.slug}/`;
  const canonical = `${ORIGIN}${route}`;
  const items = topicPayload(source);
  const count = items.length;
  const social = `${count} free-first resources. ${topic.description}`;

  const keywords = `${topic.name}, ${destination.parentName}, ${topic.hi || ""}, free India resources, Pigsfield`.replace(/\s+,/g, ",");
  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: topic.name,
      ...(topic.hi ? { alternateName: topic.hi } : {}),
      keywords,
      description: topic.description,
      inLanguage: "en-IN",
      audience: { "@type": "EducationalAudience", educationalRole: "student" },
      isPartOf: { "@id": `${ORIGIN}/#website` },
      publisher: { "@id": `${ORIGIN}/#organization` },
      breadcrumb: { "@id": `${canonical}#breadcrumb` },
      mainEntity: { "@id": `${canonical}#resources` }
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${canonical}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Pigsfield", item: `${ORIGIN}/` },
        { "@type": "ListItem", position: 2, name: destination.parentName, item: `${ORIGIN}/${destination.dest}/` },
        { "@type": "ListItem", position: 3, name: topic.name, item: canonical }
      ]
    },
    {
      "@type": "ItemList",
      "@id": `${canonical}#resources`,
      name: `${topic.name} resources`,
      numberOfItems: count,
      itemListElement: items.slice(0, 100).map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.title, url: `${canonical}#${item.id}` }))
    }
  ];

  return `<!doctype html>
<html lang="en-IN" data-base="../../">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="referrer" content="strict-origin-when-cross-origin"><meta name="theme-color" content="#f4f1e8">
  <title>${esc(topic.title)}</title>
  <meta name="description" content="${esc(topic.description)}">
  <meta name="keywords" content="${esc(keywords)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="pf-topic-digest" content="${digestFor(source)}">
  <link rel="canonical" href="${canonical}">${alternateLinks(route)}<link rel="icon" href="../../assets/pigsfield-icon-192.png" type="image/png" sizes="192x192"><link rel="manifest" href="../../manifest.json">
  <meta property="og:type" content="website"><meta property="og:site_name" content="Pigsfield"><meta property="og:locale" content="en_IN"><meta property="og:title" content="${esc(topic.title)}"><meta property="og:description" content="${esc(social)}"><meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ORIGIN}/assets/og/${destination.dest}-${topic.slug}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Pigsfield ${esc(topic.name)} resources"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(topic.title)}"><meta name="twitter:description" content="${esc(social)}"><meta name="twitter:image" content="${ORIGIN}/assets/og/${destination.dest}-${topic.slug}.jpg"><meta name="twitter:image:alt" content="Pigsfield ${esc(topic.name)} resources">
  <link rel="preload" href="../../assets/google-sans-flex-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../css/site.css">
  <script defer src="../../js/site.js"></script>
  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>
</head>
<body data-page="${esc(destination.dest)}">
  <a class="skip-link" href="#main-content">Skip to content</a><header data-site-header></header>
  <main id="main-content">
    <div class="container breadcrumbs"><ol><li><a href="../../">Home</a></li><li><a href="../">${esc(destination.parentName)}</a></li><li aria-current="page">${esc(topic.name)}</li></ol></div>
    <section class="page-hero"><div class="container"><span class="eyebrow">${esc(topic.name)}</span><h1>${esc(topic.h1)}</h1><p class="lede"><strong>${esc(topic.tagline)}</strong> ${esc(topic.intro)}</p>${alternateLinks(route) ? `<p><a class="text-link" href="../../hi/${destination.dest}/${topic.slug}/" hreflang="hi-IN" lang="hi">यह पेज हिन्दी में पढ़ें</a></p>` : ""}</div></section>
    <section class="section"><div class="container">
      <p class="topic-count"><strong>${count}</strong> free-first ${count === 1 ? "resource" : "resources"}, each opening its original provider.</p>
      <div class="topic-list">
        ${renderResources(source)}
      </div>
    </div></section>
    <section class="section alt"><div class="container">
      <h2>More in ${esc(destination.parentName)}</h2>
      <nav class="topic-siblings" aria-label="Related topics">${renderSiblings(destination, topic)}</nav>
      <p><a class="button ghost" href="../">Browse all ${esc(destination.parentName)} resources</a></p>
    </div></section>
  </main>
  <footer data-site-footer></footer>
</body>
</html>
`;
}

const HINDI_HEAD = (canonical, englishRoute, page, image, alt) => `<!doctype html>
<html lang="hi-IN" data-base="${page.base}">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="referrer" content="strict-origin-when-cross-origin"><meta name="theme-color" content="#f4f1e8">
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${canonical}">${alternateLinks(englishRoute)}<link rel="icon" href="${page.base}assets/pigsfield-icon-192.png" type="image/png" sizes="192x192"><link rel="manifest" href="${page.base}manifest.json">
  <meta property="og:type" content="website"><meta property="og:site_name" content="Pigsfield"><meta property="og:locale" content="hi_IN"><meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.description)}"><meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(page.title)}"><meta name="twitter:description" content="${esc(page.description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${esc(alt)}">
  <link rel="preload" href="${page.base}assets/google-sans-flex-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${page.base}css/site.css">
  <script defer src="${page.base}js/site.js"></script>
  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": page.graph })}</script>
</head>`;

/** A Hindi topic page: the same resources as its English pair, framed in Hindi. */
export function renderHindiTopicPage(destination, topic, source) {
  const hindi = HINDI[destination.dest];
  const words = hindi.topics[topic.slug];
  const englishRoute = `/${destination.dest}/${topic.slug}/`;
  const route = `/hi${englishRoute}`;
  const canonical = `${ORIGIN}${route}`;
  const items = topicPayload(source);
  const graph = [
    { "@type": "CollectionPage", "@id": `${canonical}#webpage`, url: canonical, name: words.name, description: words.description, inLanguage: "hi-IN", isPartOf: { "@id": `${ORIGIN}/#website` }, publisher: { "@id": `${ORIGIN}/#organization` }, breadcrumb: { "@id": `${canonical}#breadcrumb` }, mainEntity: { "@id": `${canonical}#resources` } },
    { "@type": "BreadcrumbList", "@id": `${canonical}#breadcrumb`, itemListElement: [
      { "@type": "ListItem", position: 1, name: "Pigsfield", item: `${ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: hindi.parentName, item: `${ORIGIN}/hi/${destination.dest}/` },
      { "@type": "ListItem", position: 3, name: words.name, item: canonical }
    ] },
    { "@type": "ItemList", "@id": `${canonical}#resources`, name: `${words.name}: संसाधन`, numberOfItems: items.length, itemListElement: items.slice(0, 100).map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.title, url: `${canonical}#${item.id}` })) }
  ];
  const siblings = destination.topics.filter((other) => other.slug !== topic.slug && hindi.topics[other.slug]).map((other) => `<a class="button ghost" href="../${other.slug}/">${esc(hindi.topics[other.slug].name)}</a>`).join("");
  const html = `${HINDI_HEAD(canonical, englishRoute, { ...words, base: "../../../", graph }, `${ORIGIN}/assets/og/${destination.dest}-${topic.slug}.jpg`, `Pigsfield: ${words.name}`)}
<body data-page="${esc(destination.dest)}">
  <a class="skip-link" href="#main-content">सीधे सामग्री पर जाएँ</a><header data-site-header></header>
  <main id="main-content">
    <div class="container breadcrumbs"><ol><li><a href="../../../">होम</a></li><li><a href="../">${esc(hindi.parentName)}</a></li><li aria-current="page">${esc(words.name)}</li></ol></div>
    <section class="page-hero"><div class="container"><span class="eyebrow">${esc(words.name)}</span><h1>${esc(words.h1)}</h1><p class="lede">${esc(words.intro)}</p><p><a class="text-link" href="../../..${englishRoute}" hreflang="en-IN" lang="en">Read this page in English</a></p></div></section>
    <section class="section"><div class="container">
      <p class="topic-count"><strong>${items.length}</strong> संसाधन, हर एक अपने मूल स्रोत पर खुलता है।</p>
      <div class="topic-list">
        ${renderResources(source, true)}
      </div>
    </div></section>
    <section class="section alt"><div class="container">
      <h2>${esc(hindi.parentName)}: और विषय</h2>
      <nav class="topic-siblings" aria-label="जुड़े हुए विषय">${siblings}</nav>
      <p><a class="button ghost" href="../">सभी विषय देखें</a></p>
    </div></section>
  </main>
  <footer data-site-footer></footer>
</body>
</html>
`;
  return applyChrome(html).replace(/\?v=[a-f0-9]{12}(?=")/g, "");
}

/** The Hindi hub: a card per Hindi topic page. */
export function renderHindiHub(data, destination) {
  const hindi = HINDI[destination.dest];
  const englishRoute = `/${destination.dest}/`;
  const route = `/hi${englishRoute}`;
  const canonical = `${ORIGIN}${route}`;
  const graph = [
    { "@type": "CollectionPage", "@id": `${canonical}#webpage`, url: canonical, name: hindi.parentName, description: hindi.hub.description, inLanguage: "hi-IN", isPartOf: { "@id": `${ORIGIN}/#website` }, publisher: { "@id": `${ORIGIN}/#organization` }, breadcrumb: { "@id": `${canonical}#breadcrumb` } },
    { "@type": "BreadcrumbList", "@id": `${canonical}#breadcrumb`, itemListElement: [
      { "@type": "ListItem", position: 1, name: "Pigsfield", item: `${ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: hindi.parentName, item: canonical }
    ] }
  ];
  const cards = destination.topics.filter((topic) => hindi.topics[topic.slug]).map((topic) => {
    const words = hindi.topics[topic.slug];
    const count = topicPayload(sourceFor(data, destination, topic)).length;
    return `<a class="topic-card" href="${esc(topic.slug)}/"><span class="topic-card-name">${esc(words.name)}</span><span class="topic-card-count">${count} संसाधन</span><span class="topic-card-note">${esc(`${words.intro.split("।")[0]}।`)}</span></a>`;
  }).join("");
  const html = `${HINDI_HEAD(canonical, englishRoute, { ...hindi.hub, base: "../../", graph }, `${ORIGIN}/assets/og/${destination.dest}.jpg`, `Pigsfield: ${hindi.parentName}`)}
<body data-page="${esc(destination.dest)}">
  <a class="skip-link" href="#main-content">सीधे सामग्री पर जाएँ</a><header data-site-header></header>
  <main id="main-content">
    <div class="container breadcrumbs"><ol><li><a href="../../">होम</a></li><li aria-current="page">${esc(hindi.parentName)}</li></ol></div>
    <section class="page-hero"><div class="container"><span class="eyebrow">जवाबदेही</span><h1>${esc(hindi.hub.h1)}</h1><p class="lede">${esc(hindi.hub.intro)}</p><p><a class="text-link" href="../..${englishRoute}" hreflang="en-IN" lang="en">Read this page in English</a></p></div></section>
    <section class="section stage-nav-band"><div class="container">
      <h2 class="stage-nav-title">अपना रास्ता चुनें</h2>
      <div class="topic-index">${cards}</div>
    </div></section>
  </main>
  <footer data-site-footer></footer>
</body>
</html>
`;
  return applyChrome(html).replace(/\?v=[a-f0-9]{12}(?=")/g, "");
}

/** The homepage's pillar cards state how much each pillar holds. They were typed by hand
 *  and drifted ("50 tools" when there were 32), so they are written from the data instead. */
export function homeCounts(data) {
  const pigbang = (data.pigbang.tabs || []).reduce((sum, tab) => sum + (tab.items || []).length, 0);
  const total = (key) => destinationCount(data, { module: key });
  return { school: `${total("school")} resources`, pigbang: `${pigbang} titles`, teach: `${total("teach")} resources`, tools: `${total("tools")} tools`, govt: `${total("govt")} resources` };
}

function buildHomeCounts({ root, check, data }) {
  const file = path.join(root, "index.html");
  const html = fs.readFileSync(file, "utf8");
  const counts = homeCounts(data);
  const next = html.replace(/<span data-count="([a-z]+)">[^<]*<\/span>/g, (match, key) => counts[key] ? `<span data-count="${key}">${counts[key]}</span>` : match);
  if (next === html) return { stale: [], written: [] };
  if (check) return { stale: ["/ (homepage counts)"], written: [] };
  fs.writeFileSync(file, next, "utf8");
  return { stale: [], written: ["/"] };
}

/** The footer's year is refreshed in the browser, so a new year alone does not make a page stale. */
const sameYear = (html) => html.replace(/<span data-year>\d{4}<\/span>/g, "<span data-year></span>");

export function build({ root = ROOT, check = false } = {}) {
  const data = loadCatalog(root);
  const stale = [];
  const written = [];
  const thin = [];

  for (const destination of DESTINATIONS) {
    for (const topic of destination.topics) {
      const source = sourceFor(data, destination, topic);
      const count = topicPayload(source).length;
      if (count < MIN_RESOURCES) {
        thin.push(`/${destination.dest}/${topic.slug}/ has only ${count}`);
        continue;
      }
      const file = path.join(root, destination.dest, topic.slug, "index.html");
      const html = renderTopicPage(destination, topic, source);
      if (check) {
        // Asset versions are stamped separately and verified by build-assets --check.
        const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\?v=[a-f0-9]{12}(?=")/g, "") : "";
        if (sameYear(current) !== sameYear(html)) stale.push(`/${destination.dest}/${topic.slug}/`);
        continue;
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, html, "utf8");
      written.push({ route: `/${destination.dest}/${topic.slug}/`, count });
    }
  }

  // Hindi versions, where they exist.
  for (const destination of DESTINATIONS.filter((candidate) => HINDI[candidate.dest])) {
    const pages = [[path.join(root, "hi", destination.dest, "index.html"), renderHindiHub(data, destination)]];
    for (const topic of destination.topics.filter((candidate) => HINDI[destination.dest].topics[candidate.slug])) {
      pages.push([path.join(root, "hi", destination.dest, topic.slug, "index.html"), renderHindiTopicPage(destination, topic, sourceFor(data, destination, topic))]);
    }
    for (const [file, html] of pages) {
      const route = `/${path.relative(root, path.dirname(file)).split(path.sep).join("/")}/`;
      const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\?v=[a-f0-9]{12}(?=")/g, "") : "";
      if (sameYear(current) === sameYear(html)) continue;
      if (check) stale.push(route);
      else {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, html, "utf8");
        written.push({ route, count: 0 });
      }
    }
  }

  const hubs = buildHubs({ root, check, data });
  stale.push(...hubs.stale);
  written.push(...hubs.written.map((route) => ({ route, count: 0, hub: true })));
  const home = buildHomeCounts({ root, check, data });
  stale.push(...home.stale);
  written.push(...home.written.map((route) => ({ route, count: 0, hub: true })));

  return { stale, written, thin };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const { stale, written, thin } = build({ check });
  if (check) {
    if (stale.length) {
      console.error(`Generated pages are stale: ${stale.join(", ")}\nRun: npm run build:topics`);
      process.exitCode = 1;
    } else {
      console.log(`All ${TOPICS.length} topic pages and ${DESTINATIONS.length} hub indexes match js/data/.`);
    }
  } else {
    let dest = "";
    for (const entry of written) {
      const current = entry.route.split("/")[1];
      if (current !== dest) {
        dest = current;
        console.log(`\n/${dest}/`);
      }
      console.log(`  ${entry.route.padEnd(42)} ${entry.hub ? "hub index" : `${entry.count} resources`}`);
    }
    if (thin.length) console.log(`\nSkipped as too thin for their own page (under ${MIN_RESOURCES}):\n  ${thin.join("\n  ")}`);
    console.log(`\nWrote ${written.filter((entry) => !entry.hub).length} topic pages and ${written.filter((entry) => entry.hub).length} hub indexes.`);
  }
}
