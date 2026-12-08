import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, parseTime, timeForBar, parseTimestampTable, parseBarLetter } from '../js/timestamps.js';
import { parseCommand } from '../js/commands.js';

const marksFull = [
  { t: 1, bar: 1, letter: null, label: 'Start' },
  { t: 33, bar: 15, letter: 'A', label: 'Letter A' },
  { t: 61, bar: 29, letter: 'B', label: 'Chorus "let the river run"' },
  { t: 90, bar: 43, letter: 'C', label: 'Letter C' },
];
const marksAlto = marksFull.map((m) => ({ ...m, t: m.t + 2 }));

const ctx = {
  songs: [
    {
      id: 's1', title: 'Let the River Run',
      tracks: [
        { id: 't-full', name: 'Full mix', marks: marksFull },
        { id: 't-alto', name: 'Alto', marks: marksAlto },
        { id: 't-s1', name: 'Soprano 1', marks: marksFull },
        { id: 't-s2', name: 'Soprano 2', marks: marksFull },
      ],
    },
    { id: 's2', title: 'Viva la Vida', tracks: [{ id: 'v-full', name: 'Full', marks: [] }, { id: 'v-bass', name: 'Bass', marks: [] }] },
  ],
  current: { songId: 's1', trackId: 't-full' },
};

test('formatTime / parseTime', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(83.4), '1:23');
  assert.equal(parseTime('1:23'), 83);
  assert.equal(parseTime('**0:33**'), 33);
  assert.equal(parseTime('~1:05 (approx.)'), 65);
  assert.equal(parseTime('Time'), null);
});

test('timeForBar exact, between, and beyond marks', () => {
  assert.deepEqual(timeForBar(marksFull, 15), { t: 33, approx: false });
  const mid = timeForBar(marksFull, 22);
  assert.equal(mid.approx, true);
  assert.equal(Math.round(mid.t), 47);
  const after = timeForBar(marksFull, 50);
  assert.ok(after.t > 90 && after.approx);
  assert.equal(timeForBar([], 10), null);
});

test('parseTimestampTable reads the skill doc format', () => {
  const table = `## Let the River Run (Carly Simon)

Track: *river.mp3* (3:40). Score: SATB + piano, 80 bars.

| Time | Bar | Where you are |
|---|---|---|
| 0:01 | 1 | Start: "We're coming to the edge" |
| **0:33** | **15 (A)** | **Letter A** |
| ~1:05 (approx.) | 29 | "Let the river run" |
| 3:38 | 80 | End |`;
  const marks = parseTimestampTable(table);
  assert.equal(marks.length, 4);
  assert.deepEqual(marks[1], { t: 33, bar: 15, letter: 'A', label: 'Letter A' });
  assert.equal(marks[2].t, 65);
  assert.equal(marks[3].label, 'End');
});

test('parseTimestampTable reads plain lines', () => {
  const marks = parseTimestampTable('0:33 15 A Letter A\n1:01 - bar 29 - chorus');
  assert.equal(marks[0].bar, 15);
  assert.equal(marks[0].letter, 'A');
  assert.equal(marks[1].bar, 29);
  assert.equal(marks[1].label, 'chorus');
});

test('parseBarLetter', () => {
  assert.deepEqual(parseBarLetter('15 A'), { bar: 15, letter: 'A' });
  assert.deepEqual(parseBarLetter('15a'), { bar: 15, letter: 'A' });
  assert.deepEqual(parseBarLetter('B'), { bar: null, letter: 'B' });
  assert.deepEqual(parseBarLetter('32'), { bar: 32, letter: null });
});

test('command: voice + bar', () => {
  const a = parseCommand('alto bar 15', ctx);
  assert.equal(a.type, 'play');
  assert.equal(a.trackId, 't-alto');
  assert.equal(a.start, 35);
  assert.equal(a.end, null);
});

