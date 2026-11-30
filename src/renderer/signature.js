// The clef and key signature at the start of a row that has pitched notes, and what follows from
// drawing one: a note prints an accidental only where it differs from the signature (or from the
// same note earlier in the bar), and when the chart is shown in another key the notes move with
// the chords.
//
// Staff positions here are the renderer's own (renderer_legacy.js, generateBalkenElement): a
// step is one line or space, C3 (middle C) is step 0, and on the staff the bottom line is the
// treble clef's E (step 2).

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const SEMIS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** The renderer's accidental codes (Chord.getNoteProfile): natural, sharp, flat. */
export const NATURAL = 0, SHARP = 1, FLAT = 11;
const ACC_SEMIS = { 0: 0, 1: 1, 11: -1, 2: 2, 12: -2 };

const SHARP_ORDER = ["F", "C", "G", "D", "A", "E", "B"];
const FLAT_ORDER = ["B", "E", "A", "D", "G", "C", "F"];
// Where each sharp and flat of a signature sits under a treble clef, as steps above the bottom line.
const SHARP_STEPS = [8, 5, 9, 6, 3, 7, 4];
const FLAT_STEPS = [4, 7, 3, 6, 2, 5, 1];

const MAJOR_COUNT = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
// A key nobody writes a signature for (G#, D#, A# major) is drawn as the key that sounds the same.
const SAME_AS = { "G#": "Ab", "D#": "Eb", "A#": "Bb", "E#": "F", "B#": "C", Fb: "E" };

/** %CLEF as the renderer uses it: "bass", or "treble" for anything else. */
export function readClef(value) {
    return typeof value === "string" && value.trim().toUpperCase() === "BASS" ? "bass" : "treble";
}
/** The step (C3 = 0) of the staff's bottom line: E3 under a treble clef, G1 under a bass clef. */
export function bottomLineStep(clef) {
    return clef === "bass" ? -10 : 2;
}

/** A key as written in %KEY ("Bb", "F#m", "C minor"): its tonic and whether it is minor. Null when there is none. */
export function readKey(key) {
    const m = /^\s*([A-G])([#b]?)\s*(m(?!aj)|min)?/i.exec(typeof key === "string" ? key : "");
    if (!m) return null;
    return { letter: m[1].toUpperCase(), acc: m[2], minor: !!m[3] };
}

/** Sharps (positive) or flats (negative) in a key's signature; 0 with no key. */
export function signatureCount(key) {
    const k = readKey(key);
    if (!k) return 0;
    let tonic = k.letter + k.acc;
    if (k.minor) {
        // The relative major: a minor third up.
        const letter = LETTERS[(LETTERS.indexOf(k.letter) + 2) % 7];
        const semis = (SEMIS[k.letter] + (k.acc === "#" ? 1 : k.acc === "b" ? -1 : 0) + 3 + 12) % 12;
        const diff = ((semis - SEMIS[letter]) % 12 + 18) % 12 - 6;
        tonic = letter + (diff === 1 ? "#" : diff === -1 ? "b" : "");
        if (Math.abs(diff) > 1) return 0;
    }
    if (tonic in SAME_AS) tonic = SAME_AS[tonic];
    return tonic in MAJOR_COUNT ? MAJOR_COUNT[tonic] : 0;
}

/** The signature's marks, left to right: { acc, step } (step: lines and spaces above the staff's bottom line). */
export function signatureMarks(count, clef) {
    const n = Math.min(7, Math.abs(count));
    // Under a bass clef every mark sits a line lower (the same notes, two steps down the staff).
    const shift = clef === "bass" ? -2 : 0;
    const out = [];
    for (let i = 0; i < n; ++i) out.push(count > 0 ? { acc: SHARP, step: SHARP_STEPS[i] + shift } : { acc: FLAT, step: FLAT_STEPS[i] + shift });
    return out;
}

/**
 * What each staff position already carries at the start of a bar under this signature, by the
 * renderer's step number (C3 = 0): a note that agrees prints no accidental of its own.
 */
export function signatureAccidentals(count) {
    const letters = count > 0 ? SHARP_ORDER.slice(0, Math.min(7, count)) : FLAT_ORDER.slice(0, Math.min(7, -count));
    const acc = count > 0 ? SHARP : FLAT;
    const info = {};
    for (let step = -70; step <= 70; ++step) info[step] = letters.includes(LETTERS[((step % 7) + 7) % 7]) ? acc : NATURAL;
    return info;
}

const noteSemis = (note) => note.octave * 12 + SEMIS[note.name] + (ACC_SEMIS[note.accidental] || 0);

/**
 * A written note as it is shown when the chart is shown in another key: moved by the interval
 * between the two tonics, so a note of the key stays a note of the key and an altered note stays
 * altered the same way. The nearer way (C to A is down a third, not up a sixth).
 */
export function shownNote(note, fromKey, toKey) {
    const from = readKey(fromKey), to = readKey(toKey);
    if (!from || !to) return note;
    const accOf = (a) => (a === "#" ? 1 : a === "b" ? -1 : 0);
    let semis = ((SEMIS[to.letter] + accOf(to.acc)) - (SEMIS[from.letter] + accOf(from.acc)) + 120) % 12;
    let steps = (LETTERS.indexOf(to.letter) - LETTERS.indexOf(from.letter) + 7) % 7;
    if (semis === 0 && steps === 0) return note;
    if (semis > 6) semis -= 12;
    // The letters moved go with the semitones moved: G to G flat is the same letter, a semitone down.
    steps = [steps - 7, steps, steps + 7].reduce((best, k) => (Math.abs(k * 12 / 7 - semis) < Math.abs(best * 12 / 7 - semis) ? k : best));
    const target = noteSemis(note) + semis;
    const step = LETTERS.indexOf(note.name) + note.octave * 7 + steps;
    let letterIndex = ((step % 7) + 7) % 7;
    let octave = Math.floor(step / 7);
    let diff = target - (octave * 12 + SEMIS[LETTERS[letterIndex]]);
    // No double sharps or flats are drawn: the plain name of the same pitch instead.
    if (diff > 1 || diff < -1) {
        const up = diff > 0 ? 1 : -1;
        const s2 = step + up;
        letterIndex = ((s2 % 7) + 7) % 7; octave = Math.floor(s2 / 7);
        diff = target - (octave * 12 + SEMIS[LETTERS[letterIndex]]);
        if (diff > 1 || diff < -1) return note;
    }
    return { name: LETTERS[letterIndex], accidental: diff === 1 ? SHARP : diff === -1 ? FLAT : NATURAL, octave };
}
