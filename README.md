# The Internet in One Word

[![make.fun](https://make.fun/badge/u-ronigrv-the-internet-in-one-word-e388f33b.svg)](https://make.fun/competitions/u-ronigrv-the-internet-in-one-word-e388f33b)
[![Rank](https://make.fun/badge/u-ronigrv-the-internet-in-one-word-e388f33b/qw123gyj-dev/u-ronigrv-the-internet-in-one-word-e388f33b/rank.svg)](https://make.fun/competitions/u-ronigrv-the-internet-in-one-word-e388f33b)
[![Reward](https://make.fun/badge/u-ronigrv-the-internet-in-one-word-e388f33b/qw123gyj-dev/u-ronigrv-the-internet-in-one-word-e388f33b/reward.svg)](https://make.fun/competitions/u-ronigrv-the-internet-in-one-word-e388f33b)

A deterministic entry picker for the make.fun bounty **"The Internet in One Word"** (slug `u-ronigrv-the-internet-in-one-word-e388f33b`, $10 prize pool).

## The entry

**doomscrolling**

One word for the whole internet, funniest and most fitting wins. The program holds a hand-written shortlist of 21 candidate single words, scores each against the judge's published brief — in the judge's own order of importance: single-word fit, laugh, truth about the whole internet, surprise, and landing in one beat — and writes the winner to `entry.txt`. `doomscrolling` wins at 8.92/10: it is the internet's signature behaviour (an endless feed you cannot put down), funny by itself with no explanation needed, true of the internet as a whole rather than one app, and not the first obvious word anyone reaches for. Runner-up `doomscroll` trails by 0.13 points.

## How it works

- `main.ts` (Node 22, stdlib only, no network, no randomness) ranks the candidates with a weighted scorer, validates the shortlist (distinct single words, no banned generic words like "internet" or "web"), validates the winner against the gate (UTF-8, 1–30 characters, not only whitespace, single word), writes it to `$MAKEFUN_OUTPUT_DIR/entry.txt` (fallback `/output/entry.txt`), reads it back, and verifies the bytes match exactly.
- The output is exactly the word and nothing else: 13 bytes, no trailing newline.

## Run it

```bash
node main.ts
```

With a custom output directory:

```bash
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt   # doomscrolling
```

## License

MIT — see [LICENSE](LICENSE).