test('command: bare number and letter', () => {
  assert.equal(parseCommand('altos 29', ctx).start, 63);
  const b = parseCommand('Alto B', ctx);
  assert.equal(b.start, 63);
  assert.equal(parseCommand('full mix letter c', ctx).start, 90);
});

test('command: ranges', () => {
  const r = parseCommand('bars 15-28 alto', ctx);
  assert.equal(r.start, 35);
  assert.equal(r.end, 63); // stops where bar 29 starts
  const l = parseCommand('B to C', ctx);
  assert.equal(l.trackId, 't-full');
  assert.equal(l.start, 61);
  assert.equal(l.end, 90);
});

test('command: part numbers', () => {
  assert.equal(parseCommand('soprano 2 bar 15', ctx).trackId, 't-s2');
  assert.equal(parseCommand('sop 1 letter A', ctx).trackId, 't-s1');
});

test('command: picks another song by title', () => {
  const v = parseCommand('viva bass from the top', ctx);
  assert.equal(v.songId, 's2');
  assert.equal(v.trackId, 'v-bass');
  assert.equal(v.start, 0);
});

test('command: helpful errors', () => {
  assert.match(parseCommand('alto letter Z', ctx).reply, /Letters marked: A, B, C/);
  assert.match(parseCommand('tenor bar 3', ctx).reply, /no tenor track/);
  assert.match(parseCommand('viva bass bar 12', ctx).reply, /no bar numbers/);
});

test('command: lyric search, controls, notes', () => {
  assert.equal(parseCommand('alto chorus', ctx).start, 63);
  assert.equal(parseCommand('stop', ctx).type, 'pause');
  assert.equal(parseCommand('again', ctx).type, 'again');
  assert.deepEqual(parseCommand('back 10', ctx), { type: 'seek', by: -10 });
  assert.deepEqual(parseCommand('note: altos flat at C', ctx), { type: 'note', text: 'altos flat at C' });
  assert.deepEqual(parseCommand('fix tuning in bar 40', ctx), { type: 'todo', text: 'tuning in bar 40' });
});

test('spoken commands are understood', () => {
  const a = parseCommand("Alto's bar fifteen.", ctx);
  assert.equal(a.trackId, 't-alto');
  assert.equal(a.start, 35);
  assert.equal(parseCommand('full mix letter bee', ctx).start, 61);
  const r = parseCommand('alto bars fifteen to twenty eight', ctx);
  assert.equal(r.start, 35);
  assert.equal(r.end, 63);
  assert.equal(parseCommand('soprano two letter see', ctx).trackId, 't-s2');
  assert.equal(parseCommand('Viva base from the top', ctx).trackId, 'v-bass');
  assert.equal(parseCommand('Stop.', ctx).type, 'pause');
  assert.deepEqual(parseCommand('Note: altos flat at letter C.', ctx), { type: 'note', text: 'altos flat at letter C' });
});

