import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, restoreState, decide, next, addAlert, glassesView, openAlerts, current } from './alerts.js';

const at = new Date('2026-12-04T09:30:00');

test('approve marks the current alert and moves to the next open one', () => {
  const s = decide(createState(), 'approve', at);
  assert.equal(s.alerts[0].status, 'approved');
  assert.equal(s.index, 1);
  assert.match(s.log[0], /APPROVED - Price change/);
});

test('snooze and next skip closed alerts and wrap around', () => {
  let s = createState();
  s = decide(s, 'snooze', at);       // 0 snoozed -> index 1
  s = next(next(next(s)));           // 1 -> 2 -> 3 -> 1 (0 is closed)
  assert.equal(s.index, 1);
});

test('deciding when nothing is open changes nothing', () => {
  let s = createState();
  for (let i = 0; i < 4; i += 1) s = decide(s, 'approve', at);
  assert.equal(openAlerts(s).length, 0);
  assert.equal(decide(s, 'approve', at), s);
  assert.match(glassesView(s)[1].text, /All clear/);
});

test('unknown action is rejected', () => {
  assert.throws(() => decide(createState(), 'delete'), RangeError);
});

test('addAlert validates and trims input, and focuses it when the queue was empty', () => {
  assert.throws(() => addAlert(createState(), { title: '  ' }), RangeError);
  let s = createState();
  for (let i = 0; i < 4; i += 1) s = decide(s, 'approve', at);
  s = addAlert(s, { kind: 'task', title: 'x'.repeat(100), detail: '' }, 'n1');
  assert.equal(current(s).id, 'n1');
  assert.equal(current(s).title.length, 60);
  assert.equal(current(s).kind, 'TASK');
});

test('glasses view fits the 600x350 display and has non-empty text', () => {
  for (const box of glassesView(createState())) {
    assert.ok(box.text.length > 0);
    assert.ok(box.x + box.width <= 600 && box.y + box.height <= 350);
  }
  assert.match(glassesView(createState())[0].text, /1\/4/);
});

test('restoreState falls back to demo data on bad input', () => {
  assert.equal(restoreState(null).alerts.length, 4);
  assert.equal(restoreState({ alerts: [{ id: 1 }] }).alerts.length, 4);
  const saved = decide(createState(), 'approve', at);
  assert.deepEqual(restoreState(JSON.parse(JSON.stringify(saved))), saved);
});
