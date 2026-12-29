// Packs the extension into dist/wl2devnull-<version>.zip, with only what the browser needs.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('manifest.json', 'utf8'));
const target = `dist/wl2devnull-${version}.zip`;
const files = [
  'manifest.json',
  'background.js',
  'popup.html', 'popup.css', 'popup.js',
  'options.html', 'options.css', 'options.js',
  'icons',
  '_locales',
  'LICENSE',
];

mkdirSync('dist', { recursive: true });
rmSync(target, { force: true });
execFileSync('zip', ['-q', '-r', target, ...files], { stdio: 'inherit' });
process.stdout.write(`${target}\n`);