test('three-part and numbered parts', async () => {
  const { guessPart, visibleTracks } = await import('../js/parts.js');
  const parts = ['Soprano 1', 'Soprano 2', 'Alto 1', 'Alto 2', 'Tops', 'Middles', 'Lowers'];
  assert.equal(guessPart('River_Alto1.mp3', parts), 'Alto 1');
  assert.equal(guessPart('Alto 2', parts), 'Alto 2');
  assert.equal(guessPart('S2 practice', parts), 'Soprano 2');
  assert.equal(guessPart('Middles', parts), 'Middles');
  assert.equal(guessPart('Top line', parts), 'Tops');
  assert.equal(guessPart('Full mix', parts), null);
  assert.equal(guessPart('Piano only', parts), null);
  const tracks = [{ name: 'Full mix' }, { name: 'Alto 1' }, { name: 'Alto 2' }, { name: 'Lowers' }, { name: 'Tops' }];
  assert.deepEqual(visibleTracks(tracks, ['Alto 1', 'Lowers'], parts).map((t) => t.name), ['Full mix', 'Alto 1', 'Lowers']);
  assert.equal(visibleTracks(tracks, null, parts).length, 5);
  // an explicit part on the track wins over its name
  assert.deepEqual(visibleTracks([{ name: 'Guide track', part: 'Middles' }], ['Middles'], parts).length, 1);

  const c3 = { songs: [{ id: 'x', title: 'Shenandoah', tracks: [
    { id: 'f', name: 'Full mix', marks: marksFull }, { id: 'tp', name: 'Tops', marks: marksFull },
    { id: 'md', name: 'Middles', marks: marksFull }, { id: 'lw', name: 'Lowers', marks: marksFull },
    { id: 'a1', name: 'Alto 1', marks: marksFull }, { id: 'a2', name: 'Alto 2', marks: marksFull }] }] };
  assert.equal(parseCommand('middles letter B', c3).trackId, 'md');
  assert.equal(parseCommand('lowers bar 15', c3).trackId, 'lw');
  assert.equal(parseCommand('tops from the top', c3).trackId, 'tp');
  assert.equal(parseCommand('tops from the top', c3).start, 0);
  assert.equal(parseCommand('first altos letter A', c3).trackId, 'a1');
  assert.equal(parseCommand('second altos bar 15', c3).trackId, 'a2');
  assert.equal(parseCommand('alto two letter C', c3).trackId, 'a2');
});

test('times printed on a score are read as marks', async () => {
  const { marksFromTextItems } = await import('../js/scoretimes.js');
  const page1 = [
    { str: 'Let the River Run', x: 150, y: 40, h: 20 },
    { str: '0:00', x: 8, y: 150, h: 8 },
    { str: 'A', x: 330, y: 120, h: 16 }, { str: '0:09 / 0:12', x: 352, y: 118, h: 8 },
    { str: '9', x: 62, y: 270, h: 7 }, { str: '0:19', x: 8, y: 272, h: 8 },
    { str: '15', x: 62, y: 410, h: 7 }, { str: 'B', x: 85, y: 395, h: 16 }, { str: '0:33', x: 8, y: 412, h: 8 },
    { str: '2', x: 500, y: 810, h: 10 },
  ];
  const page2 = [{ str: '22', x: 62, y: 130, h: 7 }, { str: '~0:52', x: 8, y: 132, h: 8 }];
  const marks = marksFromTextItems([page1, page2]);
  assert.deepEqual(marks.map((m) => [m.t, m.bar, m.letter]), [
    [0, 1, null], [9, null, 'A'], [12, null, 'A'], [19, 9, null], [33, 15, 'B'], [52, 22, null],
  ]);
  assert.match(marks[2].label, /repeat/);
  assert.match(marks[5].label, /approx/);
  // labels split into pieces are joined
  const split = marksFromTextItems([[{ str: '1:40', x: 8, y: 100, h: 8 }, { str: '/ 2:41', x: 28, y: 100, h: 8 }, { str: '30', x: 62, y: 99, h: 7 }]]);
  assert.deepEqual(split.map((m) => [m.t, m.bar]), [[100, 30], [161, 30]]);
});

test('speed commands', () => {
  assert.deepEqual(parseCommand('slower', ctx), { type: 'speed', by: -0.1 });
  assert.deepEqual(parseCommand('Half speed', ctx), { type: 'speed', rate: 0.5 });
  assert.deepEqual(parseCommand('normal speed', ctx), { type: 'speed', rate: 1 });
  assert.deepEqual(parseCommand('speed 80', ctx), { type: 'speed', rate: 0.8 });
  assert.deepEqual(parseCommand('70 percent', ctx), { type: 'speed', rate: 0.7 });
  assert.deepEqual(parseCommand('play at 60%', ctx), { type: 'speed', rate: 0.6 });
  assert.equal(parseCommand('alto bar 70', ctx).type, 'play'); // a bar number is not a speed
});

