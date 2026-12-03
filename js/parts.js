// Choir parts and "the parts I lead".
// Each track has item.part: one of the choir parts, or null for tracks meant for
// everyone (full mix, piano). Tracks made before parts existed are guessed from their name.

export const DEFAULT_PARTS = ['Soprano 1', 'Soprano 2', 'Alto 1', 'Alto 2', 'Tops', 'Middles', 'Middle Upper', 'Middle Lower', 'Lowers'];
// Parts added to the defaults later (v32, Dec 2026). A saved (edited or restored) list gets them once,
// placed after "Middles"; if the leader removes them afterwards they stay removed.
const ADDED_PARTS = [['Middle Upper', 'Middle Lower'], 'Middles', 'partsAdded1'];

const store = typeof localStorage !== 'undefined' ? localStorage : null;

function readList(key, fallback) {
  try { const v = JSON.parse(store?.getItem(key) || 'null'); return Array.isArray(v) ? v : fallback; } catch { return fallback; }
}

export function choirParts() {
  const list = readList('choirParts', DEFAULT_PARTS);
  const [names, after, flag] = ADDED_PARTS;
  if (list === DEFAULT_PARTS || !store || store.getItem(flag)) return list;
  const missing = names.filter((n) => !list.includes(n));
  const at = list.indexOf(after);
  const out = at >= 0 ? [...list.slice(0, at + 1), ...missing, ...list.slice(at + 1)] : [...list, ...missing];
  store.setItem('choirParts', JSON.stringify(out));
  store.setItem(flag, '1');
  return out;
}
export function setChoirParts(list) { store?.setItem('choirParts', JSON.stringify(list)); store?.setItem(ADDED_PARTS[2], '1'); }
export function myParts() { return readList('myParts', null); } // null = not chosen yet
export function setMyParts(list) { store?.setItem('myParts', JSON.stringify(list)); }

const norm = (s) => String(s || '').toLowerCase().replace(/[_\-.]+/g, ' ')
  .replace(/\b(sopranos?|sop|s)\s*(\d)\b/g, 'soprano $2').replace(/\b(altos?|alt|a)\s*(\d)\b/g, 'alto $2')
  .replace(/\b(\w+?)(\d)\b/g, '$1 $2').replace(/\bmid\b/g, 'middle').replace(/\s+/g, ' ').trim();
const EVERYONE = /\b(full|mix|all|tutti|everyone|choir|piano|accompaniment|backing|instrumental)\b/;

// Which choir part a track name belongs to (null = for everyone / unknown).
export function guessPart(name, parts = choirParts()) {
  const n = ` ${norm(name)} `;
  if (EVERYONE.test(n)) return null;
  // Longest part names first, so "Soprano 1" wins over "Soprano".
  for (const p of [...parts].sort((a, b) => b.length - a.length)) {
    const pn = norm(p);
    const stem = pn.replace(/s$/, ''); // "tops" also matches "top"
    if (n.includes(` ${pn} `) || (stem.length >= 3 && new RegExp(` ${stem}s? `).test(n))) return p;
  }
  return null;
}

export function partOf(track, parts) {
  return track.part !== undefined ? track.part : guessPart(track.name, parts);
}

// Tracks this leader should see: their parts plus tracks for everyone.
export function visibleTracks(tracks, mine = myParts(), parts = choirParts()) {
  if (!mine || !mine.length) return tracks;
  return tracks.filter((t) => { const p = partOf(t, parts); return p == null || mine.includes(p); });
}

// Label for a track button: its name, plus its part when another track in the list has the same name
// (e.g. two tracks called "Middles", one for Middle Upper and one for Middle Lower). v33.
export function trackPartNote(track, tracks, parts) {
  const key = (s) => String(s || '').trim().toLowerCase();
  if (!tracks.some((o) => o !== track && o.id !== track.id && key(o.name) === key(track.name))) return '';
  const p = partOf(track, parts);
  if (p == null) return 'For everyone';
  return key(p) === key(track.name) ? '' : p;
}
export function trackLabel(track, tracks, parts) {
  const note = trackPartNote(track, tracks, parts);
  return note ? `${track.name} · ${note}` : track.name;
}
