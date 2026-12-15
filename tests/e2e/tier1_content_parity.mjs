import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  parseCliArgs,
  launchBrowser,
  createSession,
  ensureDir,
} from './harness.mjs';
import {
  loadSnapshot,
  normalizeText,
  containsNormalized,
  COMPARISON_ROWS,
  SIZE_GUIDE_CHART,
} from './snapshot.mjs';

function makeRecorder() {
  const checks = [];
  return {
    checks,
    record(id, title, ok, detail = '') {
      checks.push({ id, title, ok: Boolean(ok), detail });
    },
    summary() {
      const passed = checks.filter((c) => c.ok).length;
      const failed = checks.length - passed;
      return { passed, failed, total: checks.length, checks };
    },
  };
}

async function scrollSweepLight(page) {
  await page.evaluate(async () => {
    const h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    for (let y = 0; y <= h; y += Math.max(400, Math.floor(h / 4))) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, h);
    await new Promise((r) => setTimeout(r, 120));
    window.scrollTo(0, 0);
  });
}

async function inspectPageDom(page, snapshot) {
  return page.evaluate((defects) => {
    const title = document.title || '';
    const innerText = document.body ? document.body.innerText : '';
    const html = document.documentElement ? document.documentElement.outerHTML : '';
    const links = Array.from(document.querySelectorAll('a')).map((a) => ({
      href: a.getAttribute('href') || '',
      text: (a.innerText || a.textContent || '').trim(),
      ariaLabel: a.getAttribute('aria-label') || '',
    }));
    const buttons = Array.from(document.querySelectorAll('button, [role="button"]')).map((b) => ({
      text: (b.innerText || b.textContent || '').trim(),
      ariaLabel: b.getAttribute('aria-label') || '',
    }));
    const imgs = Array.from(document.querySelectorAll('img')).map((img) => ({
      src: img.currentSrc || img.getAttribute('src') || '',
      alt: img.getAttribute('alt') || '',
      complete: img.complete,
      naturalWidth: img.naturalWidth,
    }));

    const royalLinks = links.filter((l) =>
      defects.forbiddenHrefSubstrings.some((s) => l.href.toLowerCase().includes(s.toLowerCase()))
    );

    const mislinkedDownload = links.filter((l) => {
      const label = `${l.text} ${l.ariaLabel}`.toLowerCase();
      return (
        label.includes('download table') &&
        defects.forbiddenDownloadHrefSubstrings.some((s) => l.href.toLowerCase().includes(s.toLowerCase()))
      );
    });

    const placeholderImgs = imgs.filter((im) =>
      defects.forbiddenImageSubstrings.some((s) => im.src.toLowerCase().includes(s.toLowerCase()))
    );

    const rawEntities = (
      innerText.match(
        /&#\d+;|&#x[0-9a-f]+;|&(?:amp|nbsp|ndash|mdash|lsquo|rsquo|ldquo|rdquo|hellip|copy|reg|trade|raquo|rarr|lt|gt|quot);/gi
      ) || []
    );
    const badTokenMatch = innerText.match(/\b(undefined|NaN)\b|\[TBD\]|lorem ipsum/i);
    const leakedEmail =
      innerText.toLowerCase().includes('msanantabadil@gmail.com') ||
      html.toLowerCase().includes('msanantabadil@gmail.com');

    const is404Text =
      /\b404\b/i.test(title) ||
      /page not found/i.test(title) ||
      (/page not found/i.test(innerText) && innerText.length < 1500);

    const hasMainHeading = Boolean(document.querySelector('main h1, main h2'));
    const mainParagraphCount = document.querySelectorAll('main p').length;
    const brokenImgCount = imgs.filter((im) => !im.complete || im.naturalWidth === 0).length;

    return {
      title,
      innerText,
      textLength: innerText.trim().length,
      links,
      buttons,
      imgs,
      royalLinksCount: royalLinks.length,
      mislinkedDownloadCount: mislinkedDownload.length,
      placeholderImgsCount: placeholderImgs.length,
      rawEntities,
      badToken: badTokenMatch ? badTokenMatch[0] : null,
      leakedEmail,
      is404Text,
      hasMainHeading,
      mainParagraphCount,
      brokenImgCount,
    };
  }, snapshot.defects);
}

