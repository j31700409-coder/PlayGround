#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

/usr/bin/time -p node --input-type=module - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { mkdirSync, readFileSync } from 'node:fs';

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
const [url, output] = process.argv.slice(2);
mkdirSync(output, { recursive: true });
let browser;
let exitCode = 1;
const temporary = (error) => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 });

try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    throw temporary(`Browser launch failed: ${error.message}`);
  }

  for (const view of [
    { name: 'desktop', width: 1280, height: 800, isMobile: false, hasTouch: false },
    { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }
  ]) {
    const context = await browser.newContext({ viewport: { width: view.width, height: view.height }, isMobile: view.isMobile, hasTouch: view.hasTouch });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const pageErrors = [];
    const failedRequests = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('requestfailed', request => failedRequests.push(`${request.url()}: ${request.failure()?.errorText || 'request failed'}`));

    let response;
    try {
      response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    } catch (error) {
      await context.close().catch(() => {});
      throw temporary(`Navigation failed for ${view.name}: ${error.message}`);
    }
    if (!response || !response.ok()) {
      await context.close().catch(() => {});
      const status = response?.status();
      const isTemporary = !status || [408, 429, 500, 502, 503, 504].includes(status);
      const error = new Error(`Preview returned HTTP ${status ?? 'no response'}: ${url}`);
      error.exitCode = isTemporary ? 75 : 1;
      throw error;
    }

    try {
      // Fixed-position game UI is visible even though this page's body has no in-flow height.
      await page.locator('#overlay .card h1').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('#start').click();
      await page.waitForFunction(() => {
        const overlay = document.querySelector('#overlay');
        const canvas = document.querySelector('#game');
        return overlay?.classList.contains('hidden') && canvas?.width > 0 && canvas?.height > 0 && !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
      }, { timeout: 20000 });
      await page.waitForFunction(() => Number(document.querySelector('#time')?.textContent) < 60, { timeout: 10000 });
      await page.waitForTimeout(500);
      if (pageErrors.length) throw new Error(`JavaScript rendering error: ${pageErrors.join('; ')}`);
      if (failedRequests.length) throw new Error(`Game asset request failed: ${failedRequests.join('; ')}`);
      await page.screenshot({ path: join(output, `final-${view.name}.png`), timeout: 30000 });
      console.log(`Captured ${view.name} view from ${url}`);
    } catch (error) {
      if (pageErrors.length) error.message += `; page errors: ${pageErrors.join('; ')}`;
      await context.close().catch(() => {});
      throw error;
    }
    await context.close();
  }
  exitCode = 0;
} catch (error) {
  exitCode = error.exitCode || 1;
  console.error(error);
} finally {
  try {
    await browser?.close();
  } catch (error) {
    console.error(`Browser cleanup failed: ${error.message}`);
    if (exitCode === 0) exitCode = 75;
  }
}
process.exitCode = exitCode;
NODE
