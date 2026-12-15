import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, createSession } from './harness.mjs';

function routeToSlug(route) {
  if (route === '/' || !route) return 'home';
  return route
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function analyzePngVariance(page, pngBuffer) {
  const b64 = pngBuffer.toString('base64');
  return page.evaluate(async (base64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width || 1;
    c.height = img.naturalHeight || img.height || 1;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const step = Math.max(4, Math.floor(data.length / 4 / 800) * 4);
    const samples = new Set();
    let nonTransparent = 0;
    for (let i = 0; i < data.length; i += step) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a > 0) nonTransparent += 1;
      samples.add(`${r >> 3},${g >> 3},${b >> 3},${a >> 3}`);
    }
    return {
      width: c.width,
      height: c.height,
      distinctSamples: samples.size,
      nonTransparent,
    };
  }, b64);
}

async function sampleMotionSignatures(page) {
  return page.evaluate(() => {
    const els = Array.from(
      document.querySelectorAll('main section, main [data-reveal], main h1, main h2, main article, main > div > div')
    ).slice(0, 40);
    return els.map((el, idx) => {
      const cs = getComputedStyle(el);
      return `${idx}:${cs.opacity}:${cs.transform}`;
    });
  });
}

async function inspectLayoutAndOverlap(page) {
  return page.evaluate(() => {
    const docEl = document.documentElement;
    const clientWidth = docEl.clientWidth;
    const scrollWidth = docEl.scrollWidth;
    const overflowPx = Math.max(0, scrollWidth - clientWidth);

    const mainEl = document.querySelector('main');
    const flowOverflowIssues = [];
    if (mainEl) {
      const mainCs = getComputedStyle(mainEl);
      if (mainCs.overflowX === 'visible' && mainEl.scrollWidth > clientWidth + 3) {
        flowOverflowIssues.push({
          tag: 'main',
          scrollWidth: mainEl.scrollWidth,
          clientWidth,
        });
      }
      for (const sec of Array.from(document.querySelectorAll('main > section, main > div'))) {
        const cs = getComputedStyle(sec);
        if (cs.overflowX === 'visible' && sec.scrollWidth > clientWidth + 3) {
          flowOverflowIssues.push({
            tag: sec.tagName.toLowerCase(),
            scrollWidth: sec.scrollWidth,
            clientWidth,
          });
        }
      }
    }

    const rectOverlap = (a, b) => {
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return x * y;
    };

    const isVisible = (el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    // 1. Sticky header vs hero H1 / primary CTA at scrollY = 0
    let headerOverlapIssues = [];
    const header = document.querySelector('header');
    if (header && isVisible(header)) {
      const hRect = header.getBoundingClientRect();
      const targets = Array.from(document.querySelectorAll('main h1, main a[href], main button')).filter(isVisible).slice(0, 6);
      for (const t of targets) {
        const tRect = t.getBoundingClientRect();
        if (tRect.top >= 0 && tRect.top < window.innerHeight) {
          const area = rectOverlap(hRect, tRect);
          if (area > 4) {
            headerOverlapIssues.push({
              tag: t.tagName.toLowerCase(),
              text: (t.innerText || '').trim().slice(0, 40),
              area: Math.round(area),
            });
          }
        }
      }
    }

    // 2. Clipped / truncated interactive controls or headings
    const clippedIssues = [];
    const clipTargets = Array.from(
      document.querySelectorAll('button, a[role="button"], nav a, main a[href], h1, h2, h3')
    );
    for (const el of clipTargets) {
      if (!isVisible(el)) continue;
      const label = (el.innerText || el.getAttribute('aria-label') || '').trim();
      if (!label) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (r.width < 12 || r.height < 12) continue;
      if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 3) {
        clippedIssues.push({
          tag: el.tagName.toLowerCase(),
          text: label.slice(0, 40),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        });
      }
    }

    // 3. Overlapping sibling cards inside grid/flex card containers
    const overlapIssues = [];
    const containers = Array.from(document.querySelectorAll('main div, main section, main ul')).filter((el) => {
      const cs = getComputedStyle(el);
      return (cs.display === 'grid' || cs.display === 'flex') && el.children.length >= 2 && el.children.length <= 24;
    });
    for (const container of containers) {
      const children = Array.from(container.children).filter((ch) => {
        if (!isVisible(ch)) return false;
        const cs = getComputedStyle(ch);
        return cs.position !== 'absolute' && cs.position !== 'fixed' && cs.position !== 'sticky';
      });
      for (let i = 0; i < children.length; i += 1) {
        const r1 = children[i].getBoundingClientRect();
        if (r1.width < 20 || r1.height < 20) continue;
        for (let j = i + 1; j < children.length; j += 1) {
          const r2 = children[j].getBoundingClientRect();
          if (r2.width < 20 || r2.height < 20) continue;
          const area = rectOverlap(r1, r2);
          if (area > 4) {
            overlapIssues.push({
              a: (children[i].innerText || children[i].tagName).trim().slice(0, 30),
              b: (children[j].innerText || children[j].tagName).trim().slice(0, 30),
              area: Math.round(area),
            });
          }
        }
      }
    }

    // 4. Typography check
    const h1 = Array.from(document.querySelectorAll('h1')).find(isVisible);
    const bodyFontSize = parseFloat(getComputedStyle(document.body).fontSize || '16');
    const h1FontSize = h1 ? parseFloat(getComputedStyle(h1).fontSize || '0') : null;

    return {
      clientWidth,
      scrollWidth,
      overflowPx,
      flowOverflowIssues: flowOverflowIssues.slice(0, 10),
      headerOverlapIssues,
      clippedIssues: clippedIssues.slice(0, 10),
      overlapIssues: overlapIssues.slice(0, 10),
      fontsLoaded: document.fonts ? document.fonts.status : 'unknown',
      bodyFontSize,
      h1FontSize,
    };
  });
}

