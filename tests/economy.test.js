import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyze } from '../skills/sidequest/src/meter.js';
import { home } from './helpers.js';

// each step: [context of the turn, characters its command printed], or 'compact'
function counts(steps) {
  const file = join(home(), 'a.jsonl'), out = []; let n = 0;
  for (const s of steps) {
    if (s === 'compact') { out.push({ type: 'system', subtype: 'compact_boundary' }); continue; }
    const id = 't' + (++n);
    out.push({ type: 'assistant', requestId: 'r' + n, message: { model: 'm', usage: { cache_read_input_tokens: s[0] }, content: [{ type: 'tool_use', id, name: 'Bash', input: { command: 'x' } }] } },
      { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'y'.repeat(s[1]) }] } });
  }
  writeFileSync(file, out.map(o => JSON.stringify(o)).join('\n'));
  const { ctx, ctxPast, ctxOutputs } = analyze([file]).counts; return [ctx, ctxPast, ctxOutputs];
}
test('a long output counts on the turns after it, a short one never', () => {
  assert.deepEqual(counts([[10000, 8000], [20000, 7999], [30000, 1]]), [60000, 0, 4000]);
});
test('it stops counting after a compaction', () => {
  assert.deepEqual(counts([[10000, 8000], [20000, 1], 'compact', [10000, 1]]), [40000, 0, 2000]);
});
test('past 150K counts once, and outputs only for the share below it', () => {
  assert.deepEqual(counts([[100000, 40000], [300000, 1]]), [400000, 150000, 5000]);
});
