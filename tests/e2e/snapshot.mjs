import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SNAPSHOT_DIR =
  'C:\\Users\\japne\\.gemini\\antigravity\\scratch\\teamwork\\36749a89-5b84-4177-a20f-c48c773e21d5\\.agents\\teamwork\\teamwork_spec_miner_survey\\snapshot';

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  rarr: '→',
  raquo: '»',
};

export function decodeHtmlEntities(input) {
  if (typeof input !== 'string' || !input) return '';
  return input
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&([a-zA-Z]+);/g, (full, name) => (name in NAMED_ENTITIES ? NAMED_ENTITIES[name] : full));
}

export function normalizeText(input) {
  return decodeHtmlEntities(String(input || ''))
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+([?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsNormalized(haystack, needle) {
  const normHaystack = normalizeText(haystack).toLowerCase();
  const normNeedle = normalizeText(needle).toLowerCase();
  return normHaystack.includes(normNeedle);
}

export const SIZE_GUIDE_CHART = [
  { uk: '3', cm: '23', eu: '37–38' },
  { uk: '4', cm: '24', eu: '38–39' },
  { uk: '5', cm: '24.5', eu: '39–40' },
  { uk: '6', cm: '25.5', eu: '40–41' },
  { uk: '7', cm: '26.5', eu: '41–42' },
  { uk: '8', cm: '27', eu: '43–44' },
  { uk: '9', cm: '28', eu: '44–45' },
  { uk: '10', cm: '29', eu: '46–47' },
  { uk: '11', cm: '29.5', eu: '47–48' },
  { uk: '12', cm: '30', eu: '48' },
];

export const COMPARISON_ROWS = [
  { condition: 'Flat Feet', eva: 'Good', mcr: 'Excellent', bestChoice: 'MCR' },
  { condition: 'Plantar Fasciitis', eva: 'Good', mcr: 'Excellent', bestChoice: 'MCR' },
  { condition: 'Metatarsal Pain', eva: 'Basic', mcr: 'Excellent', bestChoice: 'MCR' },
  { condition: 'Heel Pain/Spur', eva: 'Very Good', mcr: 'Soft & Supportive', bestChoice: 'Depends' },
  { condition: 'Corns & Callus', eva: 'Basic', mcr: 'Excellent', bestChoice: 'MCR' },
  { condition: 'Arthritis/Joint Pain', eva: 'Good', mcr: 'Therapeutic', bestChoice: 'MCR' },
  { condition: 'Knee/Back Pain', eva: 'Shock Absorb', mcr: 'Pressure Relief', bestChoice: 'MCR' },
  { condition: 'Sports/Running', eva: 'Excellent', mcr: 'Not Ideal', bestChoice: 'EVA' },
  { condition: 'Long Standing Hours', eva: 'Good', mcr: 'Superior Comfort', bestChoice: 'MCR' },
  { condition: 'Sweaty/Moist Feet', eva: 'Best (Waterproof)', mcr: 'Average', bestChoice: 'EVA' },
  { condition: 'Custom Cutting/Shaping', eva: 'Very Easy', mcr: 'Easy', bestChoice: 'EVA' },
  { condition: 'Diabetic Person', eva: 'Basic', mcr: 'Excellent', bestChoice: 'MCR' },
  { condition: 'Heavy Body Weight', eva: 'Less Stable', mcr: 'Very Stable', bestChoice: 'MCR' },
];

export const PRIMARY_ROUTES = [
  '/',
  '/products/',
  '/product-category/foot-orthotic/',
  '/shop/',
  '/product/eva-upper-corrective-orthotic-insoles/',
  '/product/mcr-upper-corrective-orthotic-insoles/',
  '/adult-acquired-flat-foot/',
  '/arthritis-foot-pain/',
  '/diabetic-foot-pain-sensitive-feet/',
  '/flat-feet-fallen-arches/',
  '/heel-pain-plantar-fasciitis/',
  '/long-standing-hours/',
  '/mortons-neuroma/',
  '/about-us/',
  '/contact-us/',
  '/blogs/',
  '/cart/',
  '/1907-2/',
  '/checkout/',
  '/my-account/',
  '/my-account/lost-password/',
  '/privacy-policy/',
  '/terms-and-conditions/',
];

export const KEY_SCREENSHOT_ROUTES = [
  '/',
  '/products/',
  '/product/eva-upper-corrective-orthotic-insoles/',
  '/product/mcr-upper-corrective-orthotic-insoles/',
  '/heel-pain-plantar-fasciitis/',
  '/about-us/',
  '/contact-us/',
  '/blogs/',
  '/cart/',
];

export const CONDITION_SPECS = [
  {
    route: '/adult-acquired-flat-foot/',
    dumpFile: 'adult-acquired-flat-foot.txt',
    keyTerms: ['posterior tibial tendon', 'Arch Collapses'],
    expectedFaqCount: 3,
  },
  {
    route: '/arthritis-foot-pain/',
    dumpFile: 'arthritis-foot-pain.txt',
    keyTerms: ['Joint stiffness', 'Midfoot joints'],
    expectedFaqCount: 3,
    forbidTerms: ['Both MCA', 'MCA & EVA'],
    forbidRegexes: [/\bMCA\b/],
    requireTerms: ['MCR'],
  },
  {
    route: '/diabetic-foot-pain-sensitive-feet/',
    dumpFile: 'diabetic-foot-pain-sensitive-feet.txt',
    keyTerms: ['neuropathy', 'Burning sensation', 'Entire sole'],
    expectedFaqCount: 3,
  },
  {
    route: '/flat-feet-fallen-arches/',
    dumpFile: 'flat-feet-fallen-arches.txt',
    keyTerms: ['overpronation', 'collapses'],
    expectedFaqCount: 3,
  },
  {
    route: '/heel-pain-plantar-fasciitis/',
    dumpFile: 'heel-pain-plantar-fasciitis.txt',
    keyTerms: ['plantar fascia', 'Sharp stabbing heel pain'],
    expectedFaqCount: 3,
  },
  {
    route: '/long-standing-hours/',
    dumpFile: 'long-standing-hours.txt',
    keyTerms: ['Aching or throbbing feet', 'Ball of the foot'],
    expectedFaqCount: 3,
  },
  {
    route: '/mortons-neuroma/',
    dumpFile: 'mortons-neuroma.txt',
    keyTerms: ['third and fourth toes', 'pebble'],
    expectedFaqCount: 5,
  },
];

function extractQuestionsFromDump(dumpText, excludePrefixes = []) {
  const bodyMarker = '--- BODY TEXT ---';
  const bodyStart = dumpText.indexOf(bodyMarker);
  const bodyOnly = bodyStart >= 0 ? dumpText.slice(bodyStart + bodyMarker.length) : dumpText;
  const lines = bodyOnly.split(/\r?\n/).map((l) => l.trim());
  const questions = [];
  for (const line of lines) {
    if (!line || line.includes('src=') || line.includes('http://') || line.includes('https://')) continue;
    if (line.includes('?') && line.length > 14 && line.length < 150) {
      if (excludePrefixes.some((p) => line.startsWith(p))) continue;
      questions.push(decodeHtmlEntities(line));
    }
  }
  return questions;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function loadSnapshot(explicitDir) {
  const snapshotDir = path.resolve(
    explicitDir || process.env.INSOLEACE_SNAPSHOT_DIR || DEFAULT_SNAPSHOT_DIR
  );

  if (!fs.existsSync(snapshotDir)) {
    throw new Error(`Snapshot directory does not exist: ${snapshotDir}`);
  }

  const extractedPages = readJson(path.join(snapshotDir, 'extracted_pages.json'));
  const wcProducts = readJson(path.join(snapshotDir, 'wp-json_wc_store_v1_products_per_page_100'));
  const wcReviews = readJson(path.join(snapshotDir, 'wc_reviews.json'));
  const postsSummary = readJson(path.join(snapshotDir, 'posts_summary.json'));
  const wpPosts = readJson(path.join(snapshotDir, 'wp-json_wp_v2_posts_per_page_100'));
  const wpCategories = readJson(path.join(snapshotDir, 'wp-json_wp_v2_categories_per_page_100'));

  const textDumpsDir = path.join(snapshotDir, 'text_dumps');
  const readDump = (name) => fs.readFileSync(path.join(textDumpsDir, name), 'utf8');

  const homeDump = readDump('home.txt');
  const evaDump = readDump('product_eva-upper-corrective-orthotic-insoles.txt');
  const mcrDump = readDump('product_mcr-upper-corrective-orthotic-insoles.txt');
  const aboutDump = readDump('about-us.txt');
  const contactDump = readDump('contact-us.txt');
  const privacyDump = readDump('privacy-policy.txt');
  const termsDump = readDump('terms-and-conditions.txt');

  const homeFaqs = extractQuestionsFromDump(homeDump, ['What Are Insoles?', 'Why You Need Us?']);
  const evaFaqs = extractQuestionsFromDump(evaDump, [
    'Why Your Feet Deserve the Right EVA Insole?',
    'What Are EVA Orthotic Insoles for Shoes?',
    'Who Needs a Padded EVA Insole?',
  ]);
  const mcrFaqs = extractQuestionsFromDump(mcrDump, [
    'What Are MCR Orthotic Insoles for Shoes?',
    'Who Needs a Padded MCR Insole?',
  ]);

  const conditions = CONDITION_SPECS.map((c) => {
    const dump = readDump(c.dumpFile);
    const faqs = extractQuestionsFromDump(dump);
    return {
      ...c,
      faqs: faqs.slice(0, c.expectedFaqCount),
      pageExtract: extractedPages.pages?.[c.dumpFile.replace('.txt', '.html')] || null,
    };
  });

  const evaRaw = wcProducts.find((p) => p.id === 375) || wcProducts[0];
  const mcrRaw = wcProducts.find((p) => p.id === 364) || wcProducts[1];

  const parseProduct = (raw, extra) => ({
    id: raw.id,
    slug: raw.slug,
    route: `/product/${raw.slug}/`,
    name: decodeHtmlEntities(raw.name),
    price: Number(raw.prices?.price || 0),
    regularPrice: Number(raw.prices?.regular_price || 0),
    salePrice: Number(raw.prices?.sale_price || 0),
    formattedPrice: `₹${Number(raw.prices?.price || 0).toLocaleString('en-IN')}`,
    formattedRegularPrice: `₹${Number(raw.prices?.regular_price || 0).toLocaleString('en-IN')}`,
    attributes: (raw.attributes || []).map((a) => ({
      name: decodeHtmlEntities(a.name),
      terms: (a.terms || []).map((t) => decodeHtmlEntities(t.name)),
    })),
    variationsCount: (raw.variations || []).length,
    galleryCount: (raw.images || []).length,
    ...extra,
  });

  const evaProduct = parseProduct(evaRaw, {
    layers: ['Top layer', 'Core', 'Arch bridge', 'Heel cup', 'Base'],
    specRows: [
      ['Material', 'Medical-grade EVA foam core'],
      ['Type', 'EVA Upper Corrective Orthotic Insoles'],
      ['Fit', 'Trimmable to all adult shoe sizes'],
      ['Suitable Footwear', 'Formal shoes, sneakers, sports shoes, work boots, loafers'],
      ['Best For', 'All-day standing, running, pressure-point relief, flat feet'],
      ['Production', 'Handmade in Meerut, India'],
      ['Shipping', 'Pan-India delivery, direct from the maker'],
    ],
    faqs: evaFaqs,
    reviews: [],
  });

  const mcrProduct = parseProduct(mcrRaw, {
    layers: ['Top layer', 'Core', 'Arch zone', 'Heel cup', 'Metatarsal pad zone', 'Base'],
    specRows: [
      ['Material', 'Medical-grade Micro Cellular Rubber (MCR) core'],
      ['Type', 'MCR Upper Corrective Orthotic Insoles'],
      ['Fit', 'Trimmable to all adult shoe sizes'],
      ['Suitable Footwear', 'Sneakers, formal shoes, work boots, loafers, sports shoes'],
      ['Best For', 'Diabetic foot comfort, pressure relief'],
      ['Production', 'Handmade in Meerut, India'],
      ['Shipping', 'Pan-India delivery, direct from the maker'],
    ],
    faqs: mcrFaqs,
    reviews: wcReviews.map((r) => ({
      id: r.id,
      reviewer: decodeHtmlEntities(r.reviewer),
      rating: r.rating,
      date: decodeHtmlEntities(r.formatted_date_created),
      excerpt: normalizeText(r.review.replace(/<[^>]+>/g, ' ')).slice(0, 60),
    })),
  });

  const activeCategories = wpCategories
    .filter((c) => Number(c.count) > 0)
    .map((c) => ({
      id: c.id,
      name: decodeHtmlEntities(c.name),
      slug: c.slug,
      count: Number(c.count),
    }));

  const inactiveCategories = wpCategories
    .filter((c) => Number(c.count) === 0)
    .map((c) => ({
      id: c.id,
      name: decodeHtmlEntities(c.name),
      slug: c.slug,
      count: 0,
    }));

  const posts = postsSummary.map((p) => {
    const full = wpPosts.find((w) => w.id === p.id);
    const pMatch = full?.content?.rendered?.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const firstPara = pMatch ? normalizeText(pMatch[1].replace(/<[^>]+>/g, ' ')) : '';
    const bodyWords = firstPara ? firstPara.split(' ').slice(0, 7).join(' ') : '';
    return {
      id: p.id,
      slug: p.slug,
      title: decodeHtmlEntities(p.title),
      categories: (p.categories || []).map((c) => decodeHtmlEntities(c)),
      excerpt: decodeHtmlEntities(p.excerpt || ''),
      bodySample: full
        ? normalizeText(full.content?.rendered?.replace(/<[^>]+>/g, ' ') || '').slice(0, 120)
        : '',
      bodyWords,
    };
  });

  return {
    snapshotDir,
    routes: {
      primary: PRIMARY_ROUTES,
      screenshots: KEY_SCREENSHOT_ROUTES,
    },
    sizeGuide: {
      rows: SIZE_GUIDE_CHART,
      measurementAnchors: ['A4-size paper', 'outline of your foot', 'heel to the longest toe'],
      fitAnchors: ['broad, lace-up sport shoes', 'EVA insole'],
    },
    comparisonRows: COMPARISON_ROWS,
    products: {
      eva: evaProduct,
      mcr: mcrProduct,
      all: [evaProduct, mcrProduct],
    },
    home: {
      heroHeadline: ['Walk Pain-Free', 'Live Free'],
      heroBadges: ['Comfort Your Feet', 'Medically Recommended'],
      counters: ['7K+', '83%'],
      makersAnchors: ['Meerut', '+91 89239 93526', 'What Are Insoles'],
      problemCards: [
        'Flat Feet Support',
        'Long Standing Hours',
        'Uncomfortable Shoes Relief',
        'Medical Foot Pain Insoles',
      ],
      soleMateCards: [
        'EVA Upper-Corrective Orthotic Insole',
        'MCR Upper-Corrective Orthotic Insole',
      ],
      howItWorks: ['Choose Your Problem', 'Find the Perfect Insole', 'Walk Pain-Free'],
      conditionCards: [
        'Plantar Fasciitis Relief',
        'Diabetic Foot Care',
        'Arthritis Pain Support',
        'Long Standing Hours',
        'Mortons Neuroma',
        'Adult Acquired Flatfoot',
      ],
      whyNeedUsCards: [
        'Ergonomic Foot Support',
        'Impact Absorbing Technology',
        'Specialist Recommended',
        'Medical-Grade Comfort',
        'All-Day Wear',
        'Long-Lasting Durability',
      ],
      siteReviews: ['Asmita', 'Tanish', 'Abhisek Pattnaik', 'Ashima'],
      testimonials: [
        { namePattern: /Neetu\s+S[Ii]ngh/i, label: 'Neetu Singh' },
        { namePattern: /Sunita\s+Nair/i, label: 'Sunita Nair' },
        { namePattern: /Anil\s+Sharma/i, label: 'Anil Sharma' },
        { namePattern: /Rekha\s+Gujral/i, label: 'Rekha Gujral' },
      ],
      faqs: homeFaqs,
      rawDump: homeDump,
    },
    conditions,
    about: {
      counters: ['100%', '24/7'],
      badges: ['Therapeutic Benefits', 'Medically Tested', 'Structural Support'],
      threeLayer: [
        'EVA Foam Base',
        'PP Shell Orthotic Cups',
        'Antimicrobial MCR',
      ],
      insolesAcrostic: [
        'Comprehensive Arch Support',
        'Pressure Point Relief',
        'Superior Shock Absorption',
        'Postural Correction',
        'All-Day Comfort',
        'Enhanced Stability',
      ],
      forbidTerms: ['hells stabilisation', 'Structual Support'],
      forbidRegexes: [/\bhells\b/i, /structual/i],
      requireTerms: ['heel', 'Structural Support'],
      rawDump: aboutDump,
    },
    contact: {
      email: 'info@insoleace.com',
      phoneVariants: ['+91-8923993526', '+91 89239 93526', '8923993526'],
      addressParts: ['Parivartan Salon', '18, Tilak Rd', 'Begambagh', 'Meerut', '250002'],
      sla: '24 hours',
      rawDump: contactDump,
    },
    privacy: {
      sections: [
        '1. Information We Collect',
        '2. How We Use Your Information',
        '3. Payment Security',
        '4. Sharing of Information',
        '5. Cookies',
        '6. Data Protection',
        '7. Changes to This Policy',
        '8. Contact Us',
      ],
      email: 'info@insoleace.com',
      rawDump: privacyDump,
    },
    terms: {
      sections: [
        '1. General',
        '2. Product Information',
        '3. Pricing & Payments',
        '4. Order Acceptance',
        '5. Exchange & Return Policy',
        '6. Intellectual Property',
        '7. Limitation of Liability',
        '8. Governing Law',
      ],
      anchors: [
        '7-day hassle-free exchange policy',
        'returns and refunds are not available',
        'Ananta Badil',
        'laws of India',
      ],
      rawDump: termsDump,
    },
    blogs: {
      totalCount: posts.length,
      posts,
      activeCategories,
      inactiveCategories,
    },
    defects: {
      forbiddenTextGlobally: [
        '[TBD]',
        'Lorem ipsum',
        'msanantabadil@gmail.com',
      ],
      forbiddenHrefSubstrings: [
        'royal-elementor-addons.com',
      ],
      forbiddenDownloadHrefSubstrings: [
        'PHOTO-2026-01-12-14-50-40.jpg',
      ],
      forbiddenImageSubstrings: [
        'elementor/assets/images/placeholder.png',
        'placeholder.png',
      ],
    },
  };
}
