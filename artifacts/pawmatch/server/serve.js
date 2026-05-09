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

// Strict hostname allowlist: letters, digits, dots, hyphens, optional :port.
// Defends against Host / X-Forwarded-Host header injection that would
// otherwise be reflected into the landing-page HTML and JS, enabling
// reflected XSS and Expo deep-link spoofing. The first comma-separated
// value of REPLIT_DOMAINS (set by the platform in production) is used as
// the safe fallback when the request supplies a malformed or untrusted
// host.
const HOST_RE = /^[A-Za-z0-9.-]{1,253}(:\d{1,5})?$/;

function pickFirst(headerValue) {
  if (!headerValue) return undefined;
  // Node may join multiple values with ", " for comma-headers.
  return String(headerValue).split(",")[0].trim();
}

function fallbackHost() {
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) {
    const first = domains.split(",")[0].trim();
    if (HOST_RE.test(first)) return first;
  }
  return "localhost";
}

function safeHost(req) {
  const candidate =
    pickFirst(req.headers["x-forwarded-host"]) ||
    pickFirst(req.headers["host"]);
  if (candidate && HOST_RE.test(candidate)) return candidate;
  return fallbackHost();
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

  // EXPS_URL_PLACEHOLDER is reflected in two contexts: an HTML attribute
  // (href="exps://...") and a JS string literal (const deepLink = "...").
  // Replace each occurrence with the appropriately-escaped value rather
  // than a single global string substitution.
  const expsAttr = escapeHtmlAttr(host);
  const expsJs = escapeJsString(host);

  let html = landingPageTemplate;
  html = html.replace(/exps:\/\/EXPS_URL_PLACEHOLDER/g, (match, offset, src) => {
    // Cheap context detection: if the surrounding character is a double
    // quote inside a <script> block, treat it as JS; otherwise HTML attr.
    const beforeOffset = src.lastIndexOf("<script", offset);
    const closeOffset = src.lastIndexOf("</script>", offset);
    const inScript = beforeOffset !== -1 && beforeOffset > closeOffset;
    return "exps://" + (inScript ? expsJs : expsAttr);
  });
  html = html.replace(/BASE_URL_PLACEHOLDER/g, escapeHtmlAttr(baseUrl));
  html = html.replace(/APP_NAME_PLACEHOLDER/g, escapeHtmlAttr(appName));

  res.writeHead(200, {
    "content-type": "text/html; charset=utf-8",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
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
