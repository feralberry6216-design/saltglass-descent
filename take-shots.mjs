// take-shots.mjs — the four dossier screenshots, real renders of the game in
// headless Chromium at 1280x800 via the ?shot= presets in game/src/shots.js.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const chrome = process.env.CHROME
  || `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = join(here, 'game', path === '/' ? 'index.html' : path);
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
mkdirSync(join(here, 'screenshots'), { recursive: true });

function capture(preset, name) {
  return new Promise((resolve) => {
    const out = join(here, 'screenshots', name);
    const child = spawn(chrome, [
      '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--window-size=1280,800',
      '--virtual-time-budget=5000',
      `--screenshot=${out}`,
      `http://127.0.0.1:${port}/index.html?seed=20261213&shot=${preset}`,
    ], { stdio: 'ignore' });
    const timer = setTimeout(() => child.kill('SIGKILL'), 45000);
    child.on('close', (code) => {
      clearTimeout(timer);
      console.log(name, code, existsSync(out) ? statSync(out).size : 'MISSING');
      resolve();
    });
  });
}

for (const [preset, name] of [
  ['cover', '1-combat.jpg'],
  ['map', '2-map.jpg'],
  ['reward', '3-reward.jpg'],
  ['boss', '4-boss.jpg'],
]) {
  await capture(preset, name);
}
server.close();