async function inspectMediaElements(page, route) {
  const isProductRoute = route.startsWith('/product/');
  const imgResults = await page.evaluate((checkAlt) => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const broken = [];
    const placeholders = [];
    const missingAlt = [];
    const externalCdn = [];

    for (const img of imgs) {
      const src = img.currentSrc || img.getAttribute('src') || '';
      const alt = (img.getAttribute('alt') || '').trim();
      const cs = getComputedStyle(img);
      const visible = cs.display !== 'none' && cs.visibility !== 'hidden';
      if (!img.complete || img.naturalWidth === 0) {
        broken.push({ src, alt, visible });
      }
      if (/placeholder\.png/i.test(src)) {
        placeholders.push(src);
      }
      if (/i0\.wp\.com|c0\.wp\.com|insoleace\.com\/wp-content/i.test(src)) {
        externalCdn.push(src);
      }
      if (checkAlt && visible && !alt) {
        missingAlt.push(src);
      }
    }

    return {
      total: imgs.length,
      broken,
      placeholders,
      missingAlt,
      externalCdn,
    };
  }, isProductRoute);

  // Inspect <video> elements by scrolling each into view and waiting for readyState >= 2
  const videoCount = await page.locator('video').count();
  const videos = [];
  for (let i = 0; i < videoCount; i += 1) {
    const loc = page.locator('video').nth(i);
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForFunction(
      (idx) => {
        const v = document.querySelectorAll('video')[idx];
        return Boolean(v && (v.readyState >= 2 || v.error));
      },
      i,
      { timeout: 3500 }
    ).catch(() => {});

    const info = await page.evaluate((idx) => {
      const v = document.querySelectorAll('video')[idx];
      if (!v) return null;
      const sources = Array.from(v.querySelectorAll('source')).map((s) => s.getAttribute('src') || '');
      return {
        src: v.currentSrc || v.getAttribute('src') || '',
        sources,
        poster: v.getAttribute('poster') || '',
        readyState: v.readyState,
        videoWidth: v.videoWidth,
        videoHeight: v.videoHeight,
        error: v.error ? `${v.error.code}:${v.error.message || ''}` : null,
      };
    }, i);
    if (info) videos.push(info);
  }

  return { imgs: imgResults, videos };
}

