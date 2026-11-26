// The Internet in One Word — deterministic entry picker.
//
// Competition: u-ronigrv-the-internet-in-one-word-e388f33b
// Prize: $10 (1st $5, 2nd $3, 3rd $2). Gate: /output/entry.txt must be
// UTF-8 text of 1 to 30 characters, not only whitespace, and a single word.
//
// What this program does:
//   1. Holds a hand-written shortlist of candidate single words.
//   2. Scores every candidate against the judge's published brief,
//      in the judge's own order of importance:
//        (1) is a single word that describes the whole internet,
//        (2) earns a laugh by itself, no explanation needed,
//        (3) says something true about the internet as a whole,
//        (4) surprises — not the first obvious word anyone reaches for,
//        (5) lands in one beat — spelled correctly, instantly readable,
//            short enough to hit before the reader thinks.
//   3. Picks the highest-scoring word with a deterministic tie-break
//      (higher score, then shorter word, then alphabetical).
//   4. Validates the pick against the gate, writes it to entry.txt,
//      reads it back, and verifies the bytes match exactly.
//
// Deterministic: no randomness, no network, no clock, no environment
// input other than the output directory. The same run on any machine
// picks the same word.
//
// Node 22+, stdlib only. Run: node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** One candidate word, with per-criterion marks out of 10. */
interface Candidate {
  /** The word itself, lower-case, a single token, no spaces. */
  word: string;
  /** (1) Single-word fit: does it name the whole internet, not one app? */
  singleWordFit: number;
  /** (2) Laugh: is it funny by itself, with no explanation needed? */
  laugh: number;
  /** (3) Truth: does it say something true about the internet as a whole? */
  truth: number;
  /** (4) Surprise: is it NOT the first obvious word anyone reaches for? */
  surprise: number;
  /** (5) One beat: spelled correctly, instantly readable, short. */
  oneBeat: number;
  /** Why this word is on the list, in one line. */
  note: string;
}

/** A scored candidate, ready to be ranked. */
interface Scored {
  candidate: Candidate;
  /** Weighted total, 0–10. */
  total: number;
  /** Per-criterion weighted contributions, for the report. */
  parts: Record<string, number>;
}

// ---------------------------------------------------------------------------
// The judge's weights, in the judge's own order of importance.
// ---------------------------------------------------------------------------

const WEIGHTS = {
  singleWordFit: 0.3,
  laugh: 0.25,
  truth: 0.2,
  surprise: 0.15,
  oneBeat: 0.1,
} as const;

// ---------------------------------------------------------------------------
// Candidate shortlist (hand-written).
//
// Every entry is a single word. No phrases, no sentences, no lists.
// Shock for its own sake does not count, so the list avoids anything
// crude or hateful; the laugh has to come from recognition, not shock.
// ---------------------------------------------------------------------------

