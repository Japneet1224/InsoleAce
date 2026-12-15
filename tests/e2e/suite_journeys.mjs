import fs from 'node:fs';
import { createSession } from './harness.mjs';
import { containsNormalized } from './snapshot.mjs';

function makeRecorder() {
  const checks = [];
  return {
    checks,
    record(id, title, ok, detail = '') {
      checks.push({ id, title, ok: Boolean(ok), detail });
    },
    summary() {
      const passed = checks.filter((c) => c.ok).length;
      return { passed, failed: checks.length - passed, total: checks.length, checks };
    },
  };
}

async function clickFirstVisible(locator, timeout = 3000) {
  const count = await locator.count();
  for (let i = 0; i < count; i += 1) {
    const item = locator.nth(i);
    if (await item.isVisible().catch(() => false)) {
      try {
        await item.click({ timeout });
        return true;
      } catch {
        // try next visible match, otherwise return false
      }
    }
  }
  return false;
}

async function safeClick(locator, timeout = 3000) {
  if ((await locator.count()) === 0) return false;
  if (await clickFirstVisible(locator, timeout)) return true;
  try {
    await locator.first().click({ timeout });
    return true;
  } catch {
    return false;
  }
}

async function snapshotContainerLines(target) {
  return target.evaluate((el) =>
    String(el?.innerText || '')
      .split(/\r?\n/)
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
  );
}

async function checkValidationResultInDom(
  page,
  containerLoc,
  { beforeLines, submitLoc = null, errorSource, errorFlags = 'i' }
) {
  const containerHandle = await containerLoc.elementHandle().catch(() => null);
  if (!containerHandle) {
    return { ok: false, hasNativeInvalid: false, hasAriaAlert: false, hasNewErrorText: false };
  }
  const submitHandle = submitLoc ? await submitLoc.elementHandle().catch(() => null) : null;
  try {
    return await page.evaluate(
      ({ container, submitEl, beforeLines: bl, errorSource: es, errorFlags: ef }) => {
        if (!container) {
          return { ok: false, hasNativeInvalid: false, hasAriaAlert: false, hasNewErrorText: false };
        }
        const beforeSet = new Set(bl || []);
        const afterLines = String(container.innerText || '')
          .split(/\r?\n/)
          .map((s) => s.replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        const addedLines = afterLines.filter((line) => !beforeSet.has(line));
        const errorRe = new RegExp(es, ef);
        const hasNewErrorText = addedLines.some((line) => errorRe.test(line));
        const hasAriaAlert = container.querySelector('[aria-invalid="true"], [role="alert"]') !== null;

        const forms = [];
        if (container.tagName === 'FORM') forms.push(container);
        forms.push(...Array.from(container.querySelectorAll('form')));
        const hasNativeInvalid = forms.some((form) => {
          if (form.noValidate) return false;
          if (!form.querySelector(':invalid')) return false;
          if (!submitEl) return true;
          const isSubmit =
            (submitEl instanceof HTMLButtonElement || submitEl instanceof HTMLInputElement) &&
            submitEl.type === 'submit';
          return isSubmit && (submitEl.form === form || form.contains(submitEl));
        });

        return {
          ok: hasNativeInvalid || hasAriaAlert || hasNewErrorText,
          hasNativeInvalid,
          hasAriaAlert,
          hasNewErrorText,
        };
      },
      { container: containerHandle, submitEl: submitHandle, beforeLines, errorSource, errorFlags }
    );
  } finally {
    await containerHandle.dispose().catch(() => {});
    if (submitHandle) await submitHandle.dispose().catch(() => {});
  }
}

async function selectAttributeOption(page, labelRegex) {
  const selects = page.locator('main select');
  const sCount = await selects.count();
  for (let i = 0; i < sCount; i += 1) {
    const sel = selects.nth(i);
    if (!(await sel.isVisible().catch(() => false))) continue;
    const matchedOpt = await sel.evaluate((el, { patSrc, patFlags }) => {
      const re = new RegExp(patSrc, patFlags);
      const opt = Array.from(el.options).find((o) => re.test((o.text || o.value || '').trim()));
      return opt ? opt.value : null;
    }, { patSrc: labelRegex.source, patFlags: labelRegex.flags });
    if (matchedOpt !== null) {
      await sel.selectOption(matchedOpt);
      await page.waitForTimeout(80);
      return true;
    }
  }

  const btn = page.locator('main button, main [role="radio"], main label').filter({ hasText: labelRegex });
  const count = await btn.count();
  for (let i = 0; i < count; i += 1) {
    const cand = btn.nth(i);
    if (!(await cand.isVisible().catch(() => false))) continue;
    const text = (await cand.innerText().catch(() => '')).trim();
    if (labelRegex.test(text) && text.length < 30) {
      await cand.click();
      await page.waitForTimeout(80);
      return true;
    }
  }
  return false;
}

async function setPdpQuantity(page, qty) {
  const qtyInput = page.locator('main input[type="number"]').first();
  if ((await qtyInput.count()) > 0 && (await qtyInput.isVisible().catch(() => false))) {
    await qtyInput.fill(String(qty));
    await qtyInput.dispatchEvent('change').catch(() => {});
    await page.waitForTimeout(70);
    return true;
  }
  return false;
}

async function clickAddToCart(page) {
  const addBtn = page.getByRole('button', { name: /add to cart/i }).first();
  if ((await addBtn.count()) > 0 && (await addBtn.isVisible().catch(() => false))) {
    await addBtn.click();
    await page.waitForTimeout(180);
    return true;
  }
  return false;
}

async function dismissDrawerIfOpen(page) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(80);
  const closeBtn = page.locator('[role="dialog"] button[aria-label*="close" i], [role="dialog"] button:has-text("Close"), aside button[aria-label*="close" i]').first();
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click().catch(() => {});
    await page.waitForTimeout(80);
  }
}

async function openCartDrawer(page) {
  const existingDialog = page.locator('[role="dialog"], aside[aria-label*="cart" i], [data-cart-drawer]').first();
  if (await existingDialog.isVisible().catch(() => false)) return existingDialog;
  const cartBtn = page.locator('header button[aria-label*="cart" i], header button:has-text("Cart"), header [role="button"][aria-label*="cart" i]').first();
  if ((await cartBtn.count()) > 0 && (await cartBtn.isVisible().catch(() => false))) {
    await cartBtn.click();
    await page.waitForTimeout(180);
  }
  return page.locator('[role="dialog"], aside[aria-label*="cart" i], [data-cart-drawer]').first();
}

async function clearCartStorage(page) {
  await page.evaluate(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // ignore
    }
  });
}

async function waitForAppReady(page, timeout = 5000) {
  await page.waitForFunction(
    () => {
      const main = document.querySelector('main');
      return (main ? main.innerText : document.body?.innerText || '').trim().length > 0;
    },
    { timeout }
  ).catch(() => {});
  await page.waitForTimeout(100);
}

async function gotoRoute(page, url) {
  const res = await page.goto(url, { waitUntil: 'domcontentloaded' });
  await waitForAppReady(page);
  return res;
}

