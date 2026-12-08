import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export const VIRTUAL_ORIGIN = 'http://insoleace.local';

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const ASSET_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.css', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg',
  '.mp4', '.webm', '.json', '.woff', '.woff2', '.ttf', '.ico', '.csv', '.txt', '.xml', '.map',
]);

const ALLOWLISTED_OPTIONAL_HOSTS = new Set([
  'maps.google.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

export function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  const args = {
    dist: process.env.INSOLEACE_DIST_DIR || '',
    url: process.env.INSOLEACE_BASE_URL || '',
    snapshot: process.env.INSOLEACE_SNAPSHOT_DIR || '',
    out: process.env.INSOLEACE_E2E_OUT || '',
    tier: 'all',
    suite: 'all',
    route: '',
    headed: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--headed') {
      args.headed = true;
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token.startsWith('--') && token.includes('=')) {
      const eqIdx = token.indexOf('=');
      const key = token.slice(2, eqIdx);
      const val = token.slice(eqIdx + 1);
      if (key in args) {
        args[key] = key === 'headed' || key === 'help' ? val !== 'false' : val;
      }
    } else if (token.startsWith('--') && i + 1 < argv.length) {
      const key = token.slice(2);
      const val = argv[i + 1];
      if (key in args) {
        args[key] = val;
        i += 1;
      }
    }
  }
  return args;
}

export function resolvePlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = [];

  try {
    return require('playwright');
  } catch {
    // fallback chain below
  }

  if (process.env.PLAYWRIGHT_MODULE_PATH) {
    candidates.push(process.env.PLAYWRIGHT_MODULE_PATH);
  }
  if (process.env.NODE_PATH) {
    for (const entry of process.env.NODE_PATH.split(path.delimiter)) {
      if (entry.trim()) {
        candidates.push(path.join(entry.trim(), 'playwright'));
      }
    }
  }

  const localAppData = process.env.LOCALAPPDATA || '';
  if (localAppData) {
    candidates.push(
      path.join(localAppData, 'npm-cache', '_npx', '705bc6b22212b352', 'node_modules', 'playwright'),
      path.join(localAppData, 'npm-cache', '_npx', 'e41f203b7505f1fb', 'node_modules', 'playwright')
    );
    const npxCacheDir = path.join(localAppData, 'npm-cache', '_npx');
    if (fs.existsSync(npxCacheDir)) {
      for (const entry of fs.readdirSync(npxCacheDir)) {
        candidates.push(path.join(npxCacheDir, entry, 'node_modules', 'playwright'));
      }
    }
  }

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return require(candidate);
      }
    } catch {
      // keep trying
    }
  }

  throw new Error(
    'Unable to resolve `playwright`. Install `playwright` locally or set PLAYWRIGHT_MODULE_PATH / NODE_PATH.'
  );
}

