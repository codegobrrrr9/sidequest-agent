import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { page } from '../skills/sidequest/src/page.js';
import { demo } from '../skills/sidequest/src/run.js';

const root = 'skills/sidequest/';
const src = [...readdirSync(root + 'src').map(f => root + 'src/' + f), root + 'bin/sidequest.js'];
test('no network code', () => {
  for (const f of src) assert.doesNotMatch(readFileSync(f, 'utf8'), /node:(net|tls|http|https|dns|dgram)|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/, f);
});
test('the page blocks requests and its data cannot break out of the script tag', () => {
  const m = demo(); m.cls.why = '</script><img src=x>';
  const html = page(m);
  assert.match(html, /default-src 'none'/);
  assert.equal(html.split('</script>').length - 1, 2);
});
test('the page script parses', () => {
  const code = page(demo()).split('<script>')[1].split('</script>')[0];
  assert.doesNotThrow(() => new Function(code));
});