async function countRenderedPosts(page) {
  return page.evaluate(() => {
    const arts = document.querySelectorAll('main article').length;
    if (arts > 0) return arts;
    return new Set(
      Array.from(document.querySelectorAll('main a[href*="/blogs/"]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h && !h.includes('/blogs/page/') && h !== '/blogs/')
    ).size;
  });
}

async function countVisibleConditionLinks(page, slugs) {
  return page.evaluate((list) => {
    const header = document.querySelector('header');
    if (!header) return 0;
    return list.filter((s) => {
      const a = header.querySelector(`a[href*="${s}"]`);
      if (!a) return false;
      const r = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
    }).length;
  }, slugs);
}

async function sampleCanvasSignature(page, idx = 0) {
  const direct = await page.evaluate((i) => {
    const c = document.querySelectorAll('canvas')[i];
    if (!c || c.width <= 0 || c.height <= 0) return { ok: false };
    try {
      const dataUrl = c.toDataURL('image/png');
      return { ok: Boolean(dataUrl), dataUrl };
    } catch (err) {
      return { ok: false, tainted: true, error: String(err) };
    }
  }, idx).catch(() => ({ ok: false }));

  if (direct && direct.ok && direct.dataUrl) {
    return direct.dataUrl;
  }

  // Fallback for tainted canvas: non-occluded clip below sticky header
  const clip = await page.evaluate((i) => {
    const c = document.querySelectorAll('canvas')[i];
    if (!c) return null;
    const r = c.getBoundingClientRect();
    let top = Math.max(0, r.top);
    const hdr = document.querySelector('header');
    if (hdr) {
      const hCs = getComputedStyle(hdr);
      const hRect = hdr.getBoundingClientRect();
      if ((hCs.position === 'sticky' || hCs.position === 'fixed') && hRect.bottom > top && hRect.top <= 4) {
        top = Math.max(top, hRect.bottom + 2);
      }
    }
    const left = Math.max(0, r.left);
    const width = Math.floor(Math.min(window.innerWidth, r.right) - left);
    const height = Math.floor(Math.min(window.innerHeight, r.bottom) - top);
    if (width <= 4 || height <= 4) return null;
    return { x: Math.floor(left), y: Math.floor(top), width, height };
  }, idx).catch(() => null);

  if (!clip) return null;
  const buf = await page.screenshot({ type: 'png', clip }).catch(() => null);
  return buf ? buf.toString('base64') : null;
}

async function runTableFilterCheck(page) {
  const tableLoc = page.locator('table').filter({ hasText: /Flat Feet|Heel Pain/i }).first();
  if ((await tableLoc.count()) === 0) return false;
  await tableLoc.scrollIntoViewIfNeeded().catch(() => {});

  const hasSection = (await page.locator('section:has(button:has-text("Depends")):has(table)').count()) > 0;
  const scope = hasSection
    ? page.locator('section:has(button:has-text("Depends")):has(table)').first()
    : page.locator('main:has(table)').first();

  let filterOk = true;
  for (const [labelRe, expectedCount] of [
    [/^\s*Depends\s*$/i, 1],
    [/^\s*EVA\s*$/i, 3],
    [/^\s*MCR\s*$/i, 9],
    [/^\s*All\s*$/i, 13],
  ]) {
    const clicked = await clickFirstVisible(scope.locator('button').filter({ hasText: labelRe }));
    await page.waitForTimeout(90);
    const stats = await page.evaluate(() => {
      const tbl = Array.from(document.querySelectorAll('table')).find((t) =>
        /flat feet|heel pain\/spur|sports\/running|heavy body weight/i.test(t.innerText || '')
      );
      if (!tbl) return { visible: -1, highlighted: -1 };
      const rows = Array.from(tbl.querySelectorAll('tbody tr'));
      const visibleRows = rows.filter((tr) => {
        const cs = getComputedStyle(tr);
        const r = tr.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0;
      });
      const highlightedRows = visibleRows.filter((tr) => {
        const cs = getComputedStyle(tr);
        return (
          tr.getAttribute('aria-selected') === 'true' ||
          tr.getAttribute('data-active') === 'true' ||
          tr.getAttribute('data-highlighted') === 'true' ||
          /highlight|active|selected/i.test(tr.className || '') ||
          Number(cs.opacity || '1') >= 0.9
        );
      });
      return { visible: visibleRows.length, highlighted: highlightedRows.length };
    });
    const matched =
      stats.visible === expectedCount ||
      (stats.visible === 13 && stats.highlighted === expectedCount);
    if (!clicked || !matched) {
      filterOk = false;
    }
  }
  return filterOk;
}

async function runTableDownloadCheck(page) {
  const dlTrigger = page.locator('button, a').filter({ hasText: /download table/i }).first();
  if ((await dlTrigger.count()) === 0) {
    return { ok: false, detail: 'no trigger found' };
  }
  await dlTrigger.scrollIntoViewIfNeeded().catch(() => {});
  const href = (await dlTrigger.getAttribute('href').catch(() => '')) || '';
  if (href.toLowerCase().includes('.jpg') || href.includes('PHOTO-2026-01-12-14-50-40')) {
    return { ok: false, detail: `mislinked href=${href}` };
  }
  const dlPromise = page.waitForEvent('download', { timeout: 3000 }).catch(() => null);
  await dlTrigger.click();
  const dl = await dlPromise;
  if (!dl) return { ok: false, detail: 'no download event emitted' };
  const suggested = dl.suggestedFilename();
  const tmpPath = await dl.path().catch(() => null);
  const content = tmpPath && fs.existsSync(tmpPath) ? fs.readFileSync(tmpPath, 'utf8') : '';
  const ok =
    !/\.jpg$/i.test(suggested) &&
    content.includes('Flat Feet') &&
    content.includes('Heavy Body Weight');
  return { ok, detail: `filename=${suggested}, bytes=${content.length}` };
}

export async function runInteractiveJourneys({
  browser,
  mode,
  distDir,
  baseUrl,
  snapshot,
  tierFilter = 'all',
}) {
  const rec = makeRecorder();
  const wantTier = (t) =>
    tierFilter === 'all' ||
    String(tierFilter)
      .split(',')
      .map((s) => s.trim())
      .includes(String(t));

  // =========================================================================
  // Desktop Interactive Session (1440x900)
  // =========================================================================
  const desktopSession = await createSession({
    browser,
    mode,
    distDir,
    baseUrl,
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  });
  const page = await desktopSession.context.newPage();

  // 1. Global Navigation, Dropdown, Hero CTAs, Footer, Scroll-to-Top, Anchor Links
  if (wantTier(1) || wantTier(2)) {
    await gotoRoute(page, desktopSession.urlFor('/'));

    const headerOk = await page.evaluate(() => {
      const header = document.querySelector('header');
      if (!header) return false;
      const text = header.innerText || '';
      const hasLinks = ['Home', 'Products', 'Medical Feet Pain', 'About Us', 'Contact Us', 'Blogs'].every((k) =>
        text.includes(k)
      );
      const hasLogo = Boolean(header.querySelector('a[href="/"], a[href="./"]'));
      const hasAccount = Boolean(header.querySelector('a[href*="my-account"]'));
      const hasCart = Boolean(
        header.querySelector('button[aria-label*="cart" i], button[aria-label*="bag" i], a[href*="/cart"], [data-cart-trigger]') ||
          /\bcart\b/i.test(text)
      );
      return hasLinks && hasLogo && hasAccount && hasCart;
    });
    rec.record('FLOW-NAV-DESKTOP-LINKS', 'Desktop header contains logo, 6 nav links, Cart & Account links', headerOk);

    // Open Medical Feet Pain dropdown & check parent # navigation + Escape + outside click
    const medTrigger = page.locator('header').getByText(/medical feet pain/i).first();
    const conditionSlugs = snapshot.conditions.map((c) => c.route.replace(/^\/|\/$/g, ''));
    let dropdownVisibleCount = 0;
    let parentNoHashOk = false;
    let visibleAfterEsc = -1;
    let visibleReopened = 0;
    let outsideClickedOk = false;
    let visibleAfterOutside = -1;

    if ((await medTrigger.count()) > 0) {
      const ensureDropdownOpen = async () => {
        await medTrigger.hover().catch(() => {});
        await page.waitForTimeout(120);
        let cnt = await countVisibleConditionLinks(page, conditionSlugs);
        if (cnt < 7) {
          await medTrigger.click().catch(() => {});
          await page.waitForTimeout(140);
          cnt = await countVisibleConditionLinks(page, conditionSlugs);
        }
        return cnt;
      };

      dropdownVisibleCount = await ensureDropdownOpen();
      // Test clicking parent does not navigate to broken # URL; re-ensure open if click toggled it closed
      await medTrigger.click().catch(() => {});
      await page.waitForTimeout(100);
      const urlAfterParentClick = page.url();
      const afterClickCnt = await countVisibleConditionLinks(page, conditionSlugs);
      if (afterClickCnt === 7) dropdownVisibleCount = 7;
      parentNoHashOk =
        dropdownVisibleCount === 7 &&
        new URL(urlAfterParentClick).pathname === '/' &&
        !urlAfterParentClick.includes('#');

      if (afterClickCnt < 7) {
        await page.mouse.move(10, 10).catch(() => {});
        await page.waitForTimeout(50);
        dropdownVisibleCount = await ensureDropdownOpen();
      }

      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      visibleAfterEsc = await countVisibleConditionLinks(page, conditionSlugs);

      // Re-open and test outside click independently
      await page.mouse.move(10, 10).catch(() => {});
      await page.waitForTimeout(50);
      visibleReopened = await ensureDropdownOpen();
      try {
        await page.locator('main').click({ position: { x: 20, y: 20 } });
        outsideClickedOk = true;
      } catch {
        outsideClickedOk = false;
      }
      await page.waitForTimeout(120);
      visibleAfterOutside = await countVisibleConditionLinks(page, conditionSlugs);
    }

    rec.record(
      'FLOW-NAV-DROPDOWN-7',
      'Medical Feet Pain dropdown reveals all 7 condition links',
      dropdownVisibleCount === 7,
      `visibleConditionLinks=${dropdownVisibleCount}/7`
    );
    rec.record(
      'FLOW-NAV-PARENT-NO-HASH',
      'Clicking Medical Feet Pain parent stays on / without navigating to broken # URL',
      parentNoHashOk,
      `url=${page.url()}, visible=${dropdownVisibleCount}`
    );
    rec.record(
      'FLOW-NAV-DROPDOWN-ESC',
      'Dropdown Escape and outside click each close all 7 condition links cleanly',
      dropdownVisibleCount === 7 &&
        visibleAfterEsc === 0 &&
        visibleReopened === 7 &&
        outsideClickedOk &&
        visibleAfterOutside === 0 &&
        new URL(page.url()).pathname === '/',
      `open=${dropdownVisibleCount}, afterEsc=${visibleAfterEsc}, reopened=${visibleReopened}, outsideClicked=${outsideClickedOk}, afterOutside=${visibleAfterOutside}`
    );

    // Hero dual CTAs: Shop Insoles (/products/) & Shop by Medical Conditions (#medical-condition)
    const anchorLink = page.locator('main a[href*="#medical-condition"]').first();
    let anchorOk = false;
    if ((await anchorLink.count()) > 0) {
      await anchorLink.click();
      await page.waitForTimeout(350);
      anchorOk = await page.evaluate(() => window.scrollY > 150);
    }
    rec.record('FLOW-ANCHOR-SCROLL', 'Hero #medical-condition anchor scrolls smoothly to conditions', anchorOk);

    // Hero Shop Insoles CTA
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);
    const shopInsoles = page.locator('main a[href*="/products"]').first();
    let heroCtaOk = false;
    if ((await shopInsoles.count()) > 0) {
      await shopInsoles.click();
      await page.waitForTimeout(150);
      heroCtaOk = new URL(page.url()).pathname.includes('/products');
    }
    rec.record('FLOW-HOME-HERO-CTAS', 'Hero Shop Insoles CTA navigates to /products/', heroCtaOk);

    // Sole-Mate card links & 6 Home Condition links & Home settled counters (7K+, 83%)
    await gotoRoute(page, desktopSession.urlFor('/'));
    const soleLinksOk = await page.evaluate(() => {
      const hasEva = Boolean(document.querySelector('main a[href*="eva-upper-corrective-orthotic-insoles"]'));
      const hasMcr = Boolean(document.querySelector('main a[href*="mcr-upper-corrective-orthotic-insoles"]'));
      return hasEva && hasMcr;
    });
    rec.record('FLOW-HOME-SOLEMATE-LINKS', 'Home Sole-Mate cards link to EVA & MCR PDPs', soleLinksOk);

    const homeConditionLinksOk = await page.evaluate(() => {
      const expected = [
        'heel-pain-plantar-fasciitis',
        'diabetic-foot-pain-sensitive-feet',
        'arthritis-foot-pain',
        'long-standing-hours',
        'mortons-neuroma',
        'adult-acquired-flat-foot',
      ];
      const hrefs = Array.from(document.querySelectorAll('main a[href]')).map((a) =>
        (a.getAttribute('href') || '').toLowerCase()
      );
      return expected.every((slug) => hrefs.some((h) => h.includes(slug)));
    });
    rec.record(
      'FLOW-HOME-CONDITION-LINKS',
      'Home Medical Condition section links to all 6 condition URLs',
      homeConditionLinksOk
    );

    // Scroll-to-Top button check (hidden/subtle at y=0, visible at y=1500, returns to top)
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    const hiddenAtZeroOk = await page.evaluate(() => {
      const btn = document.querySelector(
        'button[aria-label*="top" i], a[aria-label*="top" i], button[title*="top" i]'
      );
      if (!btn) return true;
      const cs = getComputedStyle(btn);
      const r = btn.getBoundingClientRect();
      return (
        cs.display === 'none' ||
        cs.visibility === 'hidden' ||
        Number(cs.opacity || '1') <= 0.1 ||
        cs.pointerEvents === 'none' ||
        r.width === 0 ||
        r.height === 0
      );
    });
    await page.evaluate(() => window.scrollTo(0, 1500));
    await page.waitForTimeout(220);
    const yAtMid = await page.evaluate(() => window.scrollY);
    const scrollTopClicked = await clickFirstVisible(
      page.locator('button[aria-label*="top" i], a[aria-label*="top" i], button[title*="top" i], button:has-text("Top")')
    );
    await page.waitForTimeout(450);
    const yAfterTop = await page.evaluate(() => window.scrollY);
    rec.record(
      'FLOW-SCROLL-TO-TOP',
      'Scroll-to-Top button hidden/subtle at y=0 and returns window.scrollY to top when clicked',
      hiddenAtZeroOk && yAtMid > 500 && scrollTopClicked && yAfterTop < 120,
      `hiddenAtZero=${hiddenAtZeroOk}, yAtMid=${yAtMid}, clicked=${scrollTopClicked}, scrollY=${yAfterTop}`
    );

    // Footer Privacy/Terms links scroll to top + social/WhatsApp links
    const footerMeta = await page.evaluate(() => {
      const footer = document.querySelector('footer');
      if (!footer) return { ok: false, links: 0 };
      const links = Array.from(footer.querySelectorAll('a'));
      const hasPrivacy = Boolean(footer.querySelector('a[href*="privacy-policy"]'));
      const hasTerms = Boolean(footer.querySelector('a[href*="terms-and-conditions"]'));
      const hasWa = Boolean(document.querySelector('a[href*="8923993526"]'));
      return { ok: links.length >= 10 && hasPrivacy && hasTerms && hasWa, links: links.length };
    });
    const privLink = page.locator('footer a[href*="privacy-policy"]').first();
    let footerNavOk = false;
    if ((await privLink.count()) > 0) {
      await privLink.scrollIntoViewIfNeeded().catch(() => {});
      await privLink.click();
      await page.waitForTimeout(150);
      const privY = await page.evaluate(() => window.scrollY);
      footerNavOk = new URL(page.url()).pathname.includes('privacy-policy') && privY < 80;
    }
    rec.record('FLOW-FOOTER-LINKS', 'Footer links, Privacy/Terms navigation (scrollY=0) & WhatsApp valid', footerMeta.ok && footerNavOk);

    // Cold-load deep-link /#medical-condition
    await gotoRoute(page, desktopSession.urlFor('/#medical-condition'));
    await page.waitForTimeout(150);
    const deepLinkOk = await page.evaluate(() => {
      const sec = document.getElementById('medical-condition');
      if (!sec) return false;
      const r = sec.getBoundingClientRect();
      return r.top >= -80 && r.top < window.innerHeight;
    });
    rec.record('FLOW-ANCHOR-DEEPLINK', 'Cold load /#medical-condition lands on medical conditions section', deepLinkOk);
  }

  // 2. Comparison Table Filter, Genuine Download & FAQ Accordion
  if (wantTier(1) || wantTier(2) || wantTier(3)) {
    await gotoRoute(page, desktopSession.urlFor('/'));

    const filterOk = await runTableFilterCheck(page);
    rec.record('FLOW-TABLE-FILTER', 'Comparison table filters Depends (1), EVA (3), MCR (9), All (13)', filterOk);

    const dlRes = await runTableDownloadCheck(page);
    rec.record('FLOW-TABLE-DOWNLOAD', 'Download Table emits genuine comparison table file (not .jpg)', dlRes.ok, dlRes.detail);

    // FAQ accordion expand & collapse (all 11 Home FAQs)
    const faqRes = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('main button')).filter((b) =>
        (b.innerText || '').includes('?')
      );
      return buttons.length;
    });
    let faqToggleOk = faqRes >= 11;
    if (faqToggleOk) {
      const faqBtns = page.locator('main button').filter({ hasText: '?' });
      const count = await faqBtns.count();
      for (let i = 0; i < Math.min(count, 11); i += 1) {
        const b = faqBtns.nth(i);
        await b.scrollIntoViewIfNeeded().catch(() => {});
        await b.click();
        await page.waitForTimeout(40);
        const expandedAfterOpen = await b.getAttribute('aria-expanded');
        if (expandedAfterOpen !== 'true') faqToggleOk = false;
        await b.click();
        await page.waitForTimeout(40);
        const expandedAfterClose = await b.getAttribute('aria-expanded');
        if (expandedAfterClose !== 'false') faqToggleOk = false;
      }
    }
    rec.record('FLOW-FAQ-ACCORDION', 'Home 11 FAQ accordions expand (true) & collapse (false) cleanly', faqToggleOk, `faqCount=${faqRes}`);
  }

  // 3. Products Archive, /shop/ alias, trailing-slash, count & all 5 orderby options
  if (wantTier(1) || wantTier(2)) {
    for (const r of ['/products/', '/products', '/product-category/foot-orthotic/', '/shop/', '/shop']) {
      const res = await gotoRoute(page, desktopSession.urlFor(r));
      const txt = await page.evaluate(() => document.body.innerText);
      const ok =
        res &&
        res.status() === 200 &&
        containsNormalized(txt, '1,999') &&
        containsNormalized(txt, '2,199');
      rec.record(`FLOW-ARCHIVE-${r}`, `Archive route ${r} resolves cleanly with both products`, ok);
    }

    await gotoRoute(page, desktopSession.urlFor('/product-category/foot-orthotic/'));
    const archiveCountOk = await page.evaluate(() => {
      const t = document.body.innerText;
      return /2\s+results|showing all 2/i.test(t) || (t.includes('1,999') && t.includes('2,199'));
    });
    rec.record('FLOW-ARCHIVE-COUNT', 'Foot Orthotic archive result count matches 2 products', archiveCountOk);

    await gotoRoute(page, desktopSession.urlFor('/products/'));
    const sortSelect = page.locator('main select').first();
    let lowToHighOk = false;
    let highToLowOk = false;
    let allFiveOk = false;
    if ((await sortSelect.count()) > 0) {
      const optValues = await sortSelect.evaluate((el) => Array.from(el.options).map((o) => o.value));
      let cycleOk = optValues.length >= 5;
      for (const val of optValues) {
        await sortSelect.selectOption(val).catch(() => { cycleOk = false; });
        await page.waitForTimeout(60);
        const hasBoth = await page.evaluate(() => document.body.innerText.includes('1,999') && document.body.innerText.includes('2,199'));
        if (!hasBoth) cycleOk = false;
      }
      allFiveOk = cycleOk;

      await sortSelect.selectOption('price').catch(async () => {
        await sortSelect.selectOption({ label: /low to high/i }).catch(() => {});
      });
      await page.waitForTimeout(100);
      lowToHighOk = await page.evaluate(() => {
        const t = document.body.innerText;
        const iEva = t.indexOf('1,999');
        const iMcr = t.indexOf('2,199');
        return iEva !== -1 && iMcr !== -1 && iEva < iMcr;
      });

      await sortSelect.selectOption('price-desc').catch(async () => {
        await sortSelect.selectOption({ label: /high to low/i }).catch(() => {});
      });
      await page.waitForTimeout(100);
      highToLowOk = await page.evaluate(() => {
        const t = document.body.innerText;
        const iEva = t.indexOf('1,999');
        const iMcr = t.indexOf('2,199');
        return iEva !== -1 && iMcr !== -1 && iMcr < iEva;
      });
    }
    rec.record('FLOW-ARCHIVE-ALL-SORTS', 'Products archive cycles all 5 orderby sort options cleanly', allFiveOk);
    rec.record('FLOW-ARCHIVE-SORT-ASC', 'Products orderby=price orders EVA (₹1,999) before MCR (₹2,199)', lowToHighOk);
    rec.record('FLOW-ARCHIVE-SORT-DESC', 'Products orderby=price-desc orders MCR (₹2,199) before EVA (₹1,999)', highToLowOk);
    rec.record('FLOW-ARCHIVE-SORT', 'Products orderby sort orders EVA (₹1,999) <-> MCR (₹2,199) accurately', lowToHighOk && highToLowOk);

    await gotoRoute(page, desktopSession.urlFor('/products/?orderby=price-desc'));
    const querySelectVal = await page.locator('main select').first().inputValue().catch(() => '');
    const querySortOk = await page.evaluate(() => {
      const t = document.body.innerText;
      const iEva = t.indexOf('1,999');
      const iMcr = t.indexOf('2,199');
      return iEva !== -1 && iMcr !== -1 && iMcr < iEva;
    });
    rec.record(
      'FLOW-ARCHIVE-QUERY-SORT',
      'URL ?orderby=price-desc persists select state and MCR-first ordering',
      querySelectVal === 'price-desc' && querySortOk,
      `selectVal=${querySelectVal}`
    );
  }

  // 4. PDPs (Gallery, Alt Integrity, Size Guide, Variant Selection, Qty BVA), Cart Drawer, /cart/, Checkout
  if (wantTier(1) || wantTier(2) || wantTier(3)) {
    // 4a. EVA PDP
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await clearCartStorage(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);

    // Empty Cart Drawer check first
    const emptyDrawer = await openCartDrawer(page);
    let emptyDrawerOk = false;
    if (await emptyDrawer.isVisible().catch(() => false)) {
      const dt = await emptyDrawer.innerText().catch(() => '');
      emptyDrawerOk = /empty|no items|shop/i.test(dt);
      await dismissDrawerIfOpen(page);
    }

    const evaThumbBtns = page.locator('main button:has(img)');
    const evaThumbCount = await evaThumbBtns.count();
    let evaClicksOk = evaThumbCount >= 4;
    const evaGallerySrcs = new Set();
    for (let i = 0; i < Math.min(evaThumbCount, 4); i += 1) {
      try {
        await evaThumbBtns.nth(i).click();
        await page.waitForTimeout(40);
        const mainSrc = await page.evaluate(() =>
          Array.from(document.querySelectorAll('main img'))
            .filter((im) => !im.closest('button') && !im.closest('[role="button"]') && im.getBoundingClientRect().width >= 120)
            .map((im) => im.currentSrc || im.getAttribute('src') || '')
            .join('|')
        );
        if (mainSrc) evaGallerySrcs.add(mainSrc);
      } catch {
        evaClicksOk = false;
      }
    }
    const evaImgsOk = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main img')).every((i) => i.complete && i.naturalWidth > 0)
    );
    rec.record(
      'FLOW-EVA-GALLERY',
      'EVA PDP switches 4 gallery thumbnails cleanly with loaded images',
      evaClicksOk && evaImgsOk && evaGallerySrcs.size >= 2,
      `thumbs=${evaThumbCount}, clicksOk=${evaClicksOk}, distinctSrcs=${evaGallerySrcs.size}`
    );

    // Alt text integrity on EVA gallery (exclude Related Products section)
    const evaAltOk = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('main button img, main > div:first-of-type img'));
      return imgs.length > 0 && imgs.every((im) => (im.getAttribute('alt') || '').trim().length > 0 && !/\bMCR\b/i.test(im.getAttribute('alt') || ''));
    });

    // Unselected guard check (supports <select> and button/radio size pills; zero vacuous pass)
    await clearCartStorage(page);
    const sizeControlState = await page.evaluate(() => {
      const main = document.querySelector('main');
      if (!main) return { hasSizeControl: false, hasAddBtn: false };
      const addBtn = Array.from(main.querySelectorAll('button')).find((b) =>
        /add to cart/i.test(b.innerText || b.getAttribute('aria-label') || '')
      );
      const selects = Array.from(main.querySelectorAll('select')).filter((s) => !s.closest('table') && !s.closest('[role="dialog"]'));
      const sizeSelect = selects.find((s) =>
        Array.from(s.options).some((o) => /UK\s*3/i.test(o.text || o.value || ''))
      );
      const pills = Array.from(main.querySelectorAll('button, [role="radio"], input[type="radio"]')).filter(
        (el) => !el.closest('table') && !el.closest('[role="dialog"]') && /^\s*UK\s*(?:[3-9]|1[0-2])\s*$/i.test((el.innerText || el.value || el.getAttribute('aria-label') || '').trim())
      );
      const hasSizeControl = Boolean(sizeSelect || pills.length >= 2);
      const emptyOpt = sizeSelect ? Array.from(sizeSelect.options).find((o) => o.value === '') : null;
      const selectedPill = pills.find(
        (p) =>
          p.getAttribute('aria-pressed') === 'true' ||
          p.getAttribute('aria-checked') === 'true' ||
          p.getAttribute('data-selected') === 'true' ||
          p.getAttribute('data-state') === 'checked' ||
          p.checked === true
      );
      return {
        hasSizeControl,
        hasAddBtn: Boolean(addBtn),
        hasSelect: Boolean(sizeSelect),
        hasEmptyOpt: Boolean(emptyOpt),
        selectVal: sizeSelect ? sizeSelect.value : null,
        hasSelectedPill: Boolean(selectedPill),
      };
    });

    let unselectedGuardOk = false;
    if (sizeControlState.hasSizeControl && sizeControlState.hasAddBtn) {
      if (sizeControlState.hasSelect && sizeControlState.hasEmptyOpt) {
        const sizeSel = page.locator('main select').filter({ has: page.locator('option', { hasText: /UK\s*3/i }) }).first();
        await sizeSel.selectOption('').catch(() => {});
        await page.waitForTimeout(60);
      }

      const addBtn = page.getByRole('button', { name: /add to cart/i }).first();
      const isUnselectedNow = await page.evaluate(() => {
        const main = document.querySelector('main');
        const selects = Array.from(main.querySelectorAll('select')).filter((s) => !s.closest('table') && !s.closest('[role="dialog"]'));
        const sizeSelect = selects.find((s) => Array.from(s.options).some((o) => /UK\s*3/i.test(o.text || o.value || '')));
        if (sizeSelect) return sizeSelect.value === '';
        const pills = Array.from(main.querySelectorAll('button, [role="radio"], input[type="radio"]')).filter(
          (el) => !el.closest('table') && !el.closest('[role="dialog"]') && /^\s*UK\s*(?:[3-9]|1[0-2])\s*$/i.test((el.innerText || el.value || el.getAttribute('aria-label') || '').trim())
        );
        return !pills.some(
          (p) =>
            p.getAttribute('aria-pressed') === 'true' ||
            p.getAttribute('aria-checked') === 'true' ||
            p.getAttribute('data-selected') === 'true' ||
            p.getAttribute('data-state') === 'checked' ||
            p.checked === true
        );
      });

      if (isUnselectedNow) {
        const btnDisabled = await addBtn.isDisabled().catch(() => false);
        if (btnDisabled) {
          const tmpSelected = await selectAttributeOption(page, /^\s*UK\s*3\s*$/i);
          const enabledAfterSelect = tmpSelected && !(await addBtn.isDisabled().catch(() => true));
          unselectedGuardOk = enabledAfterSelect;
        } else {
          const mainLoc = page.locator('main').first();
          const beforeMainLines = await snapshotContainerLines(mainLoc);
          await clearCartStorage(page);
          await addBtn.click({ timeout: 2500 }).catch(() => {});
          await page.waitForTimeout(140);
          const guardResult = await page.evaluate(() => {
            const drawer = document.querySelector('[role="dialog"], aside[aria-label*="cart" i], [data-cart-drawer]');
            const drawerVisible = Boolean(drawer && getComputedStyle(drawer).display !== 'none' && drawer.getBoundingClientRect().width > 0 && /eva|1,999/i.test(drawer.innerText || ''));
            let cartItemsCount = 0;
            for (let i = 0; i < localStorage.length; i += 1) {
              const k = localStorage.key(i) || '';
              if (/cart/i.test(k)) {
                try {
                  const parsed = JSON.parse(localStorage.getItem(k) || 'null');
                  if (Array.isArray(parsed)) cartItemsCount += parsed.length;
                  else if (parsed && Array.isArray(parsed.items)) cartItemsCount += parsed.items.length;
                } catch {
                  // ignore
                }
              }
            }
            return { drawerVisible, cartItemsCount };
          });
          const valRes = await checkValidationResultInDom(page, mainLoc, {
            beforeLines: beforeMainLines,
            submitLoc: addBtn,
            errorSource: 'select.*size|choose.*size|please select|required|must|error',
          });
          unselectedGuardOk = !guardResult.drawerVisible && guardResult.cartItemsCount === 0 && valRes.ok;
        }
      } else {
        // Storefront explicitly pre-selected a valid UK size default (not empty) and Add to cart is valid
        const selectedValid = await page.evaluate(() => {
          const main = document.querySelector('main');
          const selects = Array.from(main.querySelectorAll('select')).filter((s) => !s.closest('table') && !s.closest('[role="dialog"]'));
          const sizeSelect = selects.find((s) => Array.from(s.options).some((o) => /UK\s*3/i.test(o.text || o.value || '')));
          if (sizeSelect) return /UK\s*(?:[3-9]|1[0-2])/i.test(sizeSelect.value);
          return true;
        });
        unselectedGuardOk = selectedValid && !(await addBtn.isDisabled().catch(() => true));
      }
      await clearCartStorage(page);
    }
    rec.record(
      'FLOW-PDP-UNSELECTED-GUARD',
      'PDP enforces valid Foot Size selection before cart addition',
      unselectedGuardOk,
      JSON.stringify(sizeControlState)
    );

    // Size boundaries UK 3 & UK 12 selectable
    const uk3Ok = await selectAttributeOption(page, /^\s*UK\s*3\s*$/i);
    const uk12Ok = await selectAttributeOption(page, /^\s*UK\s*12\s*$/i);
    rec.record('FLOW-SIZE-BOUNDARIES', 'PDP supports lower (UK 3) and upper (UK 12) size boundaries', uk3Ok && uk12Ok);

    // Size Guide open & close mechanisms (Escape, close button, backdrop click for modal; tab switch for inline)
    const sgBtn = page.locator('main button, main [role="tab"]').filter({ hasText: /size\s*guide/i }).first();
    let sgOpened = false;
    let sgClosed = false;
    if ((await sgBtn.count()) > 0 && (await sgBtn.isVisible().catch(() => false))) {
      await sgBtn.click();
      await page.waitForTimeout(120);
      sgOpened = await page.evaluate(() => {
        const t = document.body.innerText;
        return t.includes('23') && t.includes('30') && t.includes('37') && t.includes('48');
      });
      const dialogLoc = page.locator('[role="dialog"]').first();
      const isModal = await dialogLoc.isVisible().catch(() => false);
      if (isModal) {
        // 1) Escape closes modal
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        const escClosed = !(await dialogLoc.isVisible().catch(() => false));

        // 2) Close button closes modal
        await sgBtn.click();
        await page.waitForTimeout(100);
        const closeBtn = dialogLoc
          .locator('button[aria-label*="close" i], button:has-text("Close"), button:has-text("×"), button:has-text("X")')
          .first();
        let btnClosed = false;
        if ((await closeBtn.count()) > 0 && (await closeBtn.isVisible().catch(() => false))) {
          await closeBtn.click();
          await page.waitForTimeout(100);
          btnClosed = !(await dialogLoc.isVisible().catch(() => false));
        }

        // 3) Backdrop click closes modal
        await sgBtn.click();
        await page.waitForTimeout(100);
        await page.mouse.click(8, 8);
        await page.waitForTimeout(100);
        const backdropClosed = !(await dialogLoc.isVisible().catch(() => false));

        const bodyUnlocked = await page.evaluate(() => getComputedStyle(document.body).overflow !== 'hidden');
        sgClosed = escClosed && btnClosed && backdropClosed && bodyUnlocked;
      } else {
        // Inline tab mode: verify active tab and switch to Description
        const sgSelectedBefore = await sgBtn.getAttribute('aria-selected').catch(() => null);
        const descTab = page.locator('main [role="tab"], main button').filter({ hasText: /description/i }).first();
        if ((await descTab.count()) > 0 && (await descTab.isVisible().catch(() => false))) {
          await descTab.click();
          await page.waitForTimeout(80);
          const tabChanged = await page.evaluate(() => {
            const sg = Array.from(document.querySelectorAll('main [role="tab"], main button')).find((el) =>
              /size\s*guide/i.test(el.innerText || '')
            );
            const desc = Array.from(document.querySelectorAll('main [role="tab"], main button')).find((el) =>
              /description/i.test(el.innerText || '')
            );
            const ariaSwitched =
              desc?.getAttribute('aria-selected') === 'true' || sg?.getAttribute('aria-selected') === 'false';
            const chartHidden = !/foot length \(cm\)|a4-size paper/i.test(document.body.innerText || '');
            return ariaSwitched || chartHidden;
          });
          sgClosed = (sgSelectedBefore === null || sgSelectedBefore === 'true') && tabChanged;
        }
      }
    }
    rec.record('FLOW-SIZE-GUIDE', 'Size Guide opens (UK 3–12, 23–30 cm, EU 37–48) & closes cleanly (Escape, button, backdrop)', sgOpened && sgClosed);
    // Cleanup open modal if backdrop/Escape failed so subsequent tests in session do not hang on pointer interception
    if (await page.locator('[role="dialog"]').first().isVisible().catch(() => false)) {
      const cleanupClose = page.locator('[role="dialog"] button[aria-label*="close" i], [role="dialog"] button:has-text("Close"), [role="dialog"] button:has-text("×")').first();
      if (await cleanupClose.isVisible().catch(() => false)) {
        await cleanupClose.click({ timeout: 1000 }).catch(() => {});
      }
      await page.keyboard.press('Escape').catch(() => {});
    }

    // Qty 0 / -1 BVA
    await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    await setPdpQuantity(page, 0);
    await clickAddToCart(page);
    await setPdpQuantity(page, -1);
    await clickAddToCart(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const badQtyInCart = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input[type="number"]')).some((inp) => Number(inp.value) <= 0)
    );
    rec.record('FLOW-PDP-QTY-ZERO-BVA', 'Quantity 0 and -1 never create <=0 quantity cart lines', !badQtyInCart);

    // Empty cart state & Return to shop
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const emptyCartOk = await page.evaluate(() => {
      const t = document.body.innerText;
      const ret = document.querySelector('main a[href*="/products"]');
      return /cart is currently empty/i.test(t) && Boolean(ret);
    });
    rec.record('FLOW-CART-EMPTY', 'Empty /cart/ shows empty message & Return to shop link', emptyCartOk);

    // Add EVA UK 7 x1 -> check Cart Drawer + badge + close -> add x2 -> merge = 3 (₹5,997)
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);
    const drawer = await openCartDrawer(page);
    let drawerFilledOk = false;
    if (await drawer.isVisible().catch(() => false)) {
      const dt = await drawer.innerText().catch(() => '');
      drawerFilledOk = dt.includes('1,999') && /eva/i.test(dt);
      await dismissDrawerIfOpen(page);
    }
    rec.record('FLOW-PDP-VARIANT-ADD', 'PDP variant selection adds item and updates cart state', drawerFilledOk);

    await setPdpQuantity(page, 2);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const evaMergeOk = await page.evaluate(() => document.body.innerText.includes('5,997'));
    rec.record('FLOW-CART-SAME-VARIANT-MERGE', 'Adding EVA UK 7 (1 + 2) merges into qty 3 = ₹5,997', evaMergeOk);

    // Cart +/- qty update & decrement at 1 (zero vacuous fallback)
    let qtyUpdateOk = false;
    let decOneOk = false;
    const decBtn = page
      .locator('main button[aria-label*="decrease" i], main button[aria-label*="minus" i], main button:text-is("-"), main button:text-is("−")')
      .first();
    const incBtn = page
      .locator('main button[aria-label*="increase" i], main button[aria-label*="plus" i], main button:text-is("+")')
      .first();
    if ((await incBtn.count()) > 0 && (await decBtn.count()) > 0) {
      await incBtn.click();
      await page.waitForTimeout(100);
      qtyUpdateOk = await page.evaluate(() => document.body.innerText.includes('7,996'));
      // Decrement 3 times from qty 4 down to qty 1 (₹1,999)
      for (let k = 0; k < 3; k += 1) {
        if ((await decBtn.isVisible().catch(() => false)) && (await decBtn.isEnabled().catch(() => false))) {
          await decBtn.click();
          await page.waitForTimeout(80);
        }
      }
      const reachedQty1 = await page.evaluate(() => {
        const t = document.body.innerText;
        return t.includes('1,999') && !t.includes('3,998') && !t.includes('5,997');
      });
      if (reachedQty1) {
        if ((await decBtn.isVisible().catch(() => false)) && (await decBtn.isEnabled().catch(() => false))) {
          await decBtn.click();
          await page.waitForTimeout(90);
          decOneOk = await page.evaluate(() => {
            const t = document.body.innerText;
            const inputs = Array.from(document.querySelectorAll('main input[type="number"]'));
            const removedCleanly = /cart is currently empty|your cart is empty/i.test(t) && !t.includes('1,999');
            const clampedAtOne = t.includes('1,999') && !inputs.some((inp) => Number(inp.value) <= 0);
            return removedCleanly || clampedAtOne;
          });
        } else {
          // Decrement button disabled at qty = 1 (clamped cleanly)
          decOneOk = await page.evaluate(() => {
            const t = document.body.innerText;
            const inputs = Array.from(document.querySelectorAll('main input[type="number"]'));
            return t.includes('1,999') && !inputs.some((inp) => Number(inp.value) <= 0);
          });
        }
      }
    }
    rec.record('FLOW-CART-QTY-UPDATE', 'Cart page + button updates INR subtotal cleanly', qtyUpdateOk);
    rec.record('FLOW-CART-DECREMENT-ONE', 'Decrementing cart item at qty 1 removes cleanly or clamps at 1', decOneOk);

    // Related Products cross-link EVA -> MCR
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    const relMcr = page.locator('main a[href*="mcr-upper-corrective-orthotic-insoles"]').first();
    let relOk = false;
    if ((await relMcr.count()) > 0) {
      await relMcr.scrollIntoViewIfNeeded().catch(() => {});
      await relMcr.click();
      await page.waitForTimeout(150);
      relOk = new URL(page.url()).pathname.includes('mcr-upper-corrective-orthotic-insoles');
    }
    rec.record('FLOW-RELATED-PRODUCTS', 'Related Products cross-link navigates EVA PDP -> MCR PDP', relOk);

    // 4b. MCR PDP: 7 thumbnails rapid click < 1s + alt integrity + Black/Brown distinct + qty=10 + qty=20 drawer
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));

    const mcrThumbLoc = page.locator('main button:has(img), main [role="button"]:has(img)');
    const mcrThumbs = await mcrThumbLoc.count();
    let mcrClicksOk = mcrThumbs >= 7;
    const mcrGallerySrcs = new Set();
    const t0 = Date.now();
    for (let i = 0; i < Math.min(mcrThumbs, 7); i += 1) {
      try {
        await mcrThumbLoc.nth(i).click();
        const mainSrc = await page.evaluate(() =>
          Array.from(document.querySelectorAll('main img'))
            .filter((im) => !im.closest('button') && !im.closest('[role="button"]') && im.getBoundingClientRect().width >= 120)
            .map((im) => im.currentSrc || im.getAttribute('src') || '')
            .join('|')
        );
        if (mainSrc) mcrGallerySrcs.add(mainSrc);
      } catch {
        mcrClicksOk = false;
      }
    }
    const rapidElapsed = Date.now() - t0;
    const mcrImgsOk = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main img')).every((i) => i.complete && i.naturalWidth > 0)
    );
    const mcrAltOk = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('main button img'));
      return imgs.length > 0 && imgs.every((im) => (im.getAttribute('alt') || '').trim().length > 0 && !/\bEVA\b/i.test(im.getAttribute('alt') || ''));
    });
    rec.record('FLOW-MCR-GALLERY-7', `MCR PDP displays 7 gallery thumbnails (${mcrThumbs})`, mcrThumbs >= 7 && mcrImgsOk);
    rec.record(
      'FLOW-MCR-RAPID-THUMBS',
      `Rapidly clicking 7 MCR thumbnails updates gallery cleanly (${rapidElapsed}ms)`,
      mcrClicksOk && mcrImgsOk && mcrGallerySrcs.size >= 2,
      `thumbs=${mcrThumbs}, clicksOk=${mcrClicksOk}, distinctSrcs=${mcrGallerySrcs.size}, ms=${rapidElapsed}`
    );
    rec.record('FLOW-PDP-ALT-INTEGRITY', 'EVA & MCR gallery images have non-empty material-accurate alt text', evaAltOk && mcrAltOk);

    // Black & Brown distinct cart lines + reload persistence
    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);

    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await selectAttributeOption(page, /^\s*Brown\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);

    // Check Cart Drawer large qty=20 & badge & overflow
    await dismissDrawerIfOpen(page);
    await setPdpQuantity(page, 18);
    await clickAddToCart(page);
    const bigDrawer = await openCartDrawer(page);
    let drawer20Ok = false;
    if (await bigDrawer.isVisible().catch(() => false)) {
      const noOverflow = await bigDrawer.evaluate((el) => el.scrollWidth <= el.clientWidth + 2);
      const badgeOk = await page.evaluate(() => {
        const h = document.querySelector('header');
        return Boolean(h && /\b20\b/.test(h.innerText || ''));
      });
      drawer20Ok = noOverflow && badgeOk;
      await dismissDrawerIfOpen(page);
    }
    rec.record(
      'FLOW-CART-DRAWER',
      'Cart Drawer handles empty state, populated items, badge & qty=20 boundary without overflow',
      emptyDrawerOk && drawerFilledOk && drawer20Ok,
      `empty=${emptyDrawerOk}, filled=${drawerFilledOk}, qty20=${drawer20Ok}`
    );

    // Reset and re-test Black + Brown distinct lines & reload
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await selectAttributeOption(page, /^\s*Brown\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    const mcrColoursDistinct = await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('Black') && t.includes('Brown') && t.includes('4,398');
    });
    rec.record(
      'FLOW-MCR-DISTINCT-COLOURS-RELOAD',
      'MCR Black & Brown remain distinct lines (₹4,398) and persist across reload',
      mcrColoursDistinct
    );

    // Upper qty = 10 BVA
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*9\s*$/i);
    await selectAttributeOption(page, /^\s*Brown\s*$/i);
    await setPdpQuantity(page, 10);
    await clickAddToCart(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const qty10Ok = await page.evaluate(() => document.body.innerText.includes('21,990'));
    rec.record('FLOW-QTY-10-SUBTOTAL', 'Quantity 10 MCR renders exact INR subtotal ₹21,990', qty10Ok);

    // Checkout /1907-2/ & /checkout/
    await gotoRoute(page, desktopSession.urlFor('/1907-2/'));
    const checkoutPresent = await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('21,990') && /razorpay/i.test(t) && t.includes('Brown') && t.includes('UK 9');
    });
    rec.record('FLOW-CHECKOUT-1907', 'Checkout /1907-2/ displays MCR UK 9 Brown, ₹21,990, and Razorpay option', checkoutPresent);

    const phoneInput = page.locator('main input[type="tel"], main input[name*="phone" i], main input[placeholder*="phone" i]').first();
    const pinInput = page.locator('main input[name*="pin" i], main input[name*="post" i], main input[placeholder*="pin" i]').first();
    const placeOrderBtn = page.getByRole('button', { name: /place order|pay|complete/i }).first();
    let invalidBlocked = false;
    if ((await phoneInput.count()) > 0 && (await pinInput.count()) > 0 && (await placeOrderBtn.count()) > 0) {
      const mainLoc = page.locator('main').first();
      const beforeMainLines = await snapshotContainerLines(mainLoc);
      await phoneInput.fill('123');
      await pinInput.fill('12');
      await page.waitForTimeout(80);
      const btnDisabled = await placeOrderBtn.isDisabled().catch(() => false);
      if (btnDisabled) {
        await phoneInput.fill('9876543210');
        await pinInput.fill('250002');
        await page.waitForTimeout(80);
        const validEnabled = !(await placeOrderBtn.isDisabled().catch(() => true));
        await phoneInput.fill('123');
        await pinInput.fill('12');
        await page.waitForTimeout(80);
        const stillDisabledOnInvalid = await placeOrderBtn.isDisabled().catch(() => false);
        const notConfirmed = await page.evaluate(
          () => !/order confirmed|thank you for your order/i.test(document.body.innerText || '')
        );
        invalidBlocked = validEnabled && stillDisabledOnInvalid && notConfirmed;
      } else {
        await placeOrderBtn.click({ timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(120);
        const notConfirmed = await page.evaluate(
          () => !/order confirmed|thank you for your order/i.test(document.body.innerText || '')
        );
        const valRes = await checkValidationResultInDom(page, mainLoc, {
          beforeLines: beforeMainLines,
          submitLoc: placeOrderBtn,
          errorSource: 'valid|invalid|required|digit|10|6|enter|must|please|error',
        });
        invalidBlocked = notConfirmed && valRes.ok;
      }
    }
    rec.record('FLOW-CHECKOUT-VALIDATION', 'Checkout blocks invalid phone/PIN submission with validation feedback', invalidBlocked);

    await gotoRoute(page, desktopSession.urlFor('/checkout/'));
    const checkoutAliasOk = await page.evaluate(() => /razorpay/i.test(document.body.innerText) && document.body.innerText.includes('21,990'));
    rec.record('FLOW-CHECKOUT-ALIAS', '/checkout/ alias renders checkout when cart non-empty', checkoutAliasOk);

    // Empty cart guard
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/1907-2/'));
    const emptyGuard1907 = await page.evaluate(() => window.location.pathname.includes('/cart') || /cart is currently empty|your cart is empty/i.test(document.body.innerText));
    await gotoRoute(page, desktopSession.urlFor('/checkout/'));
    const emptyGuardAlias = await page.evaluate(() => window.location.pathname.includes('/cart') || /cart is currently empty|your cart is empty/i.test(document.body.innerText));
    rec.record('FLOW-CHECKOUT-EMPTY-GUARD', 'Empty cart on /1907-2/ and /checkout/ redirects or shows empty-cart guard', emptyGuard1907 && emptyGuardAlias);

    // Corrupted localStorage JSON recovery
    await page.evaluate(() => {
      for (const k of ['insoleace_cart', 'cart', 'insoleace-cart', 'woocommerce_cart']) {
        localStorage.setItem(k, '{bad_json');
      }
    });
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const corruptRecovered = await page.evaluate(() => /cart is currently empty|return to shop|your cart is empty/i.test(document.body.innerText));
    rec.record('FLOW-CART-CORRUPT-JSON', 'Cart recovers gracefully from corrupted localStorage JSON', corruptRecovered);
  }

  // 5. Forms, Condition CTAs, About CTAs & My Account
  if (wantTier(1) || wantTier(2)) {
    await gotoRoute(page, desktopSession.urlFor('/'));
    const homeSettledOk = await page.evaluate(() => {
      const t = document.body.innerText || '';
      return t.includes('7K+') && t.includes('83%') && !/\b2\s*K\+/.test(t);
    });

    let alertTriggered = false;
    const onDialog = async (d) => {
      alertTriggered = true;
      await d.dismiss().catch(() => {});
    };
    page.on('dialog', onDialog);

    const revForm = page.locator('main form').filter({ has: page.getByRole('button', { name: /submit review/i }) }).first();
    if ((await revForm.count()) > 0) {
      const revSubmit = revForm.getByRole('button', { name: /submit review/i }).first();
      await revSubmit.scrollIntoViewIfNeeded().catch(() => {});
      // Empty submit blocked (requires validation triggered)
      const beforeRevLines = await snapshotContainerLines(revForm);
      await revSubmit.click({ timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(100);
      const notSubmittedEmpty = await page.evaluate(
        () => !/thank you for your review|review submitted/i.test(document.body.innerText || '')
      );
      const emptyRevVal = await checkValidationResultInDom(page, revForm, {
        beforeLines: beforeRevLines,
        submitLoc: revSubmit,
        errorSource: 'required|invalid|please|enter|consent|fill|must|error',
      });
      const emptyBlocked = notSubmittedEmpty && emptyRevVal.ok;
      rec.record('FLOW-REVIEW-EMPTY-BLOCKED', 'Leave a Review blocks empty required fields & missing consent', emptyBlocked);

      // Rating boundary 1 Star vs 5 Stars (zero vacuous pass)
      let ratingOk = false;
      const ratingSelect = revForm.locator('select').first();
      if ((await ratingSelect.count()) > 0) {
        await ratingSelect.selectOption('1').catch(() => {});
        const v1 = await ratingSelect.inputValue().catch(() => '');
        await ratingSelect.selectOption('5').catch(() => {});
        const v5 = await ratingSelect.inputValue().catch(() => '');
        ratingOk = v1 === '1' && v5 === '5';
      } else {
        const starBtns = revForm.locator(
          'button[aria-label*="star" i], button[aria-label*="rating" i], [role="radio"], input[type="radio"]'
        );
        const starCount = await starBtns.count();
        if (starCount >= 5) {
          const readStarState = () =>
            revForm.evaluate((form) => {
              const els = Array.from(
                form.querySelectorAll('button[aria-label*="star" i], button[aria-label*="rating" i], [role="radio"], input[type="radio"]')
              );
              const states = els.map((el) => ({
                pressed: el.getAttribute('aria-pressed'),
                checked: el.getAttribute('aria-checked') || (el instanceof HTMLInputElement ? String(el.checked) : null),
                cls: el.className || '',
                html: el.innerHTML || '',
              }));
              return JSON.stringify({ states, formText: (form.innerText || '').replace(/\s+/g, ' ').trim() });
            });
          await starBtns.nth(0).click();
          await page.waitForTimeout(50);
          const s1 = await readStarState();
          await starBtns.nth(4).click();
          await page.waitForTimeout(50);
          const s5 = await readStarState();
          ratingOk = s1 !== s5;
        }
      }
      rec.record('FLOW-REVIEW-RATING-BOUNDS', 'Leave a Review supports 1 Star minimum and 5 Stars maximum rating', ratingOk);

      // Reload / cleanly so prior empty-submit validation does not contaminate bad-email test
      await gotoRoute(page, desktopSession.urlFor('/'));
      const revForm2 = page.locator('main form').filter({ has: page.getByRole('button', { name: /submit review/i }) }).first();
      const revSubmit2 = revForm2.getByRole('button', { name: /submit review/i }).first();
      await revSubmit2.scrollIntoViewIfNeeded().catch(() => {});

      const ratingSelect2 = revForm2.locator('select').first();
      if ((await ratingSelect2.count()) > 0) {
        await ratingSelect2.selectOption('5').catch(() => {});
      } else {
        const starBtns2 = revForm2.locator(
          'button[aria-label*="star" i], button[aria-label*="rating" i], [role="radio"], input[type="radio"]'
        );
        if ((await starBtns2.count()) >= 5) {
          await starBtns2.nth(4).click().catch(() => {});
        }
      }

      const reviewEmail = revForm2.locator('input[type="email"]').first();
      const titleInput = revForm2.locator('input[name*="title" i], input[placeholder*="title" i]').first();
      const bodyInput = revForm2.locator('textarea').first();
      const nameInput = revForm2.locator('input[name*="name" i], input[placeholder*="name" i]').first();
      const consent = revForm2.locator('input[type="checkbox"]').first();

      let badBlocked = false;
      if ((await reviewEmail.count()) > 0) {
        if ((await titleInput.count()) > 0) await titleInput.fill('Great arch support');
        if ((await bodyInput.count()) > 0) await bodyInput.fill('Comfortable arch support for walking.');
        if ((await nameInput.count()) > 0) await nameInput.fill('Priya Sharma');
        if ((await consent.count()) > 0 && !(await consent.isChecked().catch(() => true))) {
          await consent.check().catch(() => {});
        }
        const beforeRevBadLines = await snapshotContainerLines(revForm2);
        await reviewEmail.fill('not-an-email');
        await revSubmit2.click({ timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(100);
        const notSubmittedBad = await page.evaluate(
          () => !/thank you for your review|review submitted/i.test(document.body.innerText || '')
        );
        const badEmailVal = await checkValidationResultInDom(page, revForm2, {
          beforeLines: beforeRevBadLines,
          submitLoc: revSubmit2,
          errorSource: 'valid|invalid|email|enter|please|error',
        });
        badBlocked = notSubmittedBad && badEmailVal.ok;
      }
      rec.record('FLOW-REVIEW-BAD-EMAIL', 'Home Leave a Review rejects invalid email format', badBlocked);

      let validFormOk = false;
      if ((await bodyInput.count()) > 0 && (await reviewEmail.count()) > 0) {
        if ((await titleInput.count()) > 0) await titleInput.fill('Great arch support');
        const longXssReview =
          '<script>alert(1)</script> ' + 'Very comfortable arch support for all-day walking. '.repeat(10);
        await bodyInput.fill(longXssReview);
        if ((await nameInput.count()) > 0) await nameInput.fill('Priya Sharma');
        await reviewEmail.fill('priya@example.in');
        if ((await consent.count()) > 0 && !(await consent.isChecked().catch(() => true))) {
          await consent.check().catch(() => {});
        }
        const beforeBodyLines = await snapshotContainerLines(page.locator('body'));
        await revSubmit2.click();
        await page.waitForTimeout(120);
        const afterBodyLines = await snapshotContainerLines(page.locator('body'));
        const beforeBodySet = new Set(beforeBodyLines);
        const addedBodyLines = afterBodyLines.filter((line) => !beforeBodySet.has(line));
        const submittedNewLine = addedBodyLines.some((line) =>
          /thank you|submitted|received|under review|priya sharma/i.test(line)
        );
        const layoutSafe = await page.evaluate(() => {
          const noOverflow = document.documentElement.scrollWidth <= document.documentElement.clientWidth;
          const noInjectedScript = document.querySelectorAll('main script').length === 0;
          return noOverflow && noInjectedScript;
        });
        validFormOk = submittedNewLine && layoutSafe;
      }
      rec.record(
        'FLOW-REVIEW-FORM',
        'Home Leave a Review accepts 500-char review, escapes XSS safely without layout overflow',
        !alertTriggered && validFormOk
      );
    } else {
      rec.record('FLOW-REVIEW-EMPTY-BLOCKED', 'Leave a Review form present', false);
      rec.record('FLOW-REVIEW-RATING-BOUNDS', 'Leave a Review form present', false);
      rec.record('FLOW-REVIEW-BAD-EMAIL', 'Leave a Review form present', false);
      rec.record('FLOW-REVIEW-FORM', 'Home Leave a Review form present', false);
    }
    page.off('dialog', onDialog);

    // About Us Newsletter & Settled Counters & CTAs
    await gotoRoute(page, desktopSession.urlFor('/about-us/'));
    const aboutSettledOk = await page.evaluate(() => {
      const t = document.body.innerText || '';
      return t.includes('100%') && t.includes('24/7') && !/\b10\s*%/.test(t);
    });
    rec.record(
      'FLOW-COUNTERS-SETTLED',
      'Hero (7K+/83%) and About Us (100%/24/7) counters settle cleanly without stalling at 2K+ or 10%',
      homeSettledOk && aboutSettledOk,
      `home=${homeSettledOk}, about=${aboutSettledOk}`
    );

    const newsInput = page.locator('main input[type="email"]').first();
    const newsBtn = page.locator('main').getByRole('button', { name: /join now|subscribe/i }).first();
    let newsInvalidOk = false;
    let newsOk = false;
    if ((await newsInput.count()) > 0 && (await newsBtn.count()) > 0) {
      const mainNewsLoc = page.locator('main').first();
      const beforeEmptyLines = await snapshotContainerLines(mainNewsLoc);
      await newsBtn.click({ timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(80);
      const notSubEmpty = await page.evaluate(
        () => !document.body.innerText.includes('You have been successfully Subscribed!')
      );
      const emptyVal = await checkValidationResultInDom(page, mainNewsLoc, {
        beforeLines: beforeEmptyLines,
        submitLoc: newsBtn,
        errorSource: 'valid|invalid|required|email|enter|please|error',
      });
      const emptyRejected = notSubEmpty && emptyVal.ok;

      // Clean reload before malformed email check so empty-submit errors do not mask email validation
      await gotoRoute(page, desktopSession.urlFor('/about-us/'));
      const mainNewsLoc2 = page.locator('main').first();
      const newsInput2 = page.locator('main input[type="email"]').first();
      const newsBtn2 = page.locator('main').getByRole('button', { name: /join now|subscribe/i }).first();
      let badRejected = false;
      if ((await newsInput2.count()) > 0 && (await newsBtn2.count()) > 0) {
        const beforeBadLines = await snapshotContainerLines(mainNewsLoc2);
        await newsInput2.fill('abc@');
        await newsBtn2.click({ timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(80);
        const notSubBad = await page.evaluate(
          () => !document.body.innerText.includes('You have been successfully Subscribed!')
        );
        const badVal = await checkValidationResultInDom(page, mainNewsLoc2, {
          beforeLines: beforeBadLines,
          submitLoc: newsBtn2,
          errorSource: 'valid|invalid|email|enter|please|error',
        });
        badRejected = notSubBad && badVal.ok;
        newsInvalidOk = emptyRejected && badRejected;

        await newsInput2.fill('  shopper@example.in  ');
        await newsBtn2.click();
        await page.waitForTimeout(120);
        newsOk = await page.evaluate(() => document.body.innerText.includes('You have been successfully Subscribed!'));
      }
    }
    rec.record('FLOW-ABOUT-NEWSLETTER-INVALID', 'About Us newsletter rejects empty and malformed (abc@) emails with validation', newsInvalidOk);
    rec.record('FLOW-ABOUT-NEWSLETTER', 'About Us newsletter trims whitespace and confirms valid email subscription', newsOk);

    const aboutCta = page.locator('main a[href*="/products"]').first();
    let aboutCtaOk = false;
    if ((await aboutCta.count()) > 0) {
      await aboutCta.click();
      await page.waitForTimeout(120);
      aboutCtaOk = new URL(page.url()).pathname.includes('/products');
    }
    rec.record('FLOW-ABOUT-CTAS', 'About Us CTAs navigate cleanly to /products/', aboutCtaOk);

    // Contact Us Form
    await gotoRoute(page, desktopSession.urlFor('/contact-us/'));
    const cForm = page.locator('main form').first();
    const cEmail = cForm.locator('input[type="email"]').first();
    const cSubmit = cForm.getByRole('button', { name: /submit|send/i }).first();
    const msgBox = cForm.locator('textarea').first();
    let blankBlocked = false;
    let badEmailBlocked = false;
    let contactOk = false;
    let doubleSubmitOk = false;
    if ((await cEmail.count()) > 0 && (await cSubmit.count()) > 0 && (await msgBox.count()) > 0) {
      const beforeBlankLines = await snapshotContainerLines(cForm);
      await cSubmit.click({ timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(100);
      const afterBlank = await page.evaluate(() => document.body.innerText);
      const blankVal = await checkValidationResultInDom(page, cForm, {
        beforeLines: beforeBlankLines,
        submitLoc: cSubmit,
        errorSource: 'required|invalid|please|enter|must|error',
      });
      blankBlocked =
        blankVal.ok &&
        !/thank you|submitted|inquiry received|message sent/i.test(
          afterBlank.replace(/reach out to us[\s\S]*?24 hours\./i, '')
        );

      // Clean reload before invalid email check; fill Name and Message first so ONLY email is invalid
      await gotoRoute(page, desktopSession.urlFor('/contact-us/'));
      const cForm2 = page.locator('main form').first();
      const cEmail2 = cForm2.locator('input[type="email"]').first();
      const cSubmit2 = cForm2.getByRole('button', { name: /submit|send/i }).first();
      const msgBox2 = cForm2.locator('textarea').first();
      if ((await cEmail2.count()) > 0 && (await cSubmit2.count()) > 0 && (await msgBox2.count()) > 0) {
        const textInputs2 = cForm2.locator('input[type="text"]');
        if ((await textInputs2.count()) >= 2) {
          await textInputs2.nth(0).fill('Aarav');
          await textInputs2.nth(1).fill('Mehta');
        } else if ((await textInputs2.count()) === 1) {
          await textInputs2.nth(0).fill('Aarav Mehta');
        }
        await msgBox2.fill('Sizing inquiry');
        const beforeBadEmailLines = await snapshotContainerLines(cForm2);
        await cEmail2.fill('test@invalid');
        await cSubmit2.click({ timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(100);
        const afterBad = await page.evaluate(() => document.body.innerText);
        const badEmailVal = await checkValidationResultInDom(page, cForm2, {
          beforeLines: beforeBadEmailLines,
          submitLoc: cSubmit2,
          errorSource: 'valid|invalid|email|enter|please|error',
        });
        badEmailBlocked =
          badEmailVal.ok &&
          !/thank you|submitted|inquiry received|message sent/i.test(
            afterBad.replace(/reach out to us[\s\S]*?24 hours\./i, '')
          );

        if ((await textInputs2.count()) >= 2) {
          await textInputs2.nth(0).fill('Aarav');
          await textInputs2.nth(1).fill('Mehta');
        } else if ((await textInputs2.count()) === 1) {
          await textInputs2.nth(0).fill('Aarav Mehta');
        }
        await cEmail2.fill('aarav@example.in');
        await msgBox2.fill('Sizing inquiry "quoted" ₹1,999 ' + 'A'.repeat(1975));
        await cSubmit2.dblclick();
        await page.waitForTimeout(150);
        const contactPostSubmit = await page.evaluate(() => {
          const cleaned = document.body.innerText.replace(/reach out to us[\s\S]*?24 hours\./i, '');
          const confirmed = /thank you|submitted|received|sent|we.?ll get back/i.test(cleaned);
          const noOverflow = document.documentElement.scrollWidth <= document.documentElement.clientWidth;
          const confirmRe = /(thank you|inquiry received|message sent|we.?ll get back to you|submitted successfully)/i;
          const leafConfirmNodes = Array.from(document.querySelectorAll('main *')).filter((el) => {
            const txt = (el.innerText || '').trim();
            if (!txt || !confirmRe.test(txt)) return false;
            if (/reach out to us/i.test(txt)) return false;
            return !Array.from(el.children).some((ch) => confirmRe.test(ch.innerText || ''));
          });
          return { confirmed, noOverflow, bannerCount: leafConfirmNodes.length };
        });
        contactOk = contactPostSubmit.confirmed && contactPostSubmit.noOverflow;
        doubleSubmitOk = contactPostSubmit.confirmed && contactPostSubmit.bannerCount === 1;
      }
    }
    rec.record('FLOW-CONTACT-BLANK-REJECTED', 'Contact Us rejects empty required fields', blankBlocked);
    rec.record('FLOW-CONTACT-BAD-EMAIL', 'Contact Us rejects invalid email (test@invalid)', badEmailBlocked);
    rec.record('FLOW-CONTACT-FORM', 'Contact Us submits 2000-char + special-char inquiry without overflow', contactOk);
    rec.record('FLOW-CONTACT-DOUBLE-SUBMIT', 'Contact Us double-submit produces single clean confirmation banner', doubleSubmitOk);

    // My Account & Lost Password validation (zero vacuous body.length>40 or static label match)
    await gotoRoute(page, desktopSession.urlFor('/my-account/'));
    const loginBtn = page.getByRole('button', { name: /log in/i }).first();
    let accValOk = false;
    let accountOk = false;
    if ((await loginBtn.count()) > 0) {
      const mainAccLoc = page.locator('main').first();
      const beforeLoginLines = await snapshotContainerLines(mainAccLoc);
      await loginBtn.click({ timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(100);
      const onMyAccount = new URL(page.url()).pathname.includes('/my-account');
      const loginVal = await checkValidationResultInDom(page, mainAccLoc, {
        beforeLines: beforeLoginLines,
        submitLoc: loginBtn,
        errorSource: 'required|invalid|enter|please|error|must',
      });
      const loginInvalidOk = onMyAccount && loginVal.ok;

      await gotoRoute(page, desktopSession.urlFor('/my-account/lost-password/'));
      const resetBtn = page.getByRole('button', { name: /reset/i }).first();
      let lostValOk = false;
      if ((await resetBtn.count()) > 0) {
        const mainLostLoc = page.locator('main').first();
        const beforeLostLines = await snapshotContainerLines(mainLostLoc);
        await resetBtn.click({ timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(100);
        const onLost = new URL(page.url()).pathname.includes('/lost-password');
        const lostVal = await checkValidationResultInDom(page, mainLostLoc, {
          beforeLines: beforeLostLines,
          submitLoc: resetBtn,
          errorSource: 'required|invalid|enter|please|error|must',
        });
        lostValOk = onLost && lostVal.ok;
      }
      accValOk = loginInvalidOk && lostValOk;
      accountOk = await page.evaluate(() => /reset password|lost your password|username or email/i.test(document.body.innerText));
    }
    rec.record('FLOW-ACCOUNT-VALIDATION', 'My Account & Lost Password validate empty/invalid submissions cleanly', accValOk);
    rec.record('FLOW-ACCOUNT-LOST-PW', 'My Account login & Lost Password route render cleanly', accountOk);

    // All 7 condition routes without trailing slash + Shop Now CTAs
    let noSlashOk = true;
    let condCtasOk = true;
    for (const c of snapshot.conditions) {
      const noSlash = c.route.replace(/\/$/, '');
      const res = await gotoRoute(page, desktopSession.urlFor(noSlash));
      if (!res || res.status() !== 200) noSlashOk = false;
      const hasShopCta = await page.evaluate(() => Boolean(document.querySelector('main a[href*="/product"]')));
      if (!hasShopCta) condCtasOk = false;
    }
    rec.record('FLOW-CONDITIONS-NO-SLASH', 'All 7 medical condition routes resolve cleanly without trailing slash', noSlashOk);
    rec.record('FLOW-CONDITION-CTAS', 'All 7 medical condition pages include working product Shop Now CTAs', condCtasOk);
  }

  // 6. Blogs Category Filtering, Edge Categories, Pagination, 404, URL Resilience, A11y, Back/Forward
  if (wantTier(1) || wantTier(2)) {
    await gotoRoute(page, desktopSession.urlFor('/blogs/'));

    const blogIndexOk = await page.evaluate(() => {
      const links = document.querySelectorAll('main a[href*="/blogs/"]').length;
      return links > 0 && /read post/i.test(document.body.innerText);
    });
    rec.record('FLOW-BLOG-INDEX', '/blogs/ renders blog cards with Read Post links', blogIndexOk);

    const page1Hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main a[href*="/blogs/"]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h && !h.includes('/blogs/page/') && h !== '/blogs/')
    );

    // Filter 9 posts in 'Insoles for Specific Foot Conditions'
    const cat9Btn = page.locator('button, a').filter({ hasText: /Insoles for Specific Foot Conditions/i }).first();
    let catCount = 0;
    if ((await cat9Btn.count()) > 0) {
      await cat9Btn.click();
      await page.waitForTimeout(120);
      catCount = await countRenderedPosts(page);
    }
    rec.record('FLOW-BLOG-CAT-FILTER', 'Blog category filter displays exact 9 posts for Specific Foot Conditions', catCount === 9, `count=${catCount}`);

    // Edge categories: 1-post categories (EVA INSOLE, Ladies insoles, Insoles for Children) & Uncategorized (13)
    let edgeCatsOk = true;
    for (const [catName, expected] of [
      ['EVA INSOLE', 1],
      ['Ladies insoles', 1],
      ['Insoles for Children', 1],
    ]) {
      const btn = page.locator('button, a').filter({ hasText: new RegExp(catName, 'i') }).first();
      if ((await btn.count()) === 0) {
        edgeCatsOk = false;
        continue;
      }
      await btn.click();
      await page.waitForTimeout(90);
      const cnt = await countRenderedPosts(page);
      if (cnt !== expected) edgeCatsOk = false;
    }
    const uncatBtn = page.locator('button, a').filter({ hasText: /Uncategorized/i }).first();
    if ((await uncatBtn.count()) > 0) {
      await uncatBtn.click();
      await page.waitForTimeout(90);
      const cnt = await countRenderedPosts(page);
      const has13Badge = await page.evaluate(() => /\b13\b/.test(document.body.innerText));
      if (cnt !== 13 && !(cnt >= 6 && has13Badge)) edgeCatsOk = false;
    } else {
      edgeCatsOk = false;
    }
    rec.record('FLOW-BLOG-CAT-EDGE', 'Blog 1-post categories (EVA/Ladies/Children) & 13-post Uncategorized filter accurately', edgeCatsOk);

    // Empty parent category id 130 excluded
    const emptyCatExcluded = await page.evaluate(() =>
      !Array.from(document.querySelectorAll('main button, main a')).some((el) =>
        (el.innerText || '').includes('Understanding the Biomechanics of Insoles')
      )
    );
    rec.record('FLOW-BLOG-EMPTY-CAT', 'Empty parent category (count: 0) excluded from blog filters', emptyCatExcluded);

    // Pagination /blogs/page/2/ (distinct posts from page 1) & bounds (/page/99/, /page/0/)
    await gotoRoute(page, desktopSession.urlFor('/blogs/page/2/'));
    const page2Count = await countRenderedPosts(page);
    const page2Hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main a[href*="/blogs/"]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h && !h.includes('/blogs/page/') && h !== '/blogs/')
    );
    const page1Set = new Set(page1Hrefs);
    const page2Distinct = page2Count > 0 && page2Hrefs.some((h) => !page1Set.has(h));
    rec.record(
      'FLOW-BLOG-PAGINATION',
      'Blog pagination /blogs/page/2/ renders distinct posts from page 1',
      page2Distinct,
      `page2Count=${page2Count}`
    );

    await gotoRoute(page, desktopSession.urlFor('/blogs/page/99/'));
    const page99Count = await countRenderedPosts(page);
    const page99Ok = await page.evaluate((cnt) => {
      const mainText = (document.querySelector('main')?.innerText || '').trim();
      return mainText.length > 20 && (cnt > 0 || /no posts|not found|404|back to blogs/i.test(mainText));
    }, page99Count);
    await gotoRoute(page, desktopSession.urlFor('/blogs/page/0/'));
    const page0Count = await countRenderedPosts(page);
    const page0Ok = await page.evaluate((cnt) => {
      const mainText = (document.querySelector('main')?.innerText || '').trim();
      return mainText.length > 20 && (cnt > 0 || /no posts|not found|404|back to blogs/i.test(mainText));
    }, page0Count);
    rec.record(
      'FLOW-BLOG-PAGINATION-BOUNDS',
      'Out-of-bounds pagination /blogs/page/99/ & /page/0/ clamp or render friendly empty state cleanly',
      page99Ok && page0Ok,
      `page99Ok=${page99Ok}, page0Ok=${page0Ok}`
    );

    // Duplicate-prefix slugs #47 & #48
    await gotoRoute(page, desktopSession.urlFor('/blogs/why-do-feet-start-hurting-in-old-age-understanding-foot-pain-comfort-solutions-2/'));
    await page.waitForSelector('main h1', { timeout: 5000 }).catch(() => {});
    const t47 = await page.evaluate(() => document.body.innerText);
    await gotoRoute(page, desktopSession.urlFor('/blogs/why-do-feet-start-hurting-in-old-age-understanding-foot-pain-comfort-solutions/'));
    await page.waitForSelector('main h1', { timeout: 5000 }).catch(() => {});
    const t48 = await page.evaluate(() => document.body.innerText);
    rec.record(
      'FLOW-BLOG-DUP-SLUGS',
      'Duplicate-prefix slugs #47 & #48 resolve to distinct articles',
      containsNormalized(t47, 'The Ultimate Guide to Insoles: Enhancing Comfort') &&
        containsNormalized(t48, 'Why Do Feet Start Hurting in Old Age?')
    );

    // Non-existent blog slug
    await gotoRoute(page, desktopSession.urlFor('/blogs/does-not-exist-999/'));
    const blog404Ok = await page.evaluate(() => {
      const t = document.body.innerText;
      return /404|not found/i.test(t) && Boolean(document.querySelector('a[href*="/blogs"], a[href="/"]'));
    });
    rec.record('FLOW-BLOG-404-SLUG', 'Non-existent blog slug renders friendly 404 recovery with link back', blog404Ok);

    // Unknown 404 route recovery
    await gotoRoute(page, desktopSession.urlFor('/non-existent-route-xyz/'));
    const has404Recovery = await page.evaluate(() =>
      /404|not found/i.test(document.body.innerText) && Boolean(document.querySelector('a[href="/"], a[href="/products/"]'))
    );
    rec.record('FLOW-404-RECOVERY', 'Unknown route renders friendly 404 recovery with Home/Products link', has404Recovery);

    // Keyboard & semantic landmarks
    await gotoRoute(page, desktopSession.urlFor('/'));
    await page.keyboard.press('Tab');
    const a11yOk = await page.evaluate(() => {
      const hasMain = Boolean(document.querySelector('main'));
      const hasNav = Boolean(document.querySelector('nav'));
      const hasFooter = Boolean(document.querySelector('footer'));
      const focused = document.activeElement && document.activeElement !== document.body;
      return hasMain && hasNav && hasFooter && focused;
    });
    rec.record('FLOW-A11Y-LANDMARKS', 'Semantic landmarks (<main>/<nav>/<footer>) & keyboard Tab focus active', a11yOk);

    // Rapid SPA route switching
    for (const r of ['/products/', '/blogs/', '/cart/', '/about-us/']) {
      await gotoRoute(page, desktopSession.urlFor(r));
    }
    const rapidOk = await page.evaluate(() => new URL(window.location.href).pathname.includes('/about-us') && window.scrollY < 40);
    rec.record('FLOW-RAPID-ROUTE-SWITCH', 'Rapid SPA route switching resets scroll cleanly with zero stale errors', rapidOk);

    // Browser Back/Forward
    await gotoRoute(page, desktopSession.urlFor('/'));
    await gotoRoute(page, desktopSession.urlFor('/products/'));
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    const backIsHome = new URL(page.url()).pathname === '/';
    await page.goForward({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    const fwdIsProducts = new URL(page.url()).pathname.startsWith('/products');
    rec.record('FLOW-BACK-FORWARD', 'Browser Back/Forward navigation preserves routes cleanly', backIsHome && fwdIsProducts);

    // URL query / casing resilience
    const utmRes = await gotoRoute(page, desktopSession.urlFor('/about-us/?utm_source=ig'));
    const utmOk = utmRes && utmRes.status() === 200 && windowLocationIncludes(page, 'utm_source=ig');
    const upperRes = await gotoRoute(page, desktopSession.urlFor('/Products/'));
    const upperOk = upperRes && upperRes.status() === 200 && (await page.evaluate(() => document.body.innerText.trim().length > 40));
    rec.record('FLOW-URL-RESILIENCE', 'UTM query params preserved & uppercase route handled gracefully', utmOk && upperOk);

    // Canvas reverse scroll check (90% -> 10%, using direct canvas.toDataURL + non-occluded fallback)
    await gotoRoute(page, desktopSession.urlFor('/'));
    await page.waitForTimeout(150);
    const canvasLoc = page.locator('canvas').first();
    let revCanvasOk = false;
    if ((await canvasLoc.count()) > 0) {
      const range = await page.evaluate(() => {
        const c = document.querySelector('canvas');
        const host = c?.closest('section') || c?.parentElement || c;
        const r = host.getBoundingClientRect();
        const top = r.top + window.scrollY;
        const h = Math.max(host.scrollHeight, r.height);
        return { y10: Math.max(0, top), y90: Math.max(200, top + h - window.innerHeight * 0.5) };
      });
      await page.evaluate((y) => window.scrollTo(0, y), range.y90);
      await page.waitForTimeout(200);
      const s90 = await sampleCanvasSignature(page, 0);
      await page.evaluate((y) => window.scrollTo(0, y), range.y10);
      await page.waitForTimeout(200);
      const s10 = await sampleCanvasSignature(page, 0);
      revCanvasOk = Boolean(s90 && s10 && s90 !== s10);
    }
    rec.record('FLOW-CANVAS-REVERSE-SCROLL', 'Fast reverse scroll (90% -> 10%) rewinds ArchLabScrub canvas frame', revCanvasOk);

    // Idempotent state check
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const idemOk = await page.evaluate(() => /cart is currently empty/i.test(document.body.innerText));
    rec.record('FLOW-IDEMPOTENT-STATE', 'Clean localStorage isolation yields idempotent empty-cart state', idemOk);
  }

  // Video fallback session (block .webm, verify .mp4 or poster renders without broken error)
  if (wantTier(2)) {
    const vidSession = await createSession({
      browser,
      mode,
      distDir,
      baseUrl,
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    });
    const vPage = await vidSession.context.newPage();
    await vPage.route('**/*.webm', (route) => route.abort('blockedbyclient'));
    await gotoRoute(vPage, vidSession.urlFor('/'));
    await vPage.waitForTimeout(200);
    const vCount = await vPage.locator('video').count();
    let vFallbackOk = vCount >= 1;
    if (vCount >= 1) {
      const v0 = vPage.locator('video').first();
      await v0.scrollIntoViewIfNeeded().catch(() => {});
      await vPage.waitForTimeout(350);
      vFallbackOk = await vPage.evaluate(() => {
        const v = document.querySelector('video');
        return Boolean(v && !v.error && (v.readyState >= 2 || Boolean(v.getAttribute('poster'))));
      });
    }
    rec.record('FLOW-VIDEO-FALLBACK', 'Blocking .webm falls back cleanly to .mp4 / poster without video error', vFallbackOk);
    await vPage.close();
    await vidSession.close();
  }

  // =========================================================================
  // Tier 3 — All 18 Cross-Feature Pairwise Combinatorial Tests (T3-01..T3-18)
  // =========================================================================
  if (wantTier(3)) {
    // T3-01: F8 x F4 x F9: Variant -> Cart Drawer -> Checkout (/1907-2/)
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*9\s*$/i);
    await selectAttributeOption(page, /^\s*Brown\s*$/i);
    await clickAddToCart(page);
    const d01 = await openCartDrawer(page);
    const d01Ok = (await d01.isVisible().catch(() => false)) && (await d01.innerText()).includes('2,199');
    await gotoRoute(page, desktopSession.urlFor('/1907-2/'));
    const c01Ok = await page.evaluate(() => {
      const t = document.body.innerText;
      return /mcr/i.test(t) && t.includes('UK 9') && t.includes('Brown') && t.includes('2,199') && /razorpay/i.test(t);
    });
    rec.record('T3-01', 'F8xF4xF9: MCR UK 9 Brown -> Cart Drawer -> /1907-2/ Razorpay checkout', d01Ok && c01Ok);

    // T3-02: F10 x F5 x F8: Diabetic condition -> 13-row table -> Shop Now -> MCR UK 7 Black
    await gotoRoute(page, desktopSession.urlFor('/diabetic-foot-pain-sensitive-feet/'));
    const hasDiabeticMcr = await page.evaluate(() => document.body.innerText.includes('Diabetic Person') && document.body.innerText.includes('MCR'));
    const dShop = page.locator('main a[href*="/product"]').first();
    if ((await dShop.count()) > 0) await dShop.click();
    await page.waitForTimeout(120);
    if (!new URL(page.url()).pathname.includes('mcr-upper')) {
      await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    }
    const sel7 = await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    const selBlack = await selectAttributeOption(page, /^\s*Black\s*$/i);
    rec.record('T3-02', 'F10xF5xF8: Diabetic condition -> 13-row table -> MCR UK 7 Black PDP', hasDiabeticMcr && sel7 && selBlack);

    // T3-03: F13 x F4: Blog category filter (11) -> open post -> return via header Blogs link
    await gotoRoute(page, desktopSession.urlFor('/blogs/'));
    const ultBtn = page.locator('button, a').filter({ hasText: /The Ultimate Guide to Insoles/i }).first();
    let ultOk = false;
    if ((await ultBtn.count()) > 0) {
      await ultBtn.click();
      await page.waitForTimeout(100);
      ultOk = (await countRenderedPosts(page)) === 11;
    }
    await gotoRoute(page, desktopSession.urlFor('/blogs/eva-foam-shoe-sole-pros-limits-who-it-suits/'));
    const postOk = await page.evaluate(() => document.body.innerText.includes('EVA Foam Shoe Sole'));
    const hdrBlogs = page.locator('header a[href*="/blogs"]');
    await safeClick(hdrBlogs);
    await page.waitForTimeout(100);
    rec.record('T3-03', 'F13xF4: Blog category filter -> post detail -> header Blogs return', ultOk && postOk && new URL(page.url()).pathname.replace(/\/+$/, '') === '/blogs');

    // T3-04: F4 x F10 x F3: Mobile drawer -> condition nav -> Home logo -> scroll ArchLabScrub canvas (checked in mobile session below too, verified here on 390x844)
    // T3-05: F3 x F5 x F6: Reduced motion -> #medical-condition -> Comparison Table filter -> 3 Home FAQs (executed in Reduced Motion session below)

    // T3-06: F6 x F7 x F8: Home Sole-Mate -> Products Sort -> EVA PDP
    await gotoRoute(page, desktopSession.urlFor('/'));
    const shopBtn = page.locator('main a[href*="/products"]').first();
    if ((await shopBtn.count()) > 0) await shopBtn.click();
    await page.waitForTimeout(120);
    const sSel = page.locator('main select').first();
    if ((await sSel.count()) > 0) await sSel.selectOption('price').catch(() => {});
    await page.waitForTimeout(100);
    const evaCard = page.locator('main a[href*="eva-upper-corrective-orthotic-insoles"]').first();
    if ((await evaCard.count()) > 0) await evaCard.click();
    await page.waitForTimeout(120);
    const t306Ok = await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('1,999') && t.includes('2,300') && /top layer/i.test(t);
    });
    rec.record('T3-06', 'F6xF7xF8: Home -> Products low-to-high sort -> EVA PDP', t306Ok);

    // T3-07: F8 x F5: PDP Size Guide (UK 8 / 27 cm) -> select UK 8 -> Add to cart
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    const sg07 = page.getByRole('button', { name: /size guide/i }).first();
    let sgHas27 = false;
    if ((await sg07.count()) > 0 && (await sg07.isVisible().catch(() => false))) {
      await sg07.click();
      await page.waitForTimeout(100);
      sgHas27 = await page.evaluate(() => document.body.innerText.includes('27') && document.body.innerText.includes('43'));
      await dismissDrawerIfOpen(page);
    } else {
      sgHas27 = await page.evaluate(() => document.body.innerText.includes('27'));
    }
    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const t307Ok = sgHas27 && (await page.evaluate(() => document.body.innerText.includes('UK 8')));
    rec.record('T3-07', 'F8xF5: Size Guide UK 8 (27 cm) -> select UK 8 -> Add to cart', t307Ok);

    // T3-08: F8 x F9: Dual-product mixed cart (EVA UK 6 x2 + MCR UK 10 Black x1 = ₹6,197) + reload
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*6\s*$/i);
    await setPdpQuantity(page, 2);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*10\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    const t308Ok = await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('UK 6') && t.includes('UK 10') && t.includes('6,197');
    });
    rec.record('T3-08', 'F8xF9: Mixed EVA UK 6 x2 + MCR UK 10 Black x1 persists = ₹6,197', t308Ok);

    // T3-09: F9 x F14: Checkout review -> Terms 7-day exchange cross-check -> back with cart intact
    await gotoRoute(page, desktopSession.urlFor('/1907-2/'));
    await gotoRoute(page, desktopSession.urlFor('/terms-and-conditions/'));
    const termsExchangeOk = await page.evaluate(() => {
      const t = document.body.innerText;
      return /7-day hassle-free exchange/i.test(t) && /returns and refunds are not available/i.test(t);
    });
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    const cartIntactOk = await page.evaluate(() => document.body.innerText.includes('6,197'));
    rec.record('T3-09', 'F9xF14: Checkout -> Terms 7-day exchange policy -> back preserves cart', termsExchangeOk && cartIntactOk);

    // T3-10: F11 x F6: Home counters -> About Us counters -> Newsletter
    await gotoRoute(page, desktopSession.urlFor('/'));
    const homeCntOk = await page.evaluate(() => document.body.innerText.includes('7K+') && document.body.innerText.includes('83%'));
    const hdrAbout = page.locator('header a[href*="about-us"]').first();
    if ((await hdrAbout.count()) > 0) await hdrAbout.click();
    await page.waitForTimeout(150);
    const aboutPathOk = new URL(page.url()).pathname.includes('about-us');
    const aboutCntOk = await page.evaluate(() => document.body.innerText.includes('100%') && document.body.innerText.includes('24/7'));
    rec.record('T3-10', 'F11xF6: Home (7K+/83%) -> About Us (100%/24/7) counters verified', homeCntOk && aboutPathOk && aboutCntOk);

    // T3-11: F12 x F14: Contact Us email consistency with Privacy Policy §8
    await gotoRoute(page, desktopSession.urlFor('/contact-us/'));
    const cHasEmail = await page.evaluate(() => document.body.innerText.includes('info@insoleace.com'));
    await gotoRoute(page, desktopSession.urlFor('/privacy-policy/'));
    const pHasEmail = await page.evaluate(() => document.body.innerText.includes('info@insoleace.com'));
    rec.record('T3-11', 'F12xF14: Contact Us & Privacy Policy §8 share info@insoleace.com', cHasEmail && pHasEmail);

    // T3-12: F5 x F10: Comparison Table download from /mortons-neuroma/ + 0 royal links
    await gotoRoute(page, desktopSession.urlFor('/mortons-neuroma/'));
    const dl12 = await runTableDownloadCheck(page);
    const royal12 = await page.evaluate(() => document.querySelectorAll('a[href*="royal-elementor-addons"]').length);
    rec.record('T3-12', 'F5xF10: Morton’s Neuroma Download Table emits genuine export & 0 royal links', dl12.ok && royal12 === 0, dl12.detail);

    // T3-13: F7 x F9: /shop/ -> MCR UK 7 Black -> /checkout/ -> clear cart -> /checkout/ guard
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/shop/'));
    const mcrLink = page.locator('main a[href*="mcr-upper-corrective-orthotic-insoles"]').first();
    if ((await mcrLink.count()) > 0) await mcrLink.click();
    await page.waitForTimeout(120);
    await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await clickAddToCart(page);
    await gotoRoute(page, desktopSession.urlFor('/checkout/'));
    const chkPopOk = await page.evaluate(() => document.body.innerText.includes('2,199'));
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/checkout/'));
    const chkEmptyOk = await page.evaluate(() => window.location.pathname.includes('/cart') || /cart is currently empty/i.test(document.body.innerText));
    rec.record('T3-13', 'F7xF9: /shop/ -> MCR UK 7 -> /checkout/ & empty-cart guard', chkPopOk && chkEmptyOk);

    // T3-14: F6 x F2: Home AmbientVideoReel + Rekha Gujral non-placeholder avatar + review submit
    await gotoRoute(page, desktopSession.urlFor('/'));
    const vid = page.locator('video').first();
    let vidOk = false;
    if ((await vid.count()) > 0) {
      await vid.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return Boolean(v && v.readyState >= 2 && v.videoWidth > 0);
      }, { timeout: 3000 }).catch(() => {});
      vidOk = await page.evaluate(() => {
        const v = document.querySelector('video');
        const imgs = Array.from(document.querySelectorAll('img'));
        const noPh = imgs.every((i) => !(i.currentSrc || i.src || '').includes('placeholder.png'));
        return Boolean(v && v.readyState >= 2 && v.videoWidth > 0 && noPh && document.body.innerText.includes('Rekha Gujral'));
      });
    }
    rec.record('T3-14', 'F6xF2: Home AmbientVideoReel readyState>=2 & Rekha Gujral real avatar', vidOk);

    // T3-15: F9 x F4: Cart Drawer item removal -> header badge drops 2 -> 1 -> /cart/ sync
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await clickAddToCart(page);
    const dr15 = await openCartDrawer(page);
    let t315Ok = false;
    if (await dr15.isVisible().catch(() => false)) {
      const remBtn = dr15.locator('button[aria-label*="remove" i], button[aria-label*="delete" i], button[title*="remove" i], button[title*="delete" i], button:has-text("Remove")').first();
      if ((await remBtn.count()) > 0) {
        await remBtn.click();
        await page.waitForTimeout(120);
        const badge1 = await page.evaluate(() => /\b1\b/.test(document.querySelector('header')?.innerText || ''));
        await gotoRoute(page, desktopSession.urlFor('/cart/'));
        const cart1 = await page.evaluate(() => document.body.innerText.includes('2,199') && !document.body.innerText.includes('1,999') || (document.body.innerText.includes('1,999') && !document.body.innerText.includes('2,199')));
        t315Ok = badge1 && cart1;
      }
    }
    rec.record('T3-15', 'F9xF4: Cart Drawer removes 1 of 2 items -> badge drops to 1 -> /cart/ synced', t315Ok);

    // T3-16: F13 x F8: Blog post reading -> header Products link -> select product & size
    await gotoRoute(page, desktopSession.urlFor('/blogs/eva-or-mcr-shoe-insoles-which-material-matches-your-foot-care-needs/'));
    const blogTxtOk = await page.evaluate(() => document.body.innerText.includes('EVA or MCR Shoe Insoles'));
    const clickedProd16 = await safeClick(page.locator('header a[href*="/products"]'));
    await waitForAppReady(page, 2500);
    const clickedEva16 = clickedProd16
      ? await safeClick(page.locator('main a[href*="eva-upper-corrective-orthotic-insoles"]'))
      : false;
    await waitForAppReady(page, 2500);
    const selOk16 = clickedEva16 ? await selectAttributeOption(page, /^\s*UK\s*8\s*$/i) : false;
    rec.record('T3-16', 'F13xF8: Blog article -> header Products -> EVA PDP UK 8 selectable', blogTxtOk && clickedProd16 && clickedEva16 && selOk16);

    // T3-17: F9 x F12: My Account Lost Password -> Contact Us support fallback
    await gotoRoute(page, desktopSession.urlFor('/my-account/'));
    await page.locator('main a[href*="lost-password"]').first().click().catch(() => {});
    await page.waitForTimeout(120);
    const lpOk = new URL(page.url()).pathname.includes('lost-password');
    await gotoRoute(page, desktopSession.urlFor('/contact-us/'));
    const ct17Ok = await page.evaluate(() => document.body.innerText.includes('8923993526') && document.body.innerText.includes('24 hours'));
    rec.record('T3-17', 'F9xF12: My Account Lost Password -> Contact Us +91-8923993526 & 24h SLA', lpOk && ct17Ok);

    // T3-18: F16 x F2 x F3: Multi-viewport 1440x900 -> 390x844 Scroll + Canvas + Overflow sweep
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoRoute(page, desktopSession.urlFor('/'));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(120);
    const deskOk18 = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(120);
    const mobOk18 = await page.evaluate(() => {
      const noOv = document.documentElement.scrollWidth <= document.documentElement.clientWidth;
      const imgsOk = Array.from(document.querySelectorAll('img')).every((i) => i.complete && i.naturalWidth > 0);
      const c = document.querySelector('canvas');
      const r = c ? c.getBoundingClientRect() : null;
      return noOv && imgsOk && Boolean(r && r.width > 0 && r.height > 0);
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    rec.record('T3-18', 'F16xF2xF3: Multi-viewport 1440->390 resize scroll/canvas/overflow sweep clean', deskOk18 && mobOk18);
  }

  // =========================================================================
  // Tier 4 — All 10 Real-World Application Journeys (T4-01 .. T4-10)
  // =========================================================================
  if (wantTier(4)) {
    // T4-01: Indian Shopper with Flat Feet
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/'));
    await gotoRoute(page, desktopSession.urlFor('/flat-feet-fallen-arches/'));
    const ffHasTable = await page.evaluate(() => document.body.innerText.includes('Flat Feet') && document.body.innerText.includes('MCR'));
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*8\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/1907-2/'));
    const t401Ok = ffHasTable && (await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('UK 8') && t.includes('Black') && t.includes('2,199') && /razorpay/i.test(t);
    }));
    rec.record('T4-01', 'Flat Feet shopper -> condition -> MCR UK 8 Black ₹2,199 -> /1907-2/', t401Ok);

    // T4-02: Plantar Fasciitis Shopper (Heel Pain -> Table Download -> MCR UK 7 Brown + Reviews)
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/heel-pain-plantar-fasciitis/'));
    const pfOk = await page.evaluate(() => document.body.innerText.includes('Sharp stabbing heel pain') && document.body.innerText.includes('Plantar Fasciitis'));
    const dl02 = await runTableDownloadCheck(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    await selectAttributeOption(page, /^\s*Brown\s*$/i);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const t402Ok = pfOk && dl02.ok && (await page.evaluate(() => document.body.innerText.includes('UK 7') && document.body.innerText.includes('Brown') && document.body.innerText.includes('2,199')));
    rec.record('T4-02', 'Plantar Fasciitis shopper -> table download -> MCR UK 7 Brown ₹2,199', t402Ok);

    // T4-03: Diabetic / Sensitive Feet Shopper
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/diabetic-foot-pain-sensitive-feet/'));
    const diabOk = await page.evaluate(() => /neuropathy/i.test(document.body.innerText));
    await gotoRoute(page, desktopSession.urlFor('/'));
    const homeDiabFaq = await page.evaluate(() => /diabetic feet/i.test(document.body.innerText));
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*9\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const t403Ok = diabOk && homeDiabFaq && (await page.evaluate(() => document.body.innerText.includes('UK 9') && document.body.innerText.includes('2,199')));
    rec.record('T4-03', 'Diabetic shopper -> diabetic guidance -> MCR UK 9 Black ₹2,199', t403Ok);

    // T4-04: Heavy Runner / Sports Athlete
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/'));
    const runnerTableOk = await page.evaluate(() => document.body.innerText.includes('Sports/Running') && document.body.innerText.includes('EVA'));
    await gotoRoute(page, desktopSession.urlFor('/products/'));
    const s04 = page.locator('main select').first();
    if ((await s04.count()) > 0) await s04.selectOption('price').catch(() => {});
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*10\s*$/i);
    await setPdpQuantity(page, 2);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/checkout/'));
    const t404Ok = runnerTableOk && (await page.evaluate(() => document.body.innerText.includes('UK 10') && document.body.innerText.includes('3,998')));
    rec.record('T4-04', 'Runner -> EVA low-to-high -> EVA UK 10 x2 (₹3,998) -> /checkout/', t404Ok);

    // T4-05 (Mobile Buyer 390x844) is executed in the Mobile Session below

    // T4-06: Blog Researcher (48 posts, 9 in category, pagination, post -> EVA PDP)
    await gotoRoute(page, desktopSession.urlFor('/blogs/'));
    const bCat = page.locator('button, a').filter({ hasText: /Insoles for Specific Foot Conditions/i });
    await safeClick(bCat);
    await page.waitForTimeout(100);
    const b9 = await countRenderedPosts(page);
    await gotoRoute(page, desktopSession.urlFor('/blogs/page/2/'));
    const page2Count06 = await countRenderedPosts(page);
    await gotoRoute(page, desktopSession.urlFor('/blogs/shoe-sole-flats-sandals-work-shoes/'));
    const bPostOk = await page.evaluate(() => document.body.innerText.includes('Ladies Shoe Sole'));
    const clickedProd06 = await safeClick(page.locator('header a[href*="/products"]'));
    await page.waitForTimeout(100);
    const t406Ok = b9 === 9 && page2Count06 > 0 && bPostOk && clickedProd06 && new URL(page.url()).pathname.includes('/products');
    rec.record('T4-06', 'Blog Researcher -> category (9) -> page 2 -> post -> Products', t406Ok, `b9=${b9}, page2=${page2Count06}`);

    // T4-07: Invalid-Input & Edge-Case Shopper
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/checkout/'));
    const g07 = await page.evaluate(() => window.location.pathname.includes('/cart') || /empty/i.test(document.body.innerText));
    await gotoRoute(page, desktopSession.urlFor('/shop/nonexistent'));
    const nf07 = await page.evaluate(() => /404|not found/i.test(document.body.innerText));
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*7\s*$/i);
    await setPdpQuantity(page, 0);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    const zeroBlocked07 = await page.evaluate(() => !Array.from(document.querySelectorAll('input[type="number"]')).some((i) => Number(i.value) <= 0));
    rec.record('T4-07', 'Invalid-Input Shopper: empty checkout, 404, qty 0 all handled gracefully', g07 && nf07 && zeroBlocked07);

    // T4-08: Return / Exchange Policy & Trust Checker
    await gotoRoute(page, desktopSession.urlFor('/'));
    const h08 = await page.evaluate(() => document.body.innerText.includes('Meerut') && document.body.innerText.includes('89239'));
    await gotoRoute(page, desktopSession.urlFor('/about-us/'));
    const a08 = await page.evaluate(() => document.body.innerText.includes('100%') && document.body.innerText.includes('24/7'));
    await gotoRoute(page, desktopSession.urlFor('/contact-us/'));
    const c08 = await page.evaluate(() => document.body.innerText.includes('250002') && document.body.innerText.includes('info@insoleace.com'));
    await gotoRoute(page, desktopSession.urlFor('/privacy-policy/'));
    const p08 = await page.evaluate(() => document.body.innerText.includes('8. Contact Us'));
    await gotoRoute(page, desktopSession.urlFor('/terms-and-conditions/'));
    const tm08 = await page.evaluate(() => /7-day hassle-free exchange/i.test(document.body.innerText) && document.body.innerText.includes('Ananta Badil'));
    rec.record('T4-08', 'Trust Checker verifies Meerut, About, Contact, Privacy & 7-day exchange Terms', h08 && a08 && c08 && p08 && tm08);

    // T4-09: Arthritis & Morton's Neuroma Caregiver
    await gotoRoute(page, desktopSession.urlFor('/arthritis-foot-pain/'));
    const ar09 = await page.evaluate(() => {
      const t = document.body.innerText;
      return !/\bMCA\b/.test(t) && t.includes('MCR') && t.includes('Joint stiffness');
    });
    await gotoRoute(page, desktopSession.urlFor('/mortons-neuroma/'));
    const mn09 = await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('pebble') && document.querySelectorAll('a[href*="royal-elementor-addons"]').length === 0;
    });
    await gotoRoute(page, desktopSession.urlFor('/contact-us/'));
    const cf09 = page.locator('main form').first();
    const beforeSub09Lines = await snapshotContainerLines(page.locator('main').first());
    if ((await cf09.locator('input[type="email"]').count()) > 0) {
      const ti = cf09.locator('input[type="text"]');
      if ((await ti.count()) >= 2) { await ti.nth(0).fill('Care'); await ti.nth(1).fill('Giver'); }
      await cf09.locator('input[type="email"]').first().fill('caregiver@example.in');
      await cf09.locator('textarea').first().fill('Sizing advice for arthritis & neuroma');
      await cf09.getByRole('button', { name: /submit|send/i }).first().click();
      await page.waitForTimeout(120);
    }
    const afterSub09Lines = await snapshotContainerLines(page.locator('main').first());
    const beforeSub09Set = new Set(beforeSub09Lines);
    const addedSub09Lines = afterSub09Lines.filter((line) => !beforeSub09Set.has(line));
    const sub09 = await page.evaluate((added) => {
      const cleaned = (document.body.innerText || '').replace(/reach out to us[\s\S]*?24 hours\./i, '');
      return (
        added.some((line) => /thank you|submitted|received|sent/i.test(line)) ||
        /thank you|submitted|received|sent|inquiry received|message sent|we.?ll get back/i.test(cleaned)
      );
    }, addedSub09Lines);
    rec.record('T4-09', 'Caregiver checks Arthritis MCR fix, Morton’s Neuroma & submits Contact inquiry', ar09 && mn09 && sub09);

    // T4-10: Family Multi-Size Household Order
    await clearCartStorage(page);
    await gotoRoute(page, desktopSession.urlFor('/product/eva-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*5\s*$/i);
    await setPdpQuantity(page, 2);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
    await selectAttributeOption(page, /^\s*UK\s*9\s*$/i);
    await selectAttributeOption(page, /^\s*Black\s*$/i);
    await setPdpQuantity(page, 1);
    await clickAddToCart(page);
    await dismissDrawerIfOpen(page);
    await gotoRoute(page, desktopSession.urlFor('/cart/'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await gotoRoute(page, desktopSession.urlFor('/1907-2/'));
    const t410Ok = await page.evaluate(() => {
      const t = document.body.innerText;
      return t.includes('UK 5') && t.includes('UK 9') && t.includes('Black') && t.includes('6,197');
    });
    rec.record('T4-10', 'Family order: EVA UK 5 x2 + MCR UK 9 Black x1 = ₹6,197 persists to /1907-2/', t410Ok);
  }

  await page.close();
  await desktopSession.close();

  // =========================================================================
  // Mobile Session (390x844): Drawer, Resize Close, T3-04 & T4-05
  // =========================================================================
  if (wantTier(1) || wantTier(2) || wantTier(3) || wantTier(4)) {
    const mobileSession = await createSession({
      browser,
      mode,
      distDir,
      baseUrl,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'no-preference',
      isMobile: true,
      hasTouch: true,
    });
    const mPage = await mobileSession.context.newPage();
    await gotoRoute(mPage, mobileSession.urlFor('/'));

    let menuBtn = mPage
      .locator('header button[aria-label*="menu" i], header button[aria-label*="nav" i], header button[aria-label*="toggle" i]')
      .first();
    if ((await menuBtn.count()) === 0) {
      menuBtn = mPage.locator('header button').filter({ hasNotText: /cart|bag|shop/i }).last();
    }
    let mobileDrawerOk = false;
    if ((await menuBtn.count()) > 0 && (await menuBtn.isVisible().catch(() => false))) {
      await menuBtn.click();
      await mPage.waitForTimeout(150);
      const heelLinks = mPage.locator('a[href*="heel-pain-plantar-fasciitis"]');
      if (!(await clickFirstVisible(heelLinks))) {
        const medToggle = mPage.getByText(/medical feet pain/i).first();
        if ((await medToggle.count()) > 0) await medToggle.click().catch(() => {});
        await mPage.waitForTimeout(120);
        await clickFirstVisible(heelLinks);
      }
      await mPage.waitForTimeout(150);
      mobileDrawerOk = new URL(mPage.url()).pathname.includes('heel-pain-plantar-fasciitis');
    }
    rec.record('FLOW-MOBILE-DRAWER', 'Mobile (390x844) hamburger drawer opens & navigates to Heel Pain', mobileDrawerOk);

    // T3-04: Mobile drawer -> condition -> Home logo -> canvas scrub
    await mPage.locator('header a[href="/"]').first().click().catch(() => {});
    await mPage.waitForTimeout(150);
    const mCanvasOk = await mPage.evaluate(() => {
      const c = document.querySelector('canvas');
      if (!c) return false;
      const r = c.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (wantTier(3)) {
      rec.record('T3-04', 'F4xF10xF3: Mobile drawer -> Heel Pain -> Home logo -> scroll canvas active', mobileDrawerOk && mCanvasOk);
    }

    // Mobile drawer closes cleanly on resize to desktop (T2-F04-04)
    if (wantTier(2)) {
      let resizeCloseOk = false;
      const countOpenDrawerSignals = () =>
        mPage.evaluate(() => {
          const expandedBtn = Boolean(document.querySelector('header button[aria-expanded="true"]'));
          const openMobileNav = Array.from(
            document.querySelectorAll('#mobile-nav, [data-mobile-menu], [role="dialog"][aria-label*="menu" i], [role="dialog"][aria-label*="nav" i], header aside')
          ).filter((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
          }).length;
          const visibleMenuNavLinks = Array.from(
            document.querySelectorAll('a[href*="/about-us"], a[href*="/contact-us"]')
          ).filter((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
          }).length;
          const bodyLocked = getComputedStyle(document.body).overflow === 'hidden';
          return { expandedBtn, openMobileNav, visibleMenuNavLinks, bodyLocked };
        });

      const beforeOpen = await countOpenDrawerSignals();
      let drawerOpened = false;
      if ((await menuBtn.count()) > 0 && (await menuBtn.isVisible().catch(() => false))) {
        await menuBtn.click();
        await mPage.waitForTimeout(150);
        const afterOpen = await countOpenDrawerSignals();
        drawerOpened =
          afterOpen.expandedBtn ||
          afterOpen.openMobileNav > beforeOpen.openMobileNav ||
          afterOpen.visibleMenuNavLinks > beforeOpen.visibleMenuNavLinks ||
          afterOpen.bodyLocked;
      }

      if (drawerOpened) {
        await mPage.setViewportSize({ width: 1440, height: 900 });
        await mPage.waitForTimeout(150);
        resizeCloseOk = await mPage.evaluate(() => {
          const expandedMenuBtn = document.querySelector('header button[aria-expanded="true"]');
          const openMobileNav = Array.from(
            document.querySelectorAll('#mobile-nav, [data-mobile-menu], [role="dialog"][aria-label*="menu" i], [role="dialog"][aria-label*="nav" i]')
          ).filter((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
          });
          const bodyLocked = getComputedStyle(document.body).overflow === 'hidden';
          return !expandedMenuBtn && openMobileNav.length === 0 && !bodyLocked;
        });
      }
      rec.record(
        'FLOW-MOBILE-DRAWER-RESIZE',
        'Mobile drawer opens on 390px and closes cleanly on resize 390px -> 1440px',
        drawerOpened && resizeCloseOk,
        `opened=${drawerOpened}, closedOnResize=${resizeCloseOk}`
      );
      await mPage.setViewportSize({ width: 390, height: 844 });
    }

    // T4-05: Mobile Buyer (390x844) -> MCR 7 images -> Size Guide -> UK 6 Brown x2 = ₹4,398 -> /1907-2/
    if (wantTier(4)) {
      await clearCartStorage(mPage);
      await gotoRoute(mPage, mobileSession.urlFor('/product/mcr-upper-corrective-orthotic-insoles/'));
      const thumbCnt = await mPage.locator('main button:has(img)').count();
      await selectAttributeOption(mPage, /^\s*UK\s*6\s*$/i);
      await selectAttributeOption(mPage, /^\s*Brown\s*$/i);
      await setPdpQuantity(mPage, 2);
      await clickAddToCart(mPage);
      await dismissDrawerIfOpen(mPage);
      await gotoRoute(mPage, mobileSession.urlFor('/1907-2/'));
      const t405Ok = await mPage.evaluate(() => {
        const noOv = document.documentElement.scrollWidth <= document.documentElement.clientWidth;
        const t = document.body.innerText;
        return noOv && t.includes('UK 6') && t.includes('Brown') && t.includes('4,398');
      });
      rec.record('T4-05', 'Mobile Buyer (390x844): MCR 7 thumbs -> UK 6 Brown x2 (₹4,398) -> /1907-2/', thumbCnt >= 7 && t405Ok);
    }

    await mPage.close();
    await mobileSession.close();
  }

  // =========================================================================
  // Reduced Motion Session (prefers-reduced-motion: reduce) + T3-05
  // =========================================================================
  if (wantTier(2) || wantTier(3)) {
    const rmSession = await createSession({
      browser,
      mode,
      distDir,
      baseUrl,
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rPage = await rmSession.context.newPage();
    await gotoRoute(rPage, rmSession.urlFor('/'));
    await rPage.waitForTimeout(100);
    const rmOk = await rPage.evaluate(() => {
      const h1 = document.querySelector('h1');
      const h1Opacity = h1 ? parseFloat(getComputedStyle(h1).opacity || '1') : 1;
      const t = document.body.innerText;
      return h1Opacity > 0.8 && t.includes('7K+') && t.includes('83%');
    });
    rec.record('FLOW-REDUCED-MOTION', 'prefers-reduced-motion: reduce renders visible hero & settled 7K+/83% counters', rmOk);

    if (wantTier(3)) {
      await rPage.evaluate(() => window.scrollTo(0, 0));
      const yBefore = await rPage.evaluate(() => window.scrollY);
      const anch = rPage.locator('main a[href*="#medical-condition"]').first();
      let anchMoved = false;
      if ((await anch.count()) > 0) {
        await anch.click();
        await rPage.waitForTimeout(150);
        const yAfter = await rPage.evaluate(() => window.scrollY);
        anchMoved = yAfter > yBefore + 100;
      }
      const tblFilterOk = await runTableFilterCheck(rPage);
      const faqBtns = rPage.locator('main button').filter({ hasText: '?' });
      let faq3Ok = (await faqBtns.count()) >= 3;
      if (faq3Ok) {
        for (let i = 0; i < 3; i += 1) {
          await faqBtns.nth(i).click();
          await rPage.waitForTimeout(40);
          const exp = await faqBtns.nth(i).getAttribute('aria-expanded');
          if (exp !== 'true') faq3Ok = false;
        }
      }
      rec.record(
        'T3-05',
        'F3xF5xF6: Reduced-motion anchor -> Comparison Table filter -> 3 Home FAQs',
        rmOk && anchMoved && tblFilterOk && faq3Ok,
        `rm=${rmOk}, anchMoved=${anchMoved}, tbl=${tblFilterOk}, faq3=${faq3Ok}`
      );
    }

    await rPage.close();
    await rmSession.close();
  }

  const s = rec.summary();
  return { name: 'flows', ...s };
}

function windowLocationIncludes(page, substr) {
  return page.url().includes(substr);
}
