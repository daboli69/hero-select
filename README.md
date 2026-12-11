# Hero Select

A static Overwatch companion for map picks, team counters, ban suggestions, and practice. Set your competitive queue, rank, map, and role before the match. Add enemies as you spot them, then choose **Counter this team** to compare your current hero and possible swaps.

## Season 6

Chasing Shadows includes Hudson and the Blizzard World rework. The Season 6 tab shows balance changes for the selected format. Blizzard scheduled the 6v6 Role Queue test through January 4, 2027.

- **5v5 Role Queue** uses Blizzard statistics via OverFast, OWTICS, Counterwatch, and CounterPickGG.
- **6v6 Role Queue** uses two slots per role. **6v6 Competitive Open Queue** allows flexible roles with up to two tanks. Both use Counterwatch's pooled 6v6 data and general CounterPickGG ratings. The pooled data may include earlier patches. Measured 6v6 ban rates are unavailable in the imported sources.
- The app handles sparse data without assigning a fictional win rate. Hudson’s matchup tips use his abilities while statistical samples build.

## Run locally

Serve the static files over HTTP with Python 3.

```sh
python -m http.server 8000 --directory dist
```

Open http://localhost:8000. No API keys or build step are required. The site can also run from any static host, including GitHub Pages where the repository's plan supports it. Publish the contents of `dist/` as the site root.

Run the tests with Node.js 20 or newer.

```sh
node --test tests/*.test.mjs
```

[Blizzard Season 6 patch notes](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/)

## In-match verification

With a current hero selected, Quick pick puts enemy entry and the stay-or-swap
verdict above the match settings. Tap an enemy chip to correct it.

Run the scoreboard simulations with Python Playwright and Chromium using
`python tests/respawn.browser.py https://daboli69.github.io/hero-select/`.
The clock measures scripted entry and finding the answer. The simulated
deadlines are 8 seconds for single-enemy and correction scenarios and 20
seconds for the gradual lineup scenario.

### Matchup evidence audit

- Counterwatch's dated Gold 5v5 and 6v6 slices publish opponent IDs, sample
  counts and observed win rates. These pairs pool maps, sides, regions,
  platforms and game types. The 6v6 rows also pool both queue formats.
  The two Gold extracts published December 10 contain 3,078 and 2,995
  rows respectively, including mirrors and thin samples. Row counts
  represent matchup entries, with matches able to contribute to several entries.
- Counterwatch's patch segments contain hero-level matches and wins by
  format, rank and game type. The tested segments have no opposing hero or
  map column. The regular map rows have no opponent column.
- The November 27 and December 10 rolling pair extracts overlap. The
  candidate's agreement with the later pooled rates rose from 48.45% to
  49.82% across 10,857 within-role hero comparisons for 54 enemies. The
  95% interval from resampling enemy groups was +0.98 to +1.76 percentage
  points. This describes sensitivity to the enemies sampled. Overlapping
  matches and missing map-specific pair results prevent patch or map validation.
  Estimating the effect of swapping would require pre- and post-swap observations.

To reproduce the rolling comparison, run
`node scripts/check-matchup-samples.mjs FROZEN_DIST EARLIER_SLICE LATER_SLICE`.
Use the November 28 deployed data archive (workspace site revision
`1340ae0`), with Counterwatch Gold 5v5 slice versions 141 and 154. Gold is
the default tier used for the audit.

### Practical swaps and Cassidy confirmation

When you have saved heroes for your selected role, the first stay-or-swap
verdict checks those heroes. The full swap list is still available below.
Use the scoreboard simulation with the seeded practice pool by adding
`--practical` to the command above.

Cassidy's browser drill can shortlist one sensitivity for a separate
Practice Range check. Record four matched blocks per day and run two days
with reversed setting order and a fresh target sequence. The trainer
records paired time-to-first-hit gains and first-shot hits. A change needs
at least a 5% and 50 ms speed gain on each day, a speed gain in at least
three of the four pairs, and no daily drop in first-shot hits.
