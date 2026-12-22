import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { socialImage } from '../lib/site-config.ts';

const root = new URL('../', import.meta.url);

test('README images and relative links resolve, and the release matches the package', async () => {
  const readme = await readFile(new URL('README.md', root), 'utf8');
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  assert.ok(readme.includes('/releases/tag/v' + pkg.version + ')'));
  for (const [, path] of readme.matchAll(
    /(?:\]\(|(?:href|src)=")([^")\s]+)/g,
  )) {
    if (/^(?:https?:|#)/.test(path)) continue;
    await access(new URL(path, root));
  }
});

test('social image dimensions match the published metadata and GitHub card', async () => {
  const url = new URL(socialImage.url);
  assert.equal(url.origin, 'https://stemtrack.org');
  assert.ok(url.searchParams.get('v'));
  for (const [path, width, height] of [
    ['public' + url.pathname, socialImage.width, socialImage.height],
    ['docs/screenshots/github-preview.png', 1280, 640],
  ]) {
    const png = await readFile(new URL(path, root));
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.equal(png.readUInt32BE(16), width, path);
    assert.equal(png.readUInt32BE(20), height, path);
    assert.ok(png.length < 1_000_000, path);
  }
});
