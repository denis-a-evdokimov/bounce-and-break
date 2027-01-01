// The note boundary: what a note may contain and how it travels in the URL fragment. No DOM, no storage.
export const MAX_NOTE_LENGTH = 48;
// Earlier trips of the brick. The last value means "this many or more".
export const MAX_TRIPS = 3;

// "#m1=note" is an old link without earlier trips. "#m2=T:note" carries T earlier trips.
const PREFIX = /^#(?:m1=|m2=([0-3]):)/;
// 48 code points of four UTF-8 bytes each, as "%XX".
const MAX_COMPONENT_LENGTH = MAX_NOTE_LENGTH * 4 * 3;
// Only the output alphabet of encodeURIComponent, so raw delimiters and extra fields fail.
const COMPONENT = /^(?:[A-Za-z0-9\-_.!~*'()]|%[0-9A-Fa-f]{2})+$/;
// Controls, format characters, line breaks, other whitespace and surrogates are not in this list.
const ALLOWED = /^[\p{L}\p{M}\p{N}\p{P}\p{S} ]*$/u;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

export function trimNote(text) {
  return text.replace(/^ +| +$/g, '');
}

// Returns { note } for good text, or { error: 'empty' | 'too-long' | 'characters' }. Never repairs or cuts.
export function checkNote(text) {
  const note = trimNote(text);
  if (note === '') return { error: 'empty' };
  if (!ALLOWED.test(note) || !VISIBLE.test(note)) return { error: 'characters' };
  if ([...note].length > MAX_NOTE_LENGTH) return { error: 'too-long' };
  return { note };
}

// The trips of the next link when a friend passes the brick on.
export function forwardTrips(trips) {
  return Math.min(trips + 1, MAX_TRIPS);
}

// The note must have passed checkNote. Chat apps can drop punctuation at the end of a link,
// so the marks that encodeURIComponent leaves raw are escaped too.
export function giftToFragment(note, trips) {
  const escape = (mark) => `%${mark.charCodeAt(0).toString(16).toUpperCase()}`;
  return `#m2=${trips}:` + encodeURIComponent(note).replace(/[!'()*.~\-_]/g, escape);
}

// Returns { note, trips }, or null for any other fragment. The trip count is not proof of anything.
export function giftFromFragment(fragment) {
  const prefix = PREFIX.exec(fragment);
  if (!prefix) return null;
  const component = fragment.slice(prefix[0].length);
  if (component.length > MAX_COMPONENT_LENGTH || !COMPONENT.test(component)) return null;
  let text;
  try {
    text = decodeURIComponent(component);
  } catch {
    return null;
  }
  const { note } = checkNote(text);
  return note === undefined ? null : { note, trips: Number(prefix[1] ?? 0) };
}