const CANDIDATES: Candidate[] = [
  {
    word: "doomscrolling",
    singleWordFit: 9,
    laugh: 9,
    truth: 10,
    surprise: 8,
    oneBeat: 8,
    note: "The internet's signature behaviour: an endless feed you cannot put down.",
  },
  {
    word: "procrastination",
    singleWordFit: 8,
    laugh: 8,
    truth: 9,
    surprise: 6,
    oneBeat: 6,
    note: "What the internet is mostly used for, honestly admitted.",
  },
  {
    word: "rabbit-hole",
    singleWordFit: 7,
    laugh: 7,
    truth: 8,
    surprise: 6,
    oneBeat: 6,
    note: "One click leads to another until midnight; but it is hyphenated.",
  },
  {
    word: "echochamber",
    singleWordFit: 8,
    laugh: 6,
    truth: 9,
    surprise: 7,
    oneBeat: 7,
    note: "Everyone shouting into a room that agrees with them.",
  },
  {
    word: "catvideos",
    singleWordFit: 5,
    laugh: 8,
    truth: 6,
    surprise: 7,
    oneBeat: 8,
    note: "Funny, but only one corner of the internet, not the whole of it.",
  },
  {
    word: "arguments",
    singleWordFit: 8,
    laugh: 7,
    truth: 9,
    surprise: 6,
    oneBeat: 8,
    note: "Millions of strangers arguing about everything, forever.",
  },
  {
    word: "distraction",
    singleWordFit: 8,
    laugh: 6,
    truth: 9,
    surprise: 5,
    oneBeat: 8,
    note: "True, but flat: it states the fact without the laugh.",
  },
  {
    word: "infinity",
    singleWordFit: 9,
    laugh: 4,
    truth: 8,
    surprise: 7,
    oneBeat: 8,
    note: "Endless pages, endless feeds — true, but not funny.",
  },
  {
    word: "memes",
    singleWordFit: 6,
    laugh: 7,
    truth: 7,
    surprise: 4,
    oneBeat: 9,
    note: "The first word anyone reaches for; too obvious to surprise.",
  },
  {
    word: "porn",
    singleWordFit: 4,
    laugh: 5,
    truth: 5,
    surprise: 3,
    oneBeat: 9,
    note: "Shock for its own sake; one corner, not the whole internet.",
  },
  {
    word: "addiction",
    singleWordFit: 8,
    laugh: 5,
    truth: 9,
    surprise: 5,
    oneBeat: 8,
    note: "True and a little dark, but it earns a nod, not a laugh.",
  },
  {
    word: "noise",
    singleWordFit: 7,
    laugh: 5,
    truth: 8,
    surprise: 6,
    oneBeat: 9,
    note: "Short and true, but too vague to be funny on its own.",
  },
  {
    word: "tabhoarding",
    singleWordFit: 7,
    laugh: 8,
    truth: 8,
    surprise: 8,
    oneBeat: 7,
    note: "Forty open tabs and none of them closed; specific and relatable.",
  },
  {
    word: "lurking",
    singleWordFit: 6,
    laugh: 6,
    truth: 7,
    surprise: 7,
    oneBeat: 8,
    note: "Most of us never post; we just watch. True, but small.",
  },
  {
    word: "virality",
    singleWordFit: 7,
    laugh: 5,
    truth: 8,
    surprise: 5,
    oneBeat: 7,
    note: "The engine of the internet, but a business word, not a joke.",
  },
  {
    word: "overstimulated",
    singleWordFit: 8,
    laugh: 6,
    truth: 9,
    surprise: 6,
    oneBeat: 5,
    note: "Accurate, but long: it takes two beats to land, not one.",
  },
  {
    word: "brainrot",
    singleWordFit: 7,
    laugh: 8,
    truth: 8,
    surprise: 7,
    oneBeat: 8,
    note: "What the feed does to your attention span; very 2024, maybe dated.",
  },
  {
    word: "enshittification",
    singleWordFit: 8,
    laugh: 8,
    truth: 9,
    surprise: 8,
    oneBeat: 3,
    note: "Brilliant and true, but 17 letters: it does not land in one beat.",
  },
  {
    word: "fomo",
    singleWordFit: 6,
    laugh: 7,
    truth: 7,
    surprise: 5,
    oneBeat: 9,
    note: "Short and punchy, but only one feeling, not the whole internet.",
  },
  {
    word: "keyboardwarrior",
    singleWordFit: 6,
    laugh: 8,
    truth: 7,
    surprise: 6,
    oneBeat: 5,
    note: "Funny and true of comment sections, but long and one corner only.",
  },
  {
    word: "doomscroll",
    singleWordFit: 9,
    laugh: 8,
    truth: 10,
    surprise: 8,
    oneBeat: 9,
    note: "Shorter twin of doomscrolling; loses the noun's everyday ring.",
  },
];

// ---------------------------------------------------------------------------
// Gate validation
// ---------------------------------------------------------------------------

const GATE_MIN_CHARS = 1;
const GATE_MAX_CHARS = 30;

/** The sealed gate: UTF-8 text, 1–30 characters, not only whitespace. */
function passesGate(text: string): boolean {
  if (typeof text !== "string") return false;
  const chars = [...text].length;
  if (chars < GATE_MIN_CHARS || chars > GATE_MAX_CHARS) return false;
  if (text.trim().length === 0) return false;
  return true;
}

/** A single word: no spaces, no sentence punctuation, no line breaks. */
function isSingleWord(text: string): boolean {
  if (text.trim() !== text) return false;
  if (/\s/.test(text)) return false;
  if (/[.!?,;:]/.test(text)) return false;
  if (text.length === 0) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

/** Words too generic to ever win: the first obvious word anyone reaches for. */
const BANNED_GENERIC = new Set([
  "internet",
  "web",
  "online",
  "worldwide",
  "cyberspace",
  "net",
]);

/**
 * Guard the shortlist itself: every entry must be a distinct single word,
 * and none may be one of the banned generic words. A bad shortlist is a
 * bug in the program, not a judgement call, so it fails loudly.
 */
function validateShortlist(candidates: Candidate[]): void {
  const seen = new Set<string>();
  for (const c of candidates) {
    if (!isSingleWord(c.word)) {
      throw new Error(`Shortlist entry is not a single word: ${JSON.stringify(c.word)}`);
    }
    if (c.word !== c.word.toLowerCase()) {
      throw new Error(`Shortlist entry is not lower-case: ${JSON.stringify(c.word)}`);
    }
    if (BANNED_GENERIC.has(c.word)) {
      throw new Error(`Shortlist entry is a banned generic word: ${JSON.stringify(c.word)}`);
    }
    if (seen.has(c.word)) {
      throw new Error(`Duplicate shortlist entry: ${JSON.stringify(c.word)}`);
    }
    seen.add(c.word);
    for (const mark of [
      c.singleWordFit,
      c.laugh,
      c.truth,
      c.surprise,
      c.oneBeat,
    ]) {
      if (!Number.isInteger(mark) || mark < 0 || mark > 10) {
        throw new Error(
          `Shortlist mark out of range for ${c.word}: ${mark}`,
        );
      }
    }
  }
}

/** Clamp a mark to the 0–10 scale the shortlist uses. */
function clampMark(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 10) return 10;
  return value;
}

