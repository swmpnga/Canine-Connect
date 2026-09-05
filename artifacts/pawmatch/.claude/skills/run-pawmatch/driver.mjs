#!/usr/bin/env node
// Drives the PawMatch Expo-web dev server with headless Chromium.
// Usage: node driver.mjs <port> <outDir> [flow]
//   port    - localhost port the dev server is listening on (see SKILL.md)
//   outDir  - directory to write numbered screenshots into (created if missing)
//   flow    - "onboarding" (default) taps through Welcome -> Agreement,
//             or "screenshot" to just capture the first render.
//
// Requires playwright-core to be installed in this directory (see SKILL.md
// "Setup") and the Chromium build that ships at $PLAYWRIGHT_BROWSERS_PATH
// (defaults to /opt/pw-browsers, this sandbox's pre-installed location).

import { chromium } from "playwright-core";
import { mkdirSync, readdirSync } from "fs";
import path from "path";

const [, , portArg, outDirArg, flowArg] = process.argv;
if (!portArg || !outDirArg) {
  console.error("Usage: node driver.mjs <port> <outDir> [onboarding|screenshot]");
  process.exit(1);
}
const port = Number(portArg);
const outDir = path.resolve(outDirArg);
const flow = flowArg || "onboarding";
const browsersPath = process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers";

mkdirSync(outDir, { recursive: true });

function findChrome() {
  const entries = readdirSync(browsersPath).filter((e) => e.startsWith("chromium-"));
  if (entries.length === 0) {
    throw new Error(`No chromium-* build found under ${browsersPath}`);
  }
  return path.join(browsersPath, entries[0], "chrome-linux", "chrome");
}

async function main() {
  const executablePath = findChrome();
  const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 430, height: 932 } });

  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(String(err)));

  const url = `http://localhost:${port}`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(outDir, "01-welcome.png") });
  console.log("STEP 1 (Welcome):", (await page.evaluate(() => document.body.innerText)).split("\n")[0]);

  if (flow === "onboarding") {
    await page.getByText("Continue", { exact: true }).click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(outDir, "02-agreement.png") });
    console.log("STEP 2 (Agreement):", (await page.evaluate(() => document.body.innerText)).split("\n")[0]);
  }

  console.log("CONSOLE_ERRORS:", JSON.stringify(errors));
  await browser.close();

  if (errors.length > 0) {
    console.error(`Driver completed but page logged ${errors.length} console error(s) - see above.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("DRIVER_FAILED", err);
  process.exit(1);
});