test('starting note commands', async () => {
  for (const t of ['starting note', 'give me the note', 'Give us our notes', 'lowers starting note', 'starting note for middles', 'pitch please', 'note please', 'the note', 'starting pitch']) {
    assert.equal(parseCommand(t, ctx).type, 'startnote', t);
  }
  assert.equal(parseCommand('note: my notes are flat at C', ctx).type, 'note');
  assert.equal(parseCommand('note: give me the note earlier', ctx).type, 'note');
  assert.equal(parseCommand('alto letter B', ctx).type, 'play');
});

test('note names and pitch', async () => {
  const { parseNote, noteName, freq, isBlack, toneWav } = await import('../js/pitch.js');
  assert.equal(parseNote('A4'), 69);
  assert.equal(parseNote('c4'), 60);
  assert.equal(parseNote('F#3'), 54);
  assert.equal(parseNote('B flat 3'), 58);
  assert.equal(parseNote('Bb3'), 58);
  assert.equal(parseNote('H2'), null);
  assert.equal(noteName(54), 'F♯3');
  assert.equal(noteName(58), 'B♭3');
  assert.equal(freq(69), 440);
  assert.ok(Math.abs(freq(60) - 261.63) < 0.01);
  assert.ok(isBlack(61) && !isBlack(60));
  const wav = new DataView(toneWav(69));
  assert.equal(wav.getUint32(24, true), 22050);
  assert.equal(wav.byteLength, 44 + 2 * 44100);
});

test('score labels with a part track time ("0:01 | S2 0:03")', async () => {
  const { marksFromTextItems, parseLabel, partTag } = await import('../js/scoretimes.js');
  assert.deepEqual(parseLabel('0:01 | S2 0:03'), { '': ['0:01'], S2: ['0:03'] });
  assert.deepEqual(parseLabel('0:40 / 1:41 | A1 0:42 / 1:43'), { '': ['0:40', '1:41'], A1: ['0:42', '1:43'] });
  assert.equal(parseLabel('S2 0:03'), null);
  assert.equal(partTag('Soprano 2'), 'S2');
  assert.equal(partTag('Tops'), 'T');
  const page = [
    { str: '0:01 | S2 0:03', x: 8, y: 150, h: 8 },
    { str: 'A', x: 140, y: 120, h: 16 },
    { str: '5', x: 62, y: 270, h: 7 }, { str: '0:12', x: 8, y: 272, h: 8 }, { str: '|', x: 30, y: 272, h: 8 },
    { str: 'S2', x: 36, y: 272, h: 8 }, { str: '0:15', x: 48, y: 272, h: 8 },
    { str: 'Doo', x: 140, y: 272, h: 10 },
  ];
  const full = marksFromTextItems([page]);
  assert.deepEqual(full.map((m) => [m.t, m.bar]), [[1, 1], [12, 5]]);
  assert.deepEqual(full.tags, ['S2']);
  assert.equal(full.usedTag, '');
  const s2 = marksFromTextItems([page], { tag: 'S2' });
  assert.deepEqual(s2.map((m) => [m.t, m.bar]), [[3, 1], [15, 5]]);
  assert.equal(s2.usedTag, 'S2');
  // A part not printed on the score gets the full-mix times
  assert.equal(marksFromTextItems([page], { tag: 'A1' }).usedTag, '');
});