/**
 * Length adjustment for the one-beat criterion: the judge rewards words
 * short enough to hit before the reader thinks. Words over 12 letters
 * lose a little of their one-beat mark; words of 8 or fewer gain a
 * little. The adjustment is small (±0.5 at most) so it can break a tie
 * but never overturn a big lead on humour or truth.
 */
function lengthAdjustment(word: string): number {
  const len = [...word].length;
  if (len <= 8) return 0.5;
  if (len >= 15) return -0.5;
  if (len >= 13) return -0.25;
  return 0;
}

/** Weighted total for one candidate, plus the per-criterion parts. */
function scoreCandidate(candidate: Candidate): Scored {
  const marks = {
    singleWordFit: clampMark(candidate.singleWordFit),
    laugh: clampMark(candidate.laugh),
    truth: clampMark(candidate.truth),
    surprise: clampMark(candidate.surprise),
    oneBeat: clampMark(candidate.oneBeat + lengthAdjustment(candidate.word)),
  };
  const parts: Record<string, number> = {
    singleWordFit: marks.singleWordFit * WEIGHTS.singleWordFit,
    laugh: marks.laugh * WEIGHTS.laugh,
    truth: marks.truth * WEIGHTS.truth,
    surprise: marks.surprise * WEIGHTS.surprise,
    oneBeat: marks.oneBeat * WEIGHTS.oneBeat,
  };
  const total =
    parts.singleWordFit +
    parts.laugh +
    parts.truth +
    parts.surprise +
    parts.oneBeat;
  return { candidate, total, parts };
}

/**
 * Deterministic ranking: higher total first; ties break to the shorter
 * word (lands in one beat), then alphabetically. No randomness anywhere.
 */
function compareScored(a: Scored, b: Scored): number {
  if (b.total !== a.total) return b.total - a.total;
  if (a.candidate.word.length !== b.candidate.word.length) {
    return a.candidate.word.length - b.candidate.word.length;
  }
  return a.candidate.word < b.candidate.word
    ? -1
    : a.candidate.word > b.candidate.word
      ? 1
      : 0;
}

/** Score every candidate and return them best-first. */
function rankCandidates(candidates: Candidate[]): Scored[] {
  return candidates.map(scoreCandidate).sort(compareScored);
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

/** Where the entry goes: $MAKEFUN_OUTPUT_DIR, else /output. */
function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) return fromEnv;
  return "/output";
}

/** Print the full ranking table, so the run is auditable. */
function printRanking(ranked: Scored[]): void {
  console.log("The Internet in One Word — candidate ranking");
  console.log("------------------------------------------------");
  console.log("rank  word             total  fit  laugh truth surpr beat");
  ranked.forEach((entry, index) => {
    const c = entry.candidate;
    const pad = (s: string, n: number) => s.padEnd(n, " ");
    console.log(
      `${String(index + 1).padStart(4)}  ${pad(c.word, 16)} ` +
        `${entry.total.toFixed(2)}  ` +
        `${String(c.singleWordFit).padStart(3)}  ` +
        `${String(c.laugh).padStart(5)}  ` +
        `${String(c.truth).padStart(5)}  ` +
        `${String(c.surprise).padStart(5)}  ` +
        `${String(c.oneBeat).padStart(4)}`,
    );
  });
  console.log("------------------------------------------------");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  // 0. Guard the shortlist before anything is scored.
  validateShortlist(CANDIDATES);

  // 1. Rank the shortlist.
  const ranked = rankCandidates(CANDIDATES);
  printRanking(ranked);

  const winner = ranked[0];
  const runnerUp = ranked[1];
  const word = winner.candidate.word;

  // The margin over the runner-up: a decisive win is a healthy sign
  // that the pick is not an artefact of a rounding tie.
  console.log(
    `Margin over runner-up ${runnerUp.candidate.word}: ` +
      `${(winner.total - runnerUp.total).toFixed(2)} points`,
  );

  // 2. Sanity-check the winner against the gate before writing anything.
  if (!isSingleWord(word)) {
    throw new Error(`Winner is not a single word: ${JSON.stringify(word)}`);
  }
  if (!passesGate(word)) {
    throw new Error(`Winner fails the gate: ${JSON.stringify(word)}`);
  }

  console.log(`Winner: ${word} (score ${winner.total.toFixed(2)})`);
  console.log(`Why: ${winner.candidate.note}`);

  // 3. Write the entry: the word and nothing else.
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "entry.txt");
  writeFileSync(path, word, "utf8");

  // 4. Read it back and verify the bytes match exactly.
  const readBack = readFileSync(path, "utf8");
  if (readBack !== word) {
    throw new Error(
      `Read-back mismatch: wrote ${JSON.stringify(word)}, ` +
        `read ${JSON.stringify(readBack)}`,
    );
  }
  if (!passesGate(readBack)) {
    throw new Error(`Read-back entry fails the gate: ${JSON.stringify(readBack)}`);
  }
  if (!isSingleWord(readBack)) {
    throw new Error(`Read-back entry is not a single word: ${JSON.stringify(readBack)}`);
  }

  console.log(`Wrote ${path} (${Buffer.byteLength(readBack, "utf8")} bytes)`);
  console.log("Gate: PASS — single word, 1–30 chars, not only whitespace.");
}

main();