function resolveChromiumExecutable(chromium, headed) {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH && fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  try {
    const defaultExe = chromium.executablePath();
    if (defaultExe && fs.existsSync(defaultExe)) {
      return undefined; // let Playwright use its exact default
    }
  } catch {
    // ignore and probe ms-playwright
  }

  const msPwDir = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(msPwDir)) {
    const entries = fs.readdirSync(msPwDir);
    if (!headed) {
      const shells = entries.filter((e) => e.startsWith('chromium_headless_shell-')).sort().reverse();
      for (const dir of shells) {
        const exe = path.join(msPwDir, dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe');
        if (fs.existsSync(exe)) return exe;
      }
    }
    const chromes = entries.filter((e) => e.startsWith('chromium-')).sort().reverse();
    for (const dir of chromes) {
      const exe = path.join(msPwDir, dir, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return undefined;
}

export async function launchBrowser({ outDir, headed = false }) {
  const resolvedOut = path.resolve(outDir);
  ensureDir(resolvedOut);
  const { chromium } = resolvePlaywright();
  const logFile = path.join(resolvedOut, 'chromium.log');
  const executablePath = resolveChromiumExecutable(chromium, headed);
  const origCwd = process.cwd();
  let browser;
  process.chdir(resolvedOut);
  try {
    browser = await chromium.launch({
      headless: !headed,
      ...(executablePath ? { executablePath } : {}),
      env: {
        ...process.env,
        CHROME_LOG_FILE: logFile,
      },
      args: ['--enable-logging', `--log-file=${logFile}`, '--log-level=3'],
    });
  } finally {
    process.chdir(origCwd);
  }
  return { browser, logFile };
}

export function classifyExternalUrl(requestUrl) {
  let parsed;
  try {
    parsed = new URL(requestUrl);
  } catch {
    return { classification: 'forbidden-external', host: 'invalid-url' };
  }

  const host = parsed.hostname.toLowerCase();
  if (ALLOWLISTED_OPTIONAL_HOSTS.has(host)) {
    return { classification: 'allowed-optional', host };
  }
  if (host === 'www.google.com' && parsed.pathname.startsWith('/maps')) {
    return { classification: 'allowed-optional', host };
  }
  return { classification: 'forbidden-external', host };
}

function resolveDistTarget(distDir, pathname) {
  const root = path.resolve(distDir);
  let decoded = '/';
  try {
    decoded = decodeURIComponent(pathname || '/');
  } catch {
    return { status: 400, filePath: null };
  }

  const cleanRel = decoded.replace(/^\/+/, '');
  const exactPath = path.resolve(root, cleanRel);
  if (exactPath !== root && !exactPath.startsWith(root + path.sep)) {
    return { status: 403, filePath: null };
  }

  if (fs.existsSync(exactPath)) {
    const st = fs.statSync(exactPath);
    if (st.isFile()) {
      return { status: 200, filePath: exactPath };
    }
    if (st.isDirectory()) {
      const idx = path.join(exactPath, 'index.html');
      if (fs.existsSync(idx) && fs.statSync(idx).isFile()) {
        return { status: 200, filePath: idx };
      }
    }
  }

  const nestedIndex = path.resolve(root, cleanRel, 'index.html');
  if (
    (nestedIndex === root || nestedIndex.startsWith(root + path.sep)) &&
    fs.existsSync(nestedIndex) &&
    fs.statSync(nestedIndex).isFile()
  ) {
    return { status: 200, filePath: nestedIndex };
  }

  const ext = path.extname(cleanRel).toLowerCase();
  if (!ext || !ASSET_EXTENSIONS.has(ext)) {
    const spaRoot = path.join(root, 'index.html');
    if (fs.existsSync(spaRoot) && fs.statSync(spaRoot).isFile()) {
      return { status: 200, filePath: spaRoot, spaFallback: true };
    }
  }

  return { status: 404, filePath: null };
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

export function createAuditStore() {
  return {
    consoleErrors: [],
    pageErrors: [],
    localHttpErrors: [],
    requestFailures: [],
    externalRequests: [],
    forbiddenExternal: [],
    abortedForbiddenUrls: new Set(),
  };
}

export function attachPageTelemetry(page, audit, localOrigin) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      audit.consoleErrors.push({
        url: page.url(),
        text: msg.text(),
      });
    }
  });

  page.on('pageerror', (err) => {
    audit.pageErrors.push({
      url: page.url(),
      message: err?.message || String(err),
    });
  });

  page.on('response', (res) => {
    const url = res.url();
    const status = res.status();
    if (url.startsWith(localOrigin) && status >= 400) {
      audit.localHttpErrors.push({
        pageUrl: page.url(),
        url,
        status,
      });
    }
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    if (audit.abortedForbiddenUrls.has(url)) {
      return;
    }
    if (url.startsWith(localOrigin)) {
      audit.requestFailures.push({
        pageUrl: page.url(),
        url,
        reason: req.failure()?.errorText || 'failed',
      });
    }
  });
}