test('Middle Upper / Middle Lower parts (v32)', async () => {
  const { guessPart, DEFAULT_PARTS } = await import('../js/parts.js');
  const { partTag } = await import('../js/scoretimes.js');
  assert.ok(DEFAULT_PARTS.includes('Middle Upper') && DEFAULT_PARTS.includes('Middle Lower'));
  assert.equal(guessPart('Orange Sky Middle Upper.mp3', DEFAULT_PARTS), 'Middle Upper');
  assert.equal(guessPart('OCS_Mid_Lower.mp3', DEFAULT_PARTS), 'Middle Lower');
  assert.equal(guessPart('Middles', DEFAULT_PARTS), 'Middles');
  assert.equal(guessPart('Lowers', DEFAULT_PARTS), 'Lowers');
  assert.equal(partTag('Middle Upper'), 'MU');
  assert.equal(partTag('MU'), 'MU');
  assert.equal(partTag('Middles'), 'M');
  assert.equal(partTag('S2'), 'S2');
  // a saved list gets the new parts once, after Middles; removing them later sticks
  const mem = {};
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  mem.choirParts = JSON.stringify(['Soprano 1', 'Tops', 'Middles', 'Lowers']);
  const p = await import('../js/parts.js?migrate');
  assert.deepEqual(p.choirParts(), ['Soprano 1', 'Tops', 'Middles', 'Middle Upper', 'Middle Lower', 'Lowers']);
  p.setChoirParts(['Soprano 1', 'Tops', 'Middles', 'Lowers']);
  assert.deepEqual(p.choirParts(), ['Soprano 1', 'Tops', 'Middles', 'Lowers']);
  delete globalThis.localStorage;
});

test('track buttons show the part when two tracks share a name (v33)', async () => {
  const { trackLabel, trackPartNote } = await import('../js/parts.js');
  const parts = ['Tops', 'Middles', 'Middle Upper', 'Middle Lower', 'Lowers'];
  const a = { id: 1, name: 'Middles', part: 'Middle Upper' };
  const b = { id: 2, name: 'Middles', part: 'Middle Lower' };
  const c = { id: 3, name: 'Orange Colored Sky All Parts', part: null };
  const list = [a, b, c];
  assert.equal(trackLabel(a, list, parts), 'Middles · Middle Upper');
  assert.equal(trackLabel(b, list, parts), 'Middles · Middle Lower');
  assert.equal(trackLabel(c, list, parts), 'Orange Colored Sky All Parts');
  assert.equal(trackPartNote(a, [a, c], parts), '');
  assert.equal(trackPartNote({ id: 4, name: 'Middles', part: 'Middles' }, [a, { id: 4, name: 'Middles', part: 'Middles' }], parts), '');
});

test('a bar with only one known bar number is not guessed (v34)', async () => {
  const { noBarReply } = await import('../js/timestamps.js');
  const onlyBar1 = [{ t: 0, bar: 1, letter: null }, { t: 20, bar: null, letter: 'A' }, { t: 40, bar: null, letter: 'B' }];
  assert.equal(timeForBar(onlyBar1, 32), null);
  assert.deepEqual(timeForBar(onlyBar1, 1), { t: 0, approx: false });
  assert.match(noBarReply('Middles', onlyBar1, 32), /only knows where bar 1 is, so it can't find bar 32/);
  assert.match(noBarReply('Middles', [], 32), /has no bar numbers yet/);
  const twice = [{ t: 0, bar: 9 }, { t: 30, bar: 9 }];
  assert.equal(timeForBar(twice, 12), null);
});

test('bar numbers stored one digit per item are joined (v35)', async () => {
  const { marksFromTextItems, joinDigits } = await import('../js/scoretimes.js');
  assert.deepEqual(joinDigits([{ str: '1', x: 60, y: 76, h: 8 }, { str: '2', x: 64, y: 76, h: 8 }, { str: '3', x: 115, y: 81, h: 7 }]).map((i) => i.str), ['12', '3']);
  const sys = (time, y, d1, d2) => [{ str: time, x: 8, y: y + 3, h: 8 }, { str: d1, x: 60, y, h: 8 }, { str: d2, x: 64, y, h: 8 }];
  const page = [...sys('0:21', 76, '1', '2'), ...sys('0:27', 251, '1', '5'), ...sys('0:38', 573, '2', '1')];
  assert.deepEqual(marksFromTextItems([page]).map((m) => m.bar), [12, 15, 21]);
});
