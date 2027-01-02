/**
 * Capture before/after stills and a short GIF of the local demo.
 * Requires the demo server and Playwright.
 *
 *   node demo/serve.js
 *   node demo/capture.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const BASE = process.env.DEMO_URL || 'http://127.0.0.1:4173';
const VIEWPORT = { width: 1120, height: 740 };

function run(command, args) {
  return new Promise(function (resolve, reject) {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('exit', function (code) {
      if (code === 0) resolve();
      else reject(new Error(command + ' exited with ' + code));
    });
  });
}

async function shot(page, file) {
  await page.screenshot({
    path: file,
    type: 'png',
    clip: { x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height }
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: VIEWPORT,
  deviceScaleFactor: 2
});

await mkdir(DOCS, { recursive: true });

await page.goto(BASE + '/demo/?visit=returning&delay=2500', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('form.mktoForm');
await page.waitForFunction(function () {
  return document.getElementById('Email').value === '';
});
await shot(page, path.join(DOCS, 'prefill-before.png'));

await page.waitForFunction(function () {
  return document.getElementById('Email').value === 'jordan.hale@example.com';
});
await page.waitForTimeout(200);
await shot(page, path.join(DOCS, 'prefill-after.png'));

await browser.close();

const concatPath = '/tmp/mkto-autofill-gif.txt';
await writeFile(
  concatPath,
  [
    "file '" + path.join(DOCS, 'prefill-before.png') + "'",
    'duration 1.8',
    "file '" + path.join(DOCS, 'prefill-after.png') + "'",
    'duration 2.6',
    "file '" + path.join(DOCS, 'prefill-after.png') + "'"
  ].join('\n') + '\n'
);

const gifPath = path.join(DOCS, 'returning-visitor-prefill.gif');
await run('ffmpeg', [
  '-y',
  '-f', 'concat',
  '-safe', '0',
  '-i', concatPath,
  '-vf', 'scale=1120:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=160:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
  '-loop', '0',
  gifPath
]);

console.log('Wrote docs/prefill-before.png, docs/prefill-after.png, and docs/returning-visitor-prefill.gif');