export async function createSession({
  browser,
  mode,
  distDir,
  baseUrl,
  viewport = { width: 1440, height: 900 },
  reducedMotion = 'no-preference',
  isMobile = false,
  hasTouch = false,
}) {
  const normalizedOrigin = mode === 'url'
    ? new URL(baseUrl).origin
    : VIRTUAL_ORIGIN;

  const context = await browser.newContext({
    viewport,
    reducedMotion,
    isMobile,
    hasTouch,
    acceptDownloads: true,
  });

  const audit = createAuditStore();

  context.on('page', (page) => {
    attachPageTelemetry(page, audit, normalizedOrigin);
  });

  if (mode === 'dist') {
    const resolvedDist = path.resolve(distDir);
    if (!fs.existsSync(resolvedDist)) {
      throw new Error(`--dist directory does not exist: ${resolvedDist}`);
    }

    await context.route('**/*', async (route) => {
      const req = route.request();
      const reqUrl = req.url();

      if (
        reqUrl.startsWith('data:') ||
        reqUrl.startsWith('blob:') ||
        reqUrl.startsWith('about:')
      ) {
        return route.continue();
      }

      if (!reqUrl.startsWith(`${VIRTUAL_ORIGIN}/`) && reqUrl !== VIRTUAL_ORIGIN) {
        const { classification, host } = classifyExternalUrl(reqUrl);
        const entry = {
          pageUrl: req.frame()?.url() || '',
          requestUrl: reqUrl,
          resourceType: req.resourceType(),
          host,
          classification,
        };
        audit.externalRequests.push(entry);

        if (classification === 'allowed-optional') {
          const ct = reqUrl.includes('fonts.googleapis.com')
            ? 'text/css; charset=utf-8'
            : reqUrl.includes('fonts.gstatic.com')
              ? 'font/woff2'
              : 'text/html; charset=utf-8';
          const body = reqUrl.includes('fonts.googleapis.com')
            ? '/* offline google fonts stub */'
            : reqUrl.includes('fonts.gstatic.com')
              ? ''
              : '<!doctype html><html><body><div>Offline Map Preview</div></body></html>';
          return route.fulfill({ status: 200, contentType: ct, body });
        }

        audit.forbiddenExternal.push(entry);
        audit.abortedForbiddenUrls.add(reqUrl);
        return route.abort('blockedbyclient');
      }

      const parsed = new URL(reqUrl);
      const target = resolveDistTarget(resolvedDist, parsed.pathname);

      if (!target.filePath) {
        return route.fulfill({
          status: target.status,
          contentType: 'text/plain; charset=utf-8',
          body: target.status === 403 ? 'Forbidden' : 'Not Found',
        });
      }

      if (target.spaFallback) {
        const ext = path.extname(parsed.pathname).toLowerCase();
        const isDoc = req.resourceType() === 'document' ||
          (req.headers().accept || '').includes('text/html');
        if (!isDoc && ext) {
          return route.fulfill({
            status: 404,
            contentType: 'text/plain; charset=utf-8',
            body: 'Not Found',
          });
        }
      }

      const buf = fs.readFileSync(target.filePath);
      const contentType = getMimeType(target.filePath);
      const rangeHeader = req.headers().range || req.headers().Range;

      if (rangeHeader) {
        const match = /^bytes=(\d+)-(\d*)$/i.exec(String(rangeHeader).trim());
        if (!match) {
          return route.fulfill({
            status: 416,
            headers: {
              'Content-Range': `bytes */${buf.length}`,
            },
            body: '',
          });
        }
        const start = Number(match[1]);
        const end = match[2] !== '' ? Math.min(Number(match[2]), buf.length - 1) : buf.length - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= buf.length || start > end) {
          return route.fulfill({
            status: 416,
            headers: {
              'Content-Range': `bytes */${buf.length}`,
            },
            body: '',
          });
        }
        const chunk = buf.subarray(start, end + 1);
        return route.fulfill({
          status: 206,
          contentType,
          headers: {
            'Accept-Ranges': 'bytes',
            'Content-Range': `bytes ${start}-${end}/${buf.length}`,
            'Content-Length': String(chunk.length),
          },
          body: chunk,
        });
      }

      return route.fulfill({
        status: 200,
        contentType,
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(buf.length),
        },
        body: buf,
      });
    });
  } else {
    context.on('page', (page) => {
      page.on('request', (req) => {
        const reqUrl = req.url();
        if (
          reqUrl.startsWith(normalizedOrigin) ||
          reqUrl.startsWith('data:') ||
          reqUrl.startsWith('blob:') ||
          reqUrl.startsWith('about:')
        ) {
          return;
        }
        const { classification, host } = classifyExternalUrl(reqUrl);
        const entry = {
          pageUrl: page.url(),
          requestUrl: reqUrl,
          resourceType: req.resourceType(),
          host,
          classification,
        };
        audit.externalRequests.push(entry);
        if (classification === 'forbidden-external') {
          audit.forbiddenExternal.push(entry);
        }
      });
    });
  }

  return {
    context,
    baseOrigin: normalizedOrigin,
    audit,
    urlFor(routePath = '/') {
      const clean = routePath.startsWith('/') ? routePath : `/${routePath}`;
      return `${normalizedOrigin}${clean}`;
    },
    resetAudit() {
      audit.consoleErrors.length = 0;
      audit.pageErrors.length = 0;
      audit.localHttpErrors.length = 0;
      audit.requestFailures.length = 0;
      audit.externalRequests.length = 0;
      audit.forbiddenExternal.length = 0;
      audit.abortedForbiddenUrls.clear();
    },
    async close() {
      await context.close();
    },
  };
}
