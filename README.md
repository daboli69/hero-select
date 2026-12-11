# Hero Select

A static Overwatch companion for map picks, team counters, ban suggestions, and practice. Set your competitive queue, rank, map, and role before the match. Choose **Tank**, **DPS**, or **Support**, then use a map pick or choose your current hero to open Match view. Everyone can use the same public link with their own browser preferences.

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

## Practice backups and climb tracking

Choose a base hero in **Practice pool** to find backups for that hero in your selected role. Recommendations use the selected queue, rank, map, and the applicable official and community evidence. Your practice hero and data rank are remembered for the selected role or ladder. The Platinum 5v5 Torbjörn preset retains its specific practice cues. In the PC Americas King’s Row
bundled data, Ashe covered Pharah and Echo, and Mei covered the Sigma scenario.
Live rates, map, bans, teammates, and the practice pool can affect results.
The match card considers a saved backup only when it has a rated edge against
a spotted enemy that is a weak matchup for Torbjörn.

The King’s Row Point A defense callout is a provisional Hotel flank placement.
The comparison is the inside point-side doorway versus the objective-side wall
outside the same exit. Both are intended to cover the same doorway. The audit
had zero verified contested fights and zero verified uncontested fights.
A current-patch replay and custom lobby are still needed to check that each
spot acquires the same route and measure how each is cleared. The callout is
limited to Platinum 5v5 Torbjörn on defense.

**Climb** stores results manually in the current browser. Each Role Queue keeps independent Tank, DPS, and Support histories. Open Queue uses one ladder with any hero or role. Existing entries and targets are treated as 5v5 Role Queue. Each estimate uses the last 20–40 signed changes for that ladder once at least 20 have been logged. Match histories can record one swap and can be corrected
after saving. The model resamples short groups of games and reports the middle
80% of estimated pace as a game-count range only when the lower pace is
positive. Use the number shown by Overwatch, and record a draw as a draw.
The estimate assumes comparable matchmaking and rank modifiers and cannot
attribute an outcome to a hero in a swapped game.

### Freshness audit · December 11, 2026

| Source | Published scope and data date | Deployed import or fetch | Refresh |
| --- | --- | --- | --- |
| Blizzard via OverFast | Competitive 5v5; upstream sample date unavailable | Live response per platform, region, tier and map. Built-in fallback is Gold PC Americas King’s Row, fetched Dec 10 at 21:50 UTC. | Open, filter change, manual refresh, and a check each hour the browser tab is active. An overdue tab checks on becoming visible. |
| OWTICS | Season 6 (tier and region, with per-map rows); exact day unavailable | Imported Dec 10 at 21:51 UTC | Manual snapshot |
| Counterwatch | Rolling community 5v5, selected tier; Platinum v154 generated Dec 10 at 07:51 UTC. Public manifest offered v155 on Dec 11. | Imported Dec 10 at 21:51 UTC | Manual snapshot |
| CounterPickGG | General matchup ratings; underlying rating date unavailable | Imported Dec 10 at 21:51 UTC | Manual snapshot |

GitHub Actions history before this change showed Pages deployments and no
scheduled imports. **Data & method → Data freshness** shows the local
per-scope request times and the bundled snapshot versions. The browser tests
simulate an hourly request and a 503 to verify that the map and rank caches
retain their last good values. Closed browsers leave snapshot refresh to
manual publishing.