async function tryActivateTabOrModal(page, labelRegex) {
  const beforePath = new URL(page.url()).pathname;
  const clicked = await page.evaluate(({ patternSrc, flags }) => {
    const re = new RegExp(patternSrc, flags);
    const els = Array.from(document.querySelectorAll('main [role="tab"], main button'));
    const target = els.find((el) => {
      const label = (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim();
      return re.test(label) && !/add to cart|buy now/i.test(label);
    });
    if (!target) return false;
    target.click();
    return true;
  }, { patternSrc: labelRegex.source, flags: labelRegex.flags });
  if (clicked) {
    await page.waitForTimeout(180);
    const afterPath = new URL(page.url()).pathname;
    if (afterPath !== beforePath) {
      await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.waitForTimeout(150);
    }
  }
  return clicked;
}

function checkComparisonTable(text) {
  const missing = [];
  for (const row of COMPARISON_ROWS) {
    if (!containsNormalized(text, row.condition)) {
      missing.push(`row:${row.condition}`);
    }
    if (!containsNormalized(text, row.bestChoice)) {
      missing.push(`best:${row.condition}->${row.bestChoice}`);
    }
  }
  return missing;
}

export async function runContentParity({ session, snapshot, routeFilter = '' }) {
  const rec = makeRecorder();
  const page = await session.context.newPage();

  const shouldCheck = (route) => {
    if (!routeFilter) return true;
    if (routeFilter === '/') return route === '/';
    return route === routeFilter || route.includes(routeFilter);
  };

  async function visitAndInspect(route) {
    const res = await page.goto(session.urlFor(route), { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(
      () => {
        const m = document.querySelector('main');
        return (m ? m.innerText : document.body?.innerText || '').trim().length > 10;
      },
      { timeout: 3000 }
    ).catch(() => {});
    await page.waitForTimeout(180);
    await scrollSweepLight(page);
    const status = res ? res.status() : 0;
    const dom = await inspectPageDom(page, snapshot);
    const currentPath = new URL(page.url()).pathname;
    return { status, dom, currentPath };
  }

  // 1. Route resolution, clean <title>, and global defect hygiene across all primary + alias routes
  const routesToScan = snapshot.routes.primary.filter(shouldCheck);
  for (const route of routesToScan) {
    const { status, dom, currentPath } = await visitAndInspect(route);
    const isCheckoutAlias = route === '/1907-2/' || route === '/checkout/';
    const routeOk = status === 200 && !dom.is404Text && dom.textLength > 40;
    rec.record(
      `PARITY-ROUTE-${route}`,
      `Route ${route} resolves HTTP 200 & non-empty DOM`,
      routeOk,
      `status=${status}, currentPath=${currentPath}, is404=${dom.is404Text}, textLen=${dom.textLength}`
    );

    const cleanTitle = Boolean(dom.title.trim()) && !/\s-$/.test(dom.title.trim()) && !dom.title.trim().endsWith('-');
    rec.record(
      `PARITY-TITLE-${route}`,
      `Route ${route} has clean <title> without trailing "-"`,
      cleanTitle,
      `title="${dom.title}"`
    );

    const hygieneOk =
      dom.royalLinksCount === 0 &&
      dom.mislinkedDownloadCount === 0 &&
      dom.placeholderImgsCount === 0 &&
      dom.rawEntities.length === 0 &&
      !dom.badToken &&
      !dom.leakedEmail;
    rec.record(
      `PARITY-HYGIENE-${route}`,
      `Route ${route} passes global defect/entity/leak checks`,
      hygieneOk,
      `royal=${dom.royalLinksCount}, mislinkedDownload=${dom.mislinkedDownloadCount}, placeholderImg=${dom.placeholderImgsCount}, rawEntities=${dom.rawEntities.join(',')}, badToken=${dom.badToken}, leakedEmail=${dom.leakedEmail}${isCheckoutAlias ? ' (checkout-route)' : ''}`
    );
  }

  // 2. Home page parity (/)
  if (shouldCheck('/')) {
    const { dom } = await visitAndInspect('/');
    const txt = dom.innerText;

    const heroOk =
      snapshot.home.heroHeadline.every((h) => containsNormalized(txt, h)) &&
      snapshot.home.counters.every((c) => containsNormalized(txt, c));
    rec.record(
      'PARITY-HOME-HERO',
      'Home hero headline & counters (7K+, 83%) present',
      heroOk,
      `missing=${[...snapshot.home.heroHeadline, ...snapshot.home.counters].filter((x) => !containsNormalized(txt, x)).join(', ')}`
    );

    const makersOk = snapshot.home.makersAnchors.every((a) => containsNormalized(txt, a));
    rec.record('PARITY-HOME-MAKERS', 'Home What Are Insoles & Meerut Makers Story (+91 89239 93526)', makersOk);

    const problemsMissing = snapshot.home.problemCards.filter((c) => !containsNormalized(txt, c));
    const soleMateMissing = snapshot.home.soleMateCards.filter((c) => !containsNormalized(txt, c));
    const stepsMissing = snapshot.home.howItWorks.filter((c) => !containsNormalized(txt, c));
    const condMissing = snapshot.home.conditionCards.filter((c) => !containsNormalized(txt, c));
    const whyMissing = snapshot.home.whyNeedUsCards.filter((c) => !containsNormalized(txt, c));
    rec.record(
      'PARITY-HOME-CARDS',
      'Home Problem (4), Sole-Mate (2), How It Works (3), Conditions (6), Why Need Us (6) cards present',
      problemsMissing.length + soleMateMissing.length + stepsMissing.length + condMissing.length + whyMissing.length === 0,
      `missing=[${[...problemsMissing, ...soleMateMissing, ...stepsMissing, ...condMissing, ...whyMissing].join('; ')}]`
    );

    const tableMissing = checkComparisonTable(txt);
    rec.record(
      'PARITY-HOME-TABLE',
      'Home 13-row EVA vs MCR comparison table present',
      tableMissing.length === 0,
      tableMissing.join(', ')
    );

    const siteReviewsMissing = snapshot.home.siteReviews.filter((r) => !containsNormalized(txt, r));
    const testimonialsMissing = snapshot.home.testimonials
      .filter((t) => !t.namePattern.test(txt))
      .map((t) => t.label);
    const rekhaImgCheck = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      const anyBroken = imgs.some((i) => !i.complete || i.naturalWidth === 0);
      const anyPlaceholder = imgs.some((i) => (i.currentSrc || i.src || '').includes('placeholder.png'));
      let rekhaSpecificOk = true;
      const nodes = Array.from(document.querySelectorAll('article, div, li, blockquote, section'));
      const rekhaCard = nodes.find((el) => /rekha\s+gujral/i.test(el.innerText || '') && (el.innerText || '').length < 600);
      if (rekhaCard) {
        const cardImg = rekhaCard.querySelector('img');
        if (cardImg) {
          const src = cardImg.currentSrc || cardImg.getAttribute('src') || '';
          rekhaSpecificOk = cardImg.complete && cardImg.naturalWidth > 0 && !src.includes('placeholder.png');
        }
      }
      return { anyBroken, anyPlaceholder, rekhaSpecificOk };
    });
    rec.record(
      'PARITY-HOME-REVIEWS',
      'Home 5.0 site reviews (incl. Ashima), 4 testimonials (incl. Rekha Gujral non-placeholder avatar)',
      siteReviewsMissing.length === 0 &&
        testimonialsMissing.length === 0 &&
        containsNormalized(txt, '5.0') &&
        !rekhaImgCheck.anyPlaceholder &&
        !rekhaImgCheck.anyBroken &&
        rekhaImgCheck.rekhaSpecificOk,
      `missingReviews=[${siteReviewsMissing.join(',')}], missingTestimonials=[${testimonialsMissing.join(',')}], placeholder=${rekhaImgCheck.anyPlaceholder}, brokenImg=${rekhaImgCheck.anyBroken}, rekhaOk=${rekhaImgCheck.rekhaSpecificOk}`
    );

    const faqMissing = snapshot.home.faqs.filter((q) => !containsNormalized(txt, q));
    rec.record(
      'PARITY-HOME-FAQS',
      `Home displays all ${snapshot.home.faqs.length} FAQ questions`,
      faqMissing.length === 0,
      `missing=${faqMissing.join(' | ')}`
    );

    const hasWa = dom.links.some((l) => l.href.includes('8923993526'));
    const hasCopyright = containsNormalized(txt, 'All Rights Reserved by Insoleace');
    rec.record(
      'PARITY-HOME-FOOTER',
      'Home footer copyright & WhatsApp +918923993526 link present',
      hasWa && hasCopyright,
      `whatsapp=${hasWa}, copyright=${hasCopyright}`
    );
  }

  // 3. Products archive routes
  for (const archRoute of ['/products/', '/product-category/foot-orthotic/', '/shop/'].filter(shouldCheck)) {
    const { dom } = await visitAndInspect(archRoute);
    const txt = dom.innerText;
    const ok =
      containsNormalized(txt, '1,999') &&
      containsNormalized(txt, '2,300') &&
      containsNormalized(txt, '2,199') &&
      containsNormalized(txt, '2,500') &&
      containsNormalized(txt, 'EVA') &&
      containsNormalized(txt, 'MCR');
    rec.record(
      `PARITY-ARCHIVE-${archRoute}`,
      `Archive ${archRoute} shows both EVA (₹1,999/₹2,300) and MCR (₹2,199/₹2,500)`,
      ok
    );
  }

  // 4. EVA & MCR PDPs
  const pdps = [snapshot.products.eva, snapshot.products.mcr];
  for (const prod of pdps) {
    if (!shouldCheck(prod.route)) continue;
    await visitAndInspect(prod.route);

    // Inspect interactive PDP size & colour selectors BEFORE opening Size Guide modal/tabs
    const controlCheck = await page.evaluate((isMcr) => {
      const root = document.querySelector('main') || document.body;
      const labels = [];

      for (const sel of Array.from(root.querySelectorAll('select'))) {
        if (sel.closest('table') || sel.closest('[role="dialog"]') || sel.disabled) continue;
        for (const opt of Array.from(sel.options)) {
          if (opt.disabled) continue;
          const t = (opt.text || opt.value || '').replace(/\s+/g, ' ').trim();
          if (t && t.length <= 50) labels.push(t);
        }
      }

      for (const el of Array.from(
        root.querySelectorAll('button, [role="radio"], [role="option"], input[type="radio"], label')
      )) {
        if (el.closest('table') || el.closest('[role="dialog"]')) continue;
        if (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) {
          if (el.disabled) continue;
        }
        if (el.getAttribute('aria-disabled') === 'true') continue;
        if (el instanceof HTMLLabelElement) {
          const nestedRadio = el.querySelector('input[type="radio"]:not([disabled])');
          const forId = el.getAttribute('for');
          const targetEl = forId ? document.getElementById(forId) : null;
          const targetsRadio =
            targetEl instanceof HTMLInputElement && targetEl.type === 'radio' && !targetEl.disabled;
          if (!nestedRadio && !targetsRadio) continue;
        }
        const raw =
          el.innerText ||
          el.textContent ||
          el.getAttribute('aria-label') ||
          (el instanceof HTMLInputElement ? el.value : '') ||
          '';
        const t = raw.replace(/\s+/g, ' ').trim();
        if (t && t.length <= 50) labels.push(t);
      }

      const expectedSizes = Array.from({ length: 10 }, (_, idx) => `UK ${idx + 3}`);
      const missingControlSizes = expectedSizes.filter((sz) => {
        const re = new RegExp(`\\b${sz.replace(/\s+/, '\\s*')}\\b`, 'i');
        return !labels.some((lbl) => re.test(lbl));
      });

      const expectedColours = isMcr ? ['Black', 'Brown'] : [];
      const missingControlColours = expectedColours.filter((col) => {
        const re = new RegExp(`\\b${col}\\b`, 'i');
        return !labels.some((lbl) => re.test(lbl));
      });

      return { missingControlSizes, missingControlColours };
    }, prod.slug.includes('mcr'));

    // Gather text across potential tabs (Description, Additional info, Size Guide, Reviews, FAQs)
    let combinedText = (await page.evaluate(() => document.body.innerText)) || '';
    for (const tabRegex of [/additional/i, /spec/i, /size\s*guide/i, /review/i, /faq/i, /description/i]) {
      const clicked = await tryActivateTabOrModal(page, tabRegex);
      if (clicked) {
        const t = (await page.evaluate(() => document.body.innerText)) || '';
        combinedText += `\n${t}`;
        // Close modal if Size Guide opened as a dialog
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(80);
      }
    }

    const sizesMissing = Array.from({ length: 10 }, (_, idx) => `UK ${idx + 3}`).filter(
      (sz) => !containsNormalized(combinedText, sz)
    );
    const layersMissing = prod.layers.filter((l) => !containsNormalized(combinedText, l));
    const specsMissing = prod.specRows
      .filter(([k, v]) => !containsNormalized(combinedText, k) || !containsNormalized(combinedText, v))
      .map(([k]) => k);
    const faqsMissing = prod.faqs.filter((q) => !containsNormalized(combinedText, q));
    const sizeGuideMissing = SIZE_GUIDE_CHART.filter(
      (r) =>
        !containsNormalized(combinedText, r.cm) ||
        !containsNormalized(combinedText, r.eu)
    ).map((r) => `UK ${r.uk}`);

    const hasColours =
      prod.slug.includes('mcr')
        ? containsNormalized(combinedText, 'Black') && containsNormalized(combinedText, 'Brown')
        : true;
    const hasReviews =
      prod.reviews.length === 0
        ? true
        : prod.reviews.every((r) => containsNormalized(combinedText, r.reviewer));

    const pdpOk =
      containsNormalized(combinedText, prod.name) &&
      containsNormalized(combinedText, prod.formattedPrice.replace('₹', '')) &&
      containsNormalized(combinedText, prod.formattedRegularPrice.replace('₹', '')) &&
      containsNormalized(combinedText, 'Unisex') &&
      hasColours &&
      hasReviews &&
      sizesMissing.length === 0 &&
      controlCheck.missingControlSizes.length === 0 &&
      controlCheck.missingControlColours.length === 0 &&
      layersMissing.length === 0 &&
      specsMissing.length === 0 &&
      faqsMissing.length === 0 &&
      sizeGuideMissing.length === 0;

    rec.record(
      `PARITY-PDP-${prod.id}`,
      `PDP ${prod.route} preserves title, prices, attributes, ${prod.layers.length} layers, 7 specs, Size Guide, ${prod.faqs.length} FAQs${prod.reviews.length ? ', 3 WC reviews' : ''}`,
      pdpOk,
      `sizesMissing=[${sizesMissing.join(',')}], controlSizesMissing=[${controlCheck.missingControlSizes.join(',')}], controlColoursMissing=[${controlCheck.missingControlColours.join(',')}], layersMissing=[${layersMissing.join(',')}], specsMissing=[${specsMissing.join(',')}], faqsMissing=[${faqsMissing.join(',')}], sizeGuideMissing=[${sizeGuideMissing.join(',')}], colours=${hasColours}, reviews=${hasReviews}`
    );
  }

  // 5. All 7 Medical Condition pages
  for (const cond of snapshot.conditions) {
    if (!shouldCheck(cond.route)) continue;
    const { dom } = await visitAndInspect(cond.route);
    const txt = dom.innerText;
    const missingTerms = cond.keyTerms.filter((k) => !containsNormalized(txt, k));
    const missingFaqs = cond.faqs.filter((q) => !containsNormalized(txt, q));
    const missingTable = checkComparisonTable(txt);
    const forbiddenFound = [
      ...(cond.forbidTerms || []).filter((f) => containsNormalized(txt, f)),
      ...(cond.forbidRegexes || []).filter((re) => re.test(txt)).map((re) => re.source),
    ];
    const requiredMissing = (cond.requireTerms || []).filter((r) => !containsNormalized(txt, r));

    const faqDomCount = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body;
      const collect = (els) => {
        const seen = new Set();
        for (const el of Array.from(els)) {
          if (el.closest('table') || el.closest('[role="dialog"]')) continue;
          const q = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          if (q.includes('?') && q.length > 14 && q.length < 180) {
            seen.add(q.toLowerCase());
          }
        }
        return seen;
      };
      const interactive = collect(
        main.querySelectorAll('button[aria-expanded], [role="button"][aria-expanded], details > summary')
      );
      if (interactive.size > 0) return interactive.size;
      return collect(main.querySelectorAll('button, summary, [role="button"], h3, h4')).size;
    });

    const ok =
      missingTerms.length === 0 &&
      missingFaqs.length === 0 &&
      missingTable.length === 0 &&
      forbiddenFound.length === 0 &&
      requiredMissing.length === 0 &&
      dom.royalLinksCount === 0;

    rec.record(
      `PARITY-CONDITION-${cond.route}`,
      `Condition ${cond.route} preserves copy, ${cond.expectedFaqCount} FAQs, 13-row table & defect fixes`,
      ok,
      `missingTerms=[${missingTerms.join(',')}], missingFaqs=[${missingFaqs.join(',')}], tableMissing=[${missingTable.join(',')}], forbidden=[${forbiddenFound.join(',')}], requiredMissing=[${requiredMissing.join(',')}]`
    );

    rec.record(
      `PARITY-CONDITION-FAQ-COUNT-${cond.route}`,
      `Condition ${cond.route} renders exact FAQ count (${cond.expectedFaqCount})`,
      missingFaqs.length === 0 && faqDomCount === cond.expectedFaqCount,
      `domFaqCount=${faqDomCount}, expected=${cond.expectedFaqCount}, missingFaqs=[${missingFaqs.join(',')}]`
    );

    rec.record(
      `PARITY-CONDITION-NO-ROYAL-${cond.route}`,
      `Condition ${cond.route} has zero royal-elementor-addons or mislinked Download Table links`,
      dom.royalLinksCount === 0 && dom.mislinkedDownloadCount === 0,
      `royal=${dom.royalLinksCount}, mislinkedDownload=${dom.mislinkedDownloadCount}`
    );
  }

  // 6. About Us
  if (shouldCheck('/about-us/')) {
    const { dom } = await visitAndInspect('/about-us/');
    const txt = dom.innerText;
    const missing = [
      ...snapshot.about.counters,
      ...snapshot.about.badges,
      ...snapshot.about.threeLayer,
      ...snapshot.about.insolesAcrostic,
      ...snapshot.about.requireTerms,
    ].filter((x) => !containsNormalized(txt, x));
    const forbidden = [
      ...snapshot.about.forbidTerms.filter((x) => containsNormalized(txt, x)),
      ...(snapshot.about.forbidRegexes || []).filter((re) => re.test(txt)).map((re) => re.source),
    ];
    rec.record(
      'PARITY-ABOUT',
      'About Us preserves 100%/24/7, 3 badges, 3-Layer Tech, I-N-S-O-L-E & typo fixes',
      missing.length === 0 && forbidden.length === 0,
      `missing=[${missing.join(',')}], forbidden=[${forbidden.join(',')}]`
    );

    const aboutHeroOk =
      containsNormalized(txt, 'About InsoleAce') &&
      containsNormalized(txt, 'Our Mission') &&
      snapshot.about.badges.every((b) => containsNormalized(txt, b));
    rec.record(
      'PARITY-ABOUT-HERO',
      'About Us hero, Our Mission & 3 badges (Structural Support fixed) present',
      aboutHeroOk
    );

    const about3LayerOk =
      containsNormalized(txt, 'Three Layer Technology Used') &&
      snapshot.about.threeLayer.every((l) => containsNormalized(txt, l)) &&
      containsNormalized(txt, 'heel');
    rec.record(
      'PARITY-ABOUT-3LAYER',
      'About Us Three-Layer Technology section (EVA, PP Shell, Antimicrobial MCR) & heel fix present',
      about3LayerOk
    );

    const aboutInsoleOk =
      containsNormalized(txt, 'Medical-Grade Orthotic Insole Features') &&
      snapshot.about.insolesAcrostic.every((f) => containsNormalized(txt, f));
    rec.record(
      'PARITY-ABOUT-INSOLE',
      'About Us I-N-S-O-L-E 6-letter acrostic features render completely',
      aboutInsoleOk
    );

    const aboutCountersOk =
      snapshot.about.counters.every((c) => containsNormalized(txt, c)) &&
      !/\b10\s*%/.test(txt);
    rec.record(
      'PARITY-ABOUT-COUNTERS',
      'About Us counters settle at 100%/24/7 and never stall at 10%',
      aboutCountersOk
    );

    const aboutTypoOk =
      snapshot.about.requireTerms.every((r) => containsNormalized(txt, r)) &&
      forbidden.length === 0;
    rec.record(
      'PARITY-ABOUT-TYPO-FIX',
      'About Us copy is free of hells/Structual typos',
      aboutTypoOk,
      `forbidden=[${forbidden.join(',')}]`
    );
  }

  // 7. Contact Us
  if (shouldCheck('/contact-us/')) {
    const { dom } = await visitAndInspect('/contact-us/');
    const txt = dom.innerText;
    const hasPhone = snapshot.contact.phoneVariants.some((p) => containsNormalized(txt, p));
    const missingAddr = snapshot.contact.addressParts.filter((a) => !containsNormalized(txt, a));
    const hasEmail = containsNormalized(txt, snapshot.contact.email);
    const hasSla = containsNormalized(txt, snapshot.contact.sla);
    rec.record(
      'PARITY-CONTACT',
      'Contact Us preserves info@insoleace.com, +91-8923993526, Meerut address & 24h SLA',
      hasPhone && hasEmail && hasSla && missingAddr.length === 0,
      `phone=${hasPhone}, email=${hasEmail}, sla=${hasSla}, missingAddr=[${missingAddr.join(',')}]`
    );

    const hasMailto = dom.links.some((l) => l.href.toLowerCase().startsWith('mailto:info@insoleace.com'));
    const hasTel = dom.links.some((l) => l.href.toLowerCase().startsWith('tel:') && l.href.includes('8923993526'));
    const hasWa = dom.links.some((l) => l.href.includes('8923993526') && /wa\.me|whatsapp/i.test(l.href));
    rec.record(
      'PARITY-CONTACT-LINKS',
      'Contact Us includes mailto:info@insoleace.com, tel:+918923993526 & WhatsApp links',
      hasMailto && hasTel && hasWa,
      `mailto=${hasMailto}, tel=${hasTel}, whatsapp=${hasWa}`
    );

    const mapOk = await page.evaluate(() => {
      const iframe = document.querySelector('iframe[src*="maps.google"], iframe[src*="google.com/maps"], iframe[title*="map" i]');
      if (iframe) return true;
      const t = document.body.innerText;
      return /meerut/i.test(t) && /250002/i.test(t) && /map|directions|location/i.test(t);
    });
    rec.record('PARITY-CONTACT-MAP', 'Contact Us renders Meerut map embed or fallback location card', mapOk);
  }

  // 8. Privacy Policy & Terms and Conditions
  if (shouldCheck('/privacy-policy/')) {
    const { dom } = await visitAndInspect('/privacy-policy/');
    const txt = dom.innerText;
    const missing = snapshot.privacy.sections.filter((s) => !containsNormalized(txt, s));
    const hasEmail = containsNormalized(txt, snapshot.privacy.email);
    rec.record(
      'PARITY-PRIVACY',
      'Privacy Policy preserves all 8 numbered sections + info@insoleace.com',
      missing.length === 0 && hasEmail,
      `missing=[${missing.join(',')}], email=${hasEmail}`
    );

    const normTxt = normalizeText(txt).toLowerCase();
    const indices = snapshot.privacy.sections.map((s) => normTxt.indexOf(normalizeText(s).toLowerCase()));
    const strictOrder = indices.every((idx, i) => idx >= 0 && (i === 0 || idx > indices[i - 1]));
    rec.record('PARITY-PRIVACY-ORDER', 'Privacy Policy sections 1..8 appear in strict ascending order', strictOrder);

    const hasMailto = dom.links.some((l) => l.href.toLowerCase().startsWith('mailto:info@insoleace.com'));
    rec.record('PARITY-PRIVACY-MAILTO', 'Privacy Policy includes clickable mailto:info@insoleace.com link', hasMailto);
  }

  if (shouldCheck('/terms-and-conditions/')) {
    const { dom } = await visitAndInspect('/terms-and-conditions/');
    const txt = dom.innerText;
    const missingSec = snapshot.terms.sections.filter((s) => !containsNormalized(txt, s));
    const missingAnchors = snapshot.terms.anchors.filter((a) => !containsNormalized(txt, a));
    rec.record(
      'PARITY-TERMS',
      'Terms & Conditions preserves 8 sections, 7-day exchange only, no refunds, Ananta Badil, India',
      missingSec.length === 0 && missingAnchors.length === 0,
      `missingSec=[${missingSec.join(',')}], missingAnchors=[${missingAnchors.join(',')}]`
    );

    const normTxt = normalizeText(txt).toLowerCase();
    const indices = snapshot.terms.sections.map((s) => normTxt.indexOf(normalizeText(s).toLowerCase()));
    const strictOrder = indices.every((idx, i) => idx >= 0 && (i === 0 || idx > indices[i - 1]));
    rec.record('PARITY-TERMS-ORDER', 'Terms & Conditions sections 1..8 appear in strict ascending order', strictOrder);

    const noFalseRefund = !/money back|full refund/i.test(txt) && containsNormalized(txt, 'returns and refunds are not available');
    rec.record('PARITY-TERMS-NO-REFUND-PROMISE', 'Terms contain no false money-back/full-refund promise', noFalseRefund);

    const exchangeAnchors = [
      '5. Exchange & Return Policy',
      '7-day hassle-free exchange policy',
      'Size-related issues',
      'unused',
      'original packaging',
      'returns and refunds are not available',
    ];
    const missingExchange = exchangeAnchors.filter((a) => !containsNormalized(txt, a));
    rec.record(
      'PARITY-TERMS-EXCHANGE',
      'Terms §5 7-day exchange-only & no-refunds clause preserved verbatim',
      missingExchange.length === 0,
      `missing=[${missingExchange.join(',')}]`
    );
  }

  // 9. Blogs index, 12 active categories, and all 48 blog post slugs/titles
  if (shouldCheck('/blogs/')) {
    const { dom } = await visitAndInspect('/blogs/');
    let blogsCombinedText = dom.innerText;
    const missingCats = snapshot.blogs.activeCategories.filter(
      (c) => !containsNormalized(blogsCombinedText, c.name)
    );
    rec.record(
      'PARITY-BLOG-CATEGORIES',
      'Blogs page lists all 12 active categories',
      missingCats.length === 0,
      `missing=[${missingCats.map((c) => c.name).join(', ')}]`
    );

    // Check pagination pages /blogs/page/2/..6/ if present, and verify all 48 posts resolve cleanly
    const featuredSlugs = new Set([
      'shoe-sole-flats-sandals-work-shoes',
      'eva-vs-mcr-insoles-the-complete-material-comparison-to-help-you-choose',
      ...snapshot.blogs.posts.slice(0, 3).map((p) => p.slug),
    ]);
    const failedPosts = [];
    const failedRichRender = [];
    for (const post of snapshot.blogs.posts) {
      const slugRoute = `/blogs/${post.slug}/`;
      const res = await page.goto(session.urlFor(slugRoute), { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForFunction(
        () => {
          const m = document.querySelector('main');
          return (m ? m.innerText : document.body?.innerText || '').trim().length > 10;
        },
        { timeout: 2000 }
      ).catch(() => {});
      if (featuredSlugs.has(post.slug)) {
        await scrollSweepLight(page);
      } else {
        await page.waitForTimeout(40);
      }
      const status = res ? res.status() : 0;
      const postDom = await inspectPageDom(page, snapshot);
      const titlePresent = containsNormalized(postDom.innerText, post.title);
      const bodyWordsPresent = !post.bodyWords || post.bodyWords.length < 15 || containsNormalized(postDom.innerText, post.bodyWords);
      const bodyPresent = postDom.textLength > 150 && !postDom.is404Text && bodyWordsPresent;
      const noRawEntities = postDom.rawEntities.length === 0;
      if (status !== 200 || !titlePresent || !bodyPresent || !noRawEntities) {
        failedPosts.push(`${post.slug}(status=${status},title=${titlePresent},body=${bodyPresent},words=${bodyWordsPresent})`);
      }
      if (featuredSlugs.has(post.slug)) {
        const richOk =
          status === 200 &&
          postDom.hasMainHeading &&
          postDom.mainParagraphCount >= 3 &&
          postDom.textLength >= 600 &&
          postDom.brokenImgCount === 0 &&
          noRawEntities;
        if (!richOk) {
          failedRichRender.push(
            `${post.slug}(h=${postDom.hasMainHeading},p=${postDom.mainParagraphCount},len=${postDom.textLength},brokenImg=${postDom.brokenImgCount})`
          );
        }
      }
    }
    rec.record(
      'PARITY-BLOG-48-POSTS',
      `All ${snapshot.blogs.totalCount} blog posts resolve with decoded title & non-empty article body`,
      failedPosts.length === 0,
      failedPosts.length ? `failed(${failedPosts.length}): ${failedPosts.slice(0, 8).join('; ')}` : '48/48 OK'
    );
    rec.record(
      'PARITY-BLOG-ARTICLE-RENDER',
      'Featured & sampled /blogs/:slug/ articles render full headings, paragraphs (>=3) & loaded images',
      failedRichRender.length === 0,
      failedRichRender.length ? `failed: ${failedRichRender.join('; ')}` : `${featuredSlugs.size}/${featuredSlugs.size} OK`
    );
  }

  await page.close();
  const s = rec.summary();
  return { name: 'parity', ...s };
}

async function runStandalone() {
  const args = parseCliArgs();
  const mode = args.url ? 'url' : 'dist';
  const distDir = args.dist || path.resolve(process.cwd(), 'dist');
  const outDir = args.out || path.resolve(process.cwd(), 'tests', 'e2e', 'reports');
  ensureDir(outDir);

  const snapshot = loadSnapshot(args.snapshot);
  const { browser } = await launchBrowser({ outDir, headed: args.headed });
  let exitCode = 1;

  try {
    const session = await createSession({
      browser,
      mode,
      distDir,
      baseUrl: args.url,
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    });

    const result = await runContentParity({
      session,
      snapshot,
      routeFilter: args.route,
    });

    const outReport = {
      timestamp: new Date().toISOString(),
      mode,
      target: mode === 'url' ? args.url : path.resolve(distDir),
      snapshotDir: snapshot.snapshotDir,
      result,
      audit: {
        consoleErrors: session.audit.consoleErrors,
        pageErrors: session.audit.pageErrors,
        localHttpErrors: session.audit.localHttpErrors,
        forbiddenExternal: session.audit.forbiddenExternal,
      },
    };

    fs.writeFileSync(
      path.join(outDir, 'parity_report.json'),
      JSON.stringify(outReport, null, 2),
      'utf8'
    );

    console.log(
      `[tier1_content_parity] ${result.passed}/${result.total} passed, ${result.failed} failed`
    );
    for (const c of result.checks.filter((x) => !x.ok)) {
      console.error(`  FAIL [${c.id}] ${c.title} :: ${c.detail}`);
    }

    await session.close();
    exitCode = result.failed === 0 ? 0 : 1;
  } finally {
    await browser.close();
  }

  process.exit(exitCode);
}

const isMain =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  runStandalone().catch((err) => {
    console.error('[tier1_content_parity] Fatal error:', err);
    process.exit(1);
  });
}
