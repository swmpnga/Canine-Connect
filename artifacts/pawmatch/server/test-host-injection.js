/**
 * Regression tests: Host-header injection on the PawMatch landing server.
 * Run: node artifacts/pawmatch/server/test-host-injection.js
 */

"use strict";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

function getLandingPage(port, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: "/",
        method: "GET",
        headers: { host: "safe.example.com", ...extraHeaders },
      },
      (res) => {
        let body = "";
        res.setEncoding("utf-8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () =>
          resolve({ status: res.statusCode, headers: res.headers, body }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

let serverProcess;
let serverPort;

describe("Host-header injection — landing page", () => {
  before(async () => {
    serverPort = await getFreePort();
    await new Promise((resolve, reject) => {
      serverProcess = spawn(
        process.execPath,
        [path.resolve(__dirname, "serve.js")],
        {
          env: {
            ...process.env,
            REPLIT_DOMAINS: "safe.example.com",
            PORT: String(serverPort),
            BASE_PATH: "/",
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      const timeout = setTimeout(
        () => reject(new Error("Server did not start within 5 s")),
        5000,
      );
      serverProcess.stdout.once("data", () => {
        clearTimeout(timeout);
        resolve();
      });
      serverProcess.on("error", (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  });

  after(() => {
    if (serverProcess) serverProcess.kill();
  });

  test("normal request returns 200 with allowlisted host in JS deep link", async () => {
    const { status, body } = await getLandingPage(serverPort);
    assert.equal(status, 200);
    assert.ok(body.includes('exps://safe.example.com"'));
  });

  test("normal request contains allowlisted host in href attribute", async () => {
    const { body } = await getLandingPage(serverPort);
    assert.ok(body.includes('href="exps://safe.example.com"'));
  });

  test("XSS payload in Host header is not reflected verbatim", async () => {
    const payload = 'a";alert(1);//';
    const { body } = await getLandingPage(serverPort, { host: payload });
    assert.ok(!body.includes(payload));
  });

  test("XSS payload in Host falls back to allowlisted host", async () => {
    const { body } = await getLandingPage(serverPort, {
      host: 'a";alert(1);//',
    });
    assert.ok(body.includes("safe.example.com"));
  });

  test("unlisted X-Forwarded-Host is not reflected as deep-link target", async () => {
    const { body } = await getLandingPage(serverPort, {
      host: "safe.example.com",
      "x-forwarded-host": "evil.attacker.com",
    });
    assert.ok(!body.includes("exps://evil.attacker.com"));
    assert.ok(body.includes("safe.example.com"));
  });

  test("quote-injection in X-Forwarded-Host does not reach response", async () => {
    const { body } = await getLandingPage(serverPort, {
      host: "safe.example.com",
      "x-forwarded-host": 'safe.example.com";document.write(1);//',
    });
    assert.ok(!body.includes("document.write"));
  });

  test("response has Cache-Control: no-store", async () => {
    const { headers } = await getLandingPage(serverPort);
    assert.ok((headers["cache-control"] ?? "").includes("no-store"));
  });

  test("response has X-Frame-Options: DENY", async () => {
    const { headers } = await getLandingPage(serverPort);
    assert.equal(headers["x-frame-options"], "DENY");
  });

  test("response has X-Content-Type-Options: nosniff", async () => {
    const { headers } = await getLandingPage(serverPort);
    assert.equal(headers["x-content-type-options"], "nosniff");
  });
});