async function captureCanvasFrame(page, idx) {
  const direct = await page.evaluate((i) => {
    const c = document.querySelectorAll('canvas')[i];
    if (!c || c.width <= 0 || c.height <= 0) return { ok: false };
    let hasWebGL = false;
    try {
      const ctx2d = c.getContext('2d');
      if (!ctx2d) {
        hasWebGL = Boolean(c.getContext('webgl2') || c.getContext('webgl'));
      }
    } catch {
      hasWebGL = false;
    }
    try {
      const dataUrl = c.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1] || '';
      return { ok: Boolean(base64), base64, hasWebGL, method: 'toDataURL' };
    } catch (err) {
      return { ok: false, tainted: true, hasWebGL, error: String(err) };
    }
  }, idx).catch(() => ({ ok: false }));

  if (direct && direct.ok && direct.base64) {
    const buf = Buffer.from(direct.base64, 'base64');
    const variance = await analyzePngVariance(page, buf).catch(() => ({
      distinctSamples: 0,
      nonTransparent: 0,
    }));
    if (!(direct.hasWebGL && variance.nonTransparent === 0)) {
      return { buffer: buf, variance, method: 'toDataURL' };
    }
  }

  // Fallback for tainted or non-preserved WebGL canvas: non-occluded clip below sticky header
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
    const right = Math.min(window.innerWidth, r.right);
    const bottom = Math.min(window.innerHeight, r.bottom);
    const width = Math.floor(right - left);
    const height = Math.floor(bottom - top);
    if (width <= 4 || height <= 4) return null;
    return { x: Math.floor(left), y: Math.floor(top), width, height };
  }, idx).catch(() => null);

  if (!clip) return null;
  const shot = await page.screenshot({ type: 'png', clip }).catch(() => null);
  if (!shot) return null;
  const variance = await analyzePngVariance(page, shot).catch(() => ({
    distinctSamples: 0,
    nonTransparent: 0,
  }));
  return { buffer: shot, variance, method: 'clip' };
}

async function inspectCanvasesAtCheckpoints(page, scrollToFraction) {
  const canvasCount = await page.locator('canvas').count();
  if (canvasCount === 0) return { count: 0, canvases: [] };

  const canvases = [];
  for (let i = 0; i < canvasCount; i += 1) {
    const loc = page.locator('canvas').nth(i);
    const box = await loc.boundingBox();
    if (!box || box.width <= 0 || box.height <= 0) {
      canvases.push({
        index: i,
        box: box || { width: 0, height: 0 },
        hashes: [],
        uniqueHashes: 0,
        reverseRewound: false,
        variance: { distinctSamples: 0, nonTransparent: 0 },
        ok: false,
      });
      continue;
    }

    const hashes = [];
    let bestVariance = { distinctSamples: 0, nonTransparent: 0 };

    // Scroll to canvas container start, mid, and end to observe scrub frames
    const containerRange = await page.evaluate((idx) => {
      const c = document.querySelectorAll('canvas')[idx];
      if (!c) return { startY: 0, endY: 0 };
      const host = c.closest('section') || c.parentElement || c;
      const rect = host.getBoundingClientRect();
      const absTop = rect.top + window.scrollY;
      const height = Math.max(host.scrollHeight, rect.height);
      const startY = Math.max(0, absTop - window.innerHeight * 0.2);
      const endY = Math.max(startY + 200, absTop + height - window.innerHeight * 0.5);
      return { startY, endY };
    }, i);

    for (const frac of [0.1, 0.5, 0.9]) {
      const targetY = Math.round(
        containerRange.startY + (containerRange.endY - containerRange.startY) * frac
      );
      await scrollToFraction(null, targetY);
      const inView = await page.evaluate((idx) => {
        const c = document.querySelectorAll('canvas')[idx];
        if (!c) return false;
        const r = c.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight;
      }, i);
      if (!inView) {
        await loc.scrollIntoViewIfNeeded().catch(() => {});
      }
      await page.waitForTimeout(220);

      const frame = await captureCanvasFrame(page, i);
      if (frame && frame.buffer) {
        hashes.push(sha256(frame.buffer));
        if (frame.variance.distinctSamples > bestVariance.distinctSamples) {
          bestVariance = frame.variance;
        }
      }
    }

    // Reverse scroll check (90% -> 10%)
    const revY = Math.round(
      containerRange.startY + (containerRange.endY - containerRange.startY) * 0.1
    );
    await scrollToFraction(null, revY);
    await page.waitForTimeout(200);
    const revFrame = await captureCanvasFrame(page, i);
    const revHash = revFrame && revFrame.buffer ? sha256(revFrame.buffer) : null;
    const reverseMatchesOrChanged = Boolean(revHash && hashes.length >= 3 && (revHash !== hashes[2] || new Set(hashes).size === 1));

    const uniqueHashes = new Set(hashes).size;
    canvases.push({
      index: i,
      box: { width: Math.round(box.width), height: Math.round(box.height) },
      hashes,
      uniqueHashes,
      reverseRewound: reverseMatchesOrChanged && uniqueHashes >= 2,
      variance: bestVariance,
      ok: box.width > 0 && box.height > 0 && bestVariance.distinctSamples > 1 && bestVariance.nonTransparent > 0,
    });
  }

  return { count: canvasCount, canvases };
}

