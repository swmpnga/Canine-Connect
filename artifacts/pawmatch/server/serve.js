/**
 * Standalone production server for Expo static builds.
 *
 * Serves the output of build.js (static-build/) with two special routes:
 * - GET / or /manifest with expo-platform header → platform manifest JSON
 * - GET / without expo-platform → landing page HTML
 * Everything else falls through to static file serving from ./static-build/.
 *
 * Zero external dependencies — uses only Node.js built-ins (http, fs, path).
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const STATIC_ROOT = path.resolve(__dirname, "..", "static-build");
const TEMPLATE_PATH = path.resolve(__dirname, "templates", "landing-page.html");
const basePath = (process.env.BASE_PATH || "/").replace(/\/+$/, "");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".map": "application/json",
};

function getAppName() {
  try {
    const appJsonPath = path.resolve(__dirname, "..", "app.json");
    const appJson = JSON.parse(fs.readFileSync(appJsonPath, "utf-8"));
    return appJson.expo?.name || "App Landing Page";
  } catch {
    return "App Landing Page";
  }
}

function serveManifest(platform, res) {
  const manifestPath = path.join(STATIC_ROOT, platform, "manifest.json");

  if (!fs.existsSync(manifestPath)) {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(
      JSON.stringify({ error: `Manifest not found for platform: ${platform}` }),
    );
    return;
  }

  const manifest = fs.readFileSync(manifestPath, "utf-8");
  res.writeHead(200, {
    "content-type": "application/json",
    "expo-protocol-version": "1",
    "expo-sfv-version": "0",
  });
  res.end(manifest);
}

// Strict hostname-syntax check used only to filter junk before allowlist
// comparison. Format-only validation is NOT sufficient on its own — see
// ALLOWED_HOSTS for the actual trust boundary.
const HOST_SYNTAX_RE = /^[A-Za-z0-9.-]{1,253}(:\d{1,5})?$/;

// Build the allowlist of acceptable host values once at startup.
//   - REPLIT_DOMAINS (set by the Replit platform in production) is the
//     canonical source of trusted hostnames the app is reachable on.
//   - In dev, REPLIT_DOMAINS may be unset; allow `localhost` and
//     `localhost:$PORT` so local browser visits still render correctly.
// Anything not in this set — including any X-Forwarded-Host an attacker
// might supply — is rejected and replaced with the first allowed host.
function buildAllowedHosts() {
  const set = new Set();
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) {
    for (const d of domains.split(",")) {
      const trimmed = d.trim();
      if (trimmed && HOST_SYNTAX_RE.test(trimmed)) set.add(trimmed);
    }
  }
  if (set.size === 0) {
    set.add("localhost");
    const p = process.env.PORT;
    if (p && /^\d{1,5}$/.test(p)) set.add(`localhost:${p}`);
  }
  return set;
}

const ALLOWED_HOSTS = buildAllowedHosts();
const DEFAULT_HOST = ALLOWED_HOSTS.values().next().value;

function pickFirst(headerValue) {
  if (!headerValue) return undefined;
  // Node may join multiple values with ", " for comma-headers.
  return String(headerValue).split(",")[0].trim();
}

// Resolve the host used in reflected URLs. X-Forwarded-Host is honored
// only when its value is in the allowlist; otherwise it is ignored. The
// raw Host header is treated the same way. This eliminates the trust
// boundary problem where any attacker-supplied hostname (even one with
// valid syntax like `evil.example`) could be reflected into the Expo
// deep link or QR code.
function safeHost(req) {
  const candidates = [
    pickFirst(req.headers["x-forwarded-host"]),
    pickFirst(req.headers["host"]),
  ];
  for (const c of candidates) {
    if (c && ALLOWED_HOSTS.has(c)) return c;
  }
  return DEFAULT_HOST;
}

function safeProto(req) {
  const proto = pickFirst(req.headers["x-forwarded-proto"]);
  if (proto === "http" || proto === "https") return proto;
  return "https";
}

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeJsString(value) {
  // Conservative JS string-literal escape for values placed inside "..." in
  // an inline <script>. Covers quote/backslash injection plus </script>
  // sequence breakouts and line terminators.
  return String(value).replace(/[\\"'\r\n\u2028\u2029<>&`]/g, (ch) => {
    const code = ch.charCodeAt(0);
    return "\\u" + code.toString(16).padStart(4, "0");
  });
}

function serveLandingPage(req, res, landingPageTemplate, appName) {
  const protocol = safeProto(req);
  const host = safeHost(req);
  const baseUrl = `${protocol}://${host}`;

  // The host is reflected in two contexts in the template, each with
  // its own dedicated placeholder so the substitution is deterministic
  // and does not depend on parsing the surrounding HTML:
  //   EXPS_URL_ATTR_PLACEHOLDER → HTML-attribute value (href="exps://…")
  //   EXPS_URL_JS_PLACEHOLDER   → JS string literal in inline <script>
  // Even though `host` is now allowlisted, we still escape per context
  // as defense-in-depth.
  let html = landingPageTemplate;
  html = html.replace(/EXPS_URL_ATTR_PLACEHOLDER/g, escapeHtmlAttr(host));
  html = html.replace(/EXPS_URL_JS_PLACEHOLDER/g, escapeJsString(host));
  html = html.replace(/BASE_URL_PLACEHOLDER/g, escapeHtmlAttr(baseUrl));
  html = html.replace(/APP_NAME_PLACEHOLDER/g, escapeHtmlAttr(appName));

  res.writeHead(200, {
    "content-type": "text/html; charset=utf-8",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    // The page embeds host-derived content; must not be stored in shared caches.
    "cache-control": "no-store",
  });
  res.end(html);
}

function serveStaticFile(urlPath, res) {
  const safePath = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath = path.join(STATIC_ROOT, safePath);

  if (!filePath.startsWith(STATIC_ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const content = fs.readFileSync(filePath);
  res.writeHead(200, { "content-type": contentType });
  res.end(content);
}

const landingPageTemplate = fs.readFileSync(TEMPLATE_PATH, "utf-8");
const appName = getAppName();

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url || "/", "http://localhost");
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }
  let pathname = url.pathname;

  if (basePath && pathname.startsWith(basePath)) {
    pathname = pathname.slice(basePath.length) || "/";
  }

  if (pathname === "/" || pathname === "/manifest") {
    const platform = req.headers["expo-platform"];
    if (platform === "ios" || platform === "android") {
      return serveManifest(platform, res);
    }

    if (pathname === "/") {
      return serveLandingPage(req, res, landingPageTemplate, appName);
    }
  }

  serveStaticFile(pathname, res);
});

const port = parseInt(process.env.PORT || "3000", 10);
server.listen(port, "0.0.0.0", () => {
  console.log(`Serving static Expo build on port ${port}`);
});