async function waitForAppReady(page, timeout = 5000) {
  await page.waitForFunction(
    () => {
      const m = document.querySelector('main');
      return (m ? m.innerText : document.body?.innerText || '').trim().length > 0;
    },
    { timeout }
  ).catch(() => {});
  await page.waitForTimeout(150);
}

export async function runVisualMotionInspection({
  browser,
  mode,
  distDir,
  baseUrl,
  snapshot,
  outDir,
  routeFilter = '',
  runSmoke = true,
  runMotion = true,
}) {
  const checks = [];
  const screenshots = [];
  const mediaSummary = [];
  const record = (id, title, ok, detail = '') => {
    checks.push({ id, title, ok: Boolean(ok), detail });
  };

  const shouldRunRoute = (r) => {
    if (!routeFilter) return true;
    if (routeFilter === '/') return r === '/';
    return r === routeFilter || r.includes(routeFilter);
  };
  const smokeRoutes = snapshot.routes.primary.filter(shouldRunRoute);
  const screenshotSet = new Set(snapshot.routes.screenshots);

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, isMobile: false, hasTouch: false },
    { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  ];

  for (const vp of viewports) {
    const vpShotDir = ensureDir(path.join(outDir, 'screenshots', vp.name));
    const session = await createSession({
      browser,
      mode,
      distDir,
      baseUrl,
      viewport: { width: vp.width, height: vp.height },
      reducedMotion: 'no-preference',
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
    });

    const page = await session.context.newPage();

    for (const route of smokeRoutes) {
      session.resetAudit();
      const res = await page.goto(session.urlFor(route), {
        waitUntil: 'domcontentloaded',
        timeout: 20000,
      });
      await waitForAppReady(page);
      const status = res ? res.status() : 0;

      // Check initial layout at scrollY = 0
      const initialLayout = await inspectLayoutAndOverlap(page);
      record(
        `INSPECT-STATUS-${vp.name}-${route}`,
        `[${vp.name}] ${route} loads HTTP 200`,
        status === 200,
        `status=${status}`
      );

      record(
        `INSPECT-HEADER-${vp.name}-${route}`,
        `[${vp.name}] ${route} header does not overlap hero H1/CTA at scrollY=0`,
        initialLayout.headerOverlapIssues.length === 0,
        JSON.stringify(initialLayout.headerOverlapIssues)
      );

      // Smooth scroll probe on Home desktop/mobile
      let smoothScrollOk = true;
      let smoothSamples = [];
      if (runMotion && route === '/') {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(100);
        await page.mouse.wheel(0, 360);
        for (const waitMs of [40, 80, 120, 180]) {
          await page.waitForTimeout(waitMs);
          const y = await page.evaluate(() => Math.round(window.scrollY));
          smoothSamples.push(y);
        }
        if (smoothSamples[smoothSamples.length - 1] === 0) {
          await page.evaluate(() => window.scrollTo({ top: 360, behavior: 'smooth' }));
          for (const waitMs of [60, 120, 200]) {
            await page.waitForTimeout(waitMs);
            const y = await page.evaluate(() => Math.round(window.scrollY));
            smoothSamples.push(y);
          }
        }
        const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        smoothScrollOk = docHeight <= vp.height || smoothSamples.some((y) => y > 0);
        record(
          `INSPECT-SMOOTH-${vp.name}-${route}`,
          `[${vp.name}] ${route} smooth scroll progresses scrollY`,
          smoothScrollOk,
          `samples=${JSON.stringify(smoothSamples)}`
        );
      }

      // Scroll sweep 0% -> 100% + checkpoints + motion signatures
      const totalHeight = await page.evaluate(() =>
        Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)
      );
      const maxScroll = Math.max(0, totalHeight - vp.height);
      const captureShots = runMotion && screenshotSet.has(route);
      const checkpointTargets = new Set([0, 25, 50, 75, 100]);
      const motionSnapshots = [];
      const scrollPositions = [];

      const scrollToTarget = async (frac, explicitY = null) => {
        const y = explicitY !== null ? explicitY : Math.round(maxScroll * (frac / 100));
        await page.evaluate((pos) => window.scrollTo(0, pos), y);
        await page.waitForTimeout(captureShots || route === '/' ? 110 : 60);
        return page.evaluate(() => Math.round(window.scrollY));
      };

      const stepPcts = runMotion && (captureShots || route === '/')
        ? [0, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100]
        : [0, 33, 66, 100];

      for (const pct of stepPcts) {
        const actualY = await scrollToTarget(pct);
        scrollPositions.push(actualY);
        if (runMotion && (pct === 0 || pct === 50 || pct === 100)) {
          motionSnapshots.push(await sampleMotionSignatures(page));
        }
        if (captureShots && checkpointTargets.has(pct)) {
          const slug = routeToSlug(route);
          const tag = String(pct).padStart(2, '0');
          const shotPath = path.join(vpShotDir, `${slug}__${tag}.png`);
          await page.screenshot({ path: shotPath, fullPage: false });
          screenshots.push({
            viewport: vp.name,
            route,
            checkpoint: `${pct}%`,
            path: shotPath,
          });
        }
      }

      let domMotionDeltas = 0;
      if (runMotion && (maxScroll > 100 || route === '/')) {
        const moved = maxScroll > 100 && scrollPositions[scrollPositions.length - 1] > 0;
        record(
          `INSPECT-SCROLL-SWEEP-${vp.name}-${route}`,
          `[${vp.name}] ${route} scroll sweep advances toward maxScroll (${maxScroll}px)`,
          moved,
          `positions=${JSON.stringify(scrollPositions)}`
        );

        if (route === '/' && motionSnapshots.length >= 2) {
          const s0 = motionSnapshots[0];
          const sLast = motionSnapshots[motionSnapshots.length - 1];
          for (let k = 0; k < Math.min(s0.length, sLast.length); k += 1) {
            if (s0[k] !== sLast[k]) domMotionDeltas += 1;
          }
        }
      }

      // RevealSection visibility & typography hierarchy checks after scroll
      if (runMotion && (route === '/' || route === '/about-us/')) {
        const revealStuck = await page.evaluate(() => {
          const headings = Array.from(document.querySelectorAll('main h1, main h2, main section'));
          return headings.filter((el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return cs.display !== 'none' && r.height > 10 && Number(cs.opacity) < 0.2;
          }).length;
        });
        record(
          `INSPECT-REVEAL-VISIBLE-${vp.name}-${route}`,
          `[${vp.name}] ${route} reveal sections/headings settle visible after scroll`,
          revealStuck === 0,
          `stuckZeroOpacity=${revealStuck}`
        );
      }

      if (runMotion && route === '/') {
        const typoOk =
          Boolean(initialLayout.h1FontSize) &&
          initialLayout.h1FontSize > initialLayout.bodyFontSize * 1.35 &&
          initialLayout.fontsLoaded !== 'error';
        record(
          `INSPECT-TYPOGRAPHY-${vp.name}-${route}`,
          `[${vp.name}] ${route} editorial typography hierarchy (H1 > 1.35x body) & fonts loaded`,
          typoOk,
          `h1=${initialLayout.h1FontSize}, body=${initialLayout.bodyFontSize}, fonts=${initialLayout.fontsLoaded}`
        );
      }

      // Media integrity (post-scroll so lazy media loads)
      const media = await inspectMediaElements(page, route);
      mediaSummary.push({ viewport: vp.name, route, imgCount: media.imgs.total, videoCount: media.videos.length });

      if (runSmoke) {
        record(
          `INSPECT-IMAGES-${vp.name}-${route}`,
          `[${vp.name}] ${route} all ${media.imgs.total} <img> elements loaded locally without placeholders`,
          media.imgs.broken.length === 0 &&
            media.imgs.placeholders.length === 0 &&
            media.imgs.externalCdn.length === 0 &&
            media.imgs.missingAlt.length === 0,
          `broken=${JSON.stringify(media.imgs.broken)}, placeholders=${media.imgs.placeholders.length}, externalCdn=${media.imgs.externalCdn.length}, missingAlt=${media.imgs.missingAlt.length}`
        );

        const brokenVideos = media.videos.filter(
          (v) => v.readyState < 2 || v.videoWidth <= 0 || v.videoHeight <= 0 || Boolean(v.error)
        );
        const hasDualFormatHome = route === '/'
          ? media.videos.some((v) => {
              const allSrc = [...(v.sources || []), v.src].join(' ').toLowerCase();
              return allSrc.includes('.mp4') && allSrc.includes('.webm') && Boolean(v.poster);
            })
          : true;
        const requireHomeVideo = route === '/' ? media.videos.length >= 1 && hasDualFormatHome : true;
        record(
          `INSPECT-VIDEOS-${vp.name}-${route}`,
          `[${vp.name}] ${route} <video> elements readyState>=2 & videoWidth>0 (${media.videos.length} found)`,
          requireHomeVideo && brokenVideos.length === 0,
          `dualFormat=${hasDualFormatHome}, videos=${JSON.stringify(media.videos)}`
        );
      }

      // Canvas compositor & scroll frame delta inspection
      let canvasScrollChanged = false;
      if (runMotion) {
        const canvasReport = await inspectCanvasesAtCheckpoints(page, scrollToTarget);
        if (canvasReport.count > 0 || route === '/') {
          const allCanvasesOk =
            canvasReport.count > 0 &&
            canvasReport.canvases.every((c) => c.ok);
          canvasScrollChanged =
            canvasReport.count > 0 &&
            canvasReport.canvases.every((c) => c.uniqueHashes >= 2 && c.reverseRewound);
          const scrollCanvasCheck = route === '/' ? canvasScrollChanged : true;

          record(
            `INSPECT-CANVAS-${vp.name}-${route}`,
            `[${vp.name}] ${route} <canvas> non-empty & scroll-scrubbed (${canvasReport.count} found)`,
            allCanvasesOk && scrollCanvasCheck,
            JSON.stringify(canvasReport.canvases.map((c) => ({
              index: c.index,
              box: c.box,
              uniqueHashes: c.uniqueHashes,
              reverseRewound: c.reverseRewound,
              variance: c.variance,
              ok: c.ok,
            })))
          );
        }

        if (route === '/') {
          record(
            `INSPECT-MOTION-DELTAS-${vp.name}-${route}`,
            `[${vp.name}] ${route} exhibits active scroll-driven transform/opacity or canvas motion`,
            domMotionDeltas > 0 || canvasScrollChanged,
            `domMotionDeltas=${domMotionDeltas}, canvasScrollChanged=${canvasScrollChanged}`
          );
        }
      }

      // Scroll back to 0 and run final layout/overflow/clipping/overlap check
      await scrollToTarget(0, 0);
      const layout = await inspectLayoutAndOverlap(page);
      record(
        `INSPECT-OVERFLOW-${vp.name}-${route}`,
        `[${vp.name}] ${route} zero horizontal overflow (${layout.scrollWidth} <= ${layout.clientWidth})`,
        layout.overflowPx === 0 && layout.flowOverflowIssues.length === 0,
        `overflowPx=${layout.overflowPx}, flowOverflow=${JSON.stringify(layout.flowOverflowIssues)}`
      );

      if (runMotion) {
        record(
          `INSPECT-CLIP-OVERLAP-${vp.name}-${route}`,
          `[${vp.name}] ${route} zero clipped buttons/headings or overlapping sibling cards`,
          layout.clippedIssues.length === 0 && layout.overlapIssues.length === 0,
          `clipped=${JSON.stringify(layout.clippedIssues)}, overlap=${JSON.stringify(layout.overlapIssues)}`
        );
      }

      // Runtime console/page/network errors for this route
      const runtimeOk =
        session.audit.consoleErrors.length === 0 &&
        session.audit.pageErrors.length === 0 &&
        session.audit.localHttpErrors.length === 0 &&
        session.audit.requestFailures.length === 0 &&
        session.audit.forbiddenExternal.length === 0;
      record(
        `INSPECT-RUNTIME-${vp.name}-${route}`,
        `[${vp.name}] ${route} 0 console/page/HTTP>=400/forbidden-external errors`,
        runtimeOk,
        `console=${JSON.stringify(session.audit.consoleErrors)}, page=${JSON.stringify(session.audit.pageErrors)}, http=${JSON.stringify(session.audit.localHttpErrors)}, reqFail=${JSON.stringify(session.audit.requestFailures)}, forbidden=${JSON.stringify(session.audit.forbiddenExternal)}`
      );
    }

    await page.close();
    await session.close();
  }

  // Narrow (320x568) & Wide (1920x1080) boundary viewport checks on key routes
  if (runMotion) {
    const boundaryViewports = [
      { name: 'narrow-320', width: 320, height: 568, isMobile: true, hasTouch: true },
      { name: 'wide-1920', width: 1920, height: 1080, isMobile: false, hasTouch: false },
    ];
    const boundaryRoutes = ['/', '/products/', '/product/mcr-upper-corrective-orthotic-insoles/', '/cart/'].filter(shouldRunRoute);

    for (const bvp of boundaryViewports) {
      const session = await createSession({
        browser,
        mode,
        distDir,
        baseUrl,
        viewport: { width: bvp.width, height: bvp.height },
        reducedMotion: 'no-preference',
        isMobile: bvp.isMobile,
        hasTouch: bvp.hasTouch,
      });
      const page = await session.context.newPage();

      for (const route of boundaryRoutes) {
        await page.goto(session.urlFor(route), { waitUntil: 'domcontentloaded', timeout: 20000 });
        await waitForAppReady(page);
        const layout = await inspectLayoutAndOverlap(page);
        record(
          `INSPECT-BOUNDARY-${bvp.name}-${route}`,
          `[${bvp.name}] ${route} zero horizontal overflow & overlap`,
          layout.overflowPx === 0 && layout.flowOverflowIssues.length === 0 && layout.overlapIssues.length === 0,
          `scrollWidth=${layout.scrollWidth}, clientWidth=${layout.clientWidth}, flowOverflow=${JSON.stringify(layout.flowOverflowIssues)}, overlap=${JSON.stringify(layout.overlapIssues)}`
        );
      }

      await page.close();
      await session.close();
    }

    // Dynamic canvas resize boundary (1440x900 -> 390x844) on /
    if (shouldRunRoute('/')) {
      const resizeSession = await createSession({
        browser,
        mode,
        distDir,
        baseUrl,
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'no-preference',
      });
      const rPage = await resizeSession.context.newPage();
      await rPage.goto(resizeSession.urlFor('/'), { waitUntil: 'domcontentloaded', timeout: 20000 });
      await waitForAppReady(rPage);
      const canvasCount = await rPage.locator('canvas').count();
      let resizeOk = canvasCount > 0;
      if (canvasCount > 0) {
        await rPage.locator('canvas').first().scrollIntoViewIfNeeded().catch(() => {});
        await rPage.waitForTimeout(150);
        await rPage.setViewportSize({ width: 390, height: 844 });
        await rPage.waitForTimeout(250);
        for (let idx = 0; idx < canvasCount; idx += 1) {
          const cLoc = rPage.locator('canvas').nth(idx);
          await cLoc.scrollIntoViewIfNeeded().catch(() => {});
          await rPage.waitForTimeout(120);
          const box = await cLoc.boundingBox();
          const frame = await captureCanvasFrame(rPage, idx);
          const cOk = Boolean(
            box &&
              box.width > 0 &&
              box.height > 0 &&
              box.width <= 390 &&
              frame &&
              frame.variance.distinctSamples > 1 &&
              frame.variance.nonTransparent > 0
          );
          if (!cOk) resizeOk = false;
        }
      }
      record(
        'INSPECT-CANVAS-RESIZE',
        'Canvas adapts cleanly on dynamic resize 1440px -> 390px without clipping or blank frame',
        resizeOk,
        `canvasCount=${canvasCount}`
      );
      await rPage.close();
      await resizeSession.close();
    }

    // Verify screenshot artifacts were saved as valid non-empty PNGs
    if (shouldRunRoute('/')) {
      const allShotsValid =
        screenshots.length >= 2 &&
        screenshots.every((sc) => fs.existsSync(sc.path) && fs.statSync(sc.path).size > 200);
      record(
        'INSPECT-SCREENSHOTS-CAPTURED',
        `Visual rubric PNG screenshots saved cleanly (${screenshots.length} files)`,
        allShotsValid,
        `count=${screenshots.length}`
      );
    }
  }

  const passed = checks.filter((c) => c.ok).length;
  const failed = checks.length - passed;
  return {
    name: 'inspector',
    passed,
    failed,
    total: checks.length,
    checks,
    screenshots,
    mediaSummary,
  };
}
