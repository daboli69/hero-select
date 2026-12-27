# Hero Select

A static Overwatch companion for map picks, team counters, ban suggestions, and practice. Set your competitive queue, rank, map, and role before the match. Choose **Tank**, **DPS**, or **Support**, then use a map pick or choose your current hero to open Match view. Everyone can use the same public link with their own browser preferences.

## Season 6

Chasing Shadows includes Hudson and the Blizzard World rework. The Season 6 tab shows balance changes for the selected format. Blizzard scheduled the 6v6 Role Queue test through January 4, 2027.

- **5v5 Role Queue** uses only OWTICS records tagged with the Season 6 launch ID. Rates are regional. OWTICS supplies no platform split, so the app uses those rates on PC only. Grandmaster includes Champion.
- **6v6 Role Queue** and **6v6 Competitive Open Queue** use Counterwatch Season 6 ranked hero results by tier, pooled across both queues and all maps. No separate region or platform filter is available.
- **Perks** use kit suggestions. Unscoped OWCS pick totals are excluded.
- **Climb** filters by season. Untagged entries count from December 9 UTC, the first full day after launch. Older entries remain in browser storage.

## Team pairings

Desktop Quick pick shows portraits and assignments for the selected map. Change plans with the button on the map image. In Match view use **Pairings**. Click a portrait in your role to play that hero. Known allies occupy their slots and marked bans remove heroes. All 31 maps have two editorial plans. 5v5 has one tank, 6v6 Role uses 2–2–2, and Open starts at 2–2–2 with a flexible 1–3–2 alternative.

In 5v5, dedicated solo-tank lineups pair DPS and supports around the tank's engage style and the map. Confirmed heroes keep their slots. Team switch rankings combine verified seasonal individual hero results with tactical ability combinations. CounterPickGG threat coverage contributes after opponents are entered.

6v6 map picks prioritize positions in the two tactical plans. Ban suggestions prioritize map threats outside the planned lineup. Both use a small tier adjustment. No measured current-season 6v6 map, ban or pair rates were available. Only ranked hero observations with at least 80 weighted matches contribute. The displayed rate is weighted wins divided by weighted matches. For ranking, the deviation from 50% is shrunk toward even with 200 neutral matches and capped at ±10 percentage points. In-match 6v6 counter scoring uses 75% general matchup guidance and 25% map and tier fit before side adjustments. These editorial weights have no measured effect on wins.

Run `python scripts/import-ranked-six.py` for a manual refresh of the Counterwatch latest open Season 6 balance segment. Inspect the snapshot metadata and rerun the tests before publishing. Changing the season requires checking the new segment boundaries first.

## Personalizing the lineup

Use **Replace** under a hero in your role to take that slot. Once you choose your hero, click any other suggested lineup portrait to add that teammate, including another hero in your role. Use **Change hero** below the portrait to pick a different teammate. Click a confirmed teammate to edit or clear them. Green slots are confirmed. **Pairings** opens the same editor during a match. Your current hero occupies one slot. Suggested teammates never count toward the team's style, threat coverage, or Climb records until confirmed.

After confirming a teammate, **Team switches** shows up to three eligible alternatives before the first enemy appears. Pairings and Match view share this ranking. The score uses the current hero role, queue, map, rank and confirmed allies. When a side is set, its tactical fit on the selected map type receives 10% weight. Displayed hero win rates are unchanged. The first spotted enemy switches the list to counters. Clearing the last enemy restores team suggestions.

The team label is the most common overlapping style tag among confirmed heroes, with the map template breaking ties. With fewer than two heroes it remains a plan. Mixed labels indicate less than 67% overlap with the leading style. Tactical links include speed for ground tanks and support for a dive. A CounterPickGG guide score of 3 or lower marks an exposed teammate and 7 or higher marks a possible answer. Before enemies are entered, the app checks possible threats across the guide. After entry, it checks spotted threats only. The score combines covered exposures (0.55), shared playstyle (0.25) and a complementary job (0.45 when present). These are editorial adjustments, separate from measured individual rates.

The [2026 OWCS World Finals](https://esports.overwatch.com/en-us/news/owcs-2026-world-finals-viewers-guide) preceded the new season. Rolling Counterwatch pair data crosses season boundaries. Neither is used as current-season evidence. Climb stores confirmed allies locally when logging a game with the selected hero and no recorded swap. **Why these picks** shows matching personal pairs for this queue and tier across maps. Results overlap across teammates and are descriptive only.

The comp follows the confirmed team. Once you confirm a tank, or three heroes including yours, their shared style replaces the map template. Tanks count three times, and ties keep the map's own plans. The Pairings header, the suggested open slots, 6v6 map picks, 6v6 team switches and 6v6 ban suggestions all use that style. Heroes that also suit the map's main plan keep a small edge. Without a tank, a single teammate does not change the plan.

In Match view, the portrait grid has an **Enemies** and **Teammates** switch. Press **T** to flip it. In teammate mode, a click confirms or clears a teammate, and the comp line updates right away. **My team** opens automatically in Match view.

## Tank

The **Tank** tab is for learning tank in solo queue. It has two parts.

**Their tank** answers one question: what beats the enemy tank? Click their tank and the best counter shows at the top, with two backups and the tanks to avoid. These come from CounterPickGG's editorial tank matchup ratings (out of 10). They are not win rates, and they do not change by rank or map.

**Best tank for your team** ranks tanks by how they fit your teammates, not by win rate. Click your teammates' portraits (two DPS and two supports in 5v5; 6v6 Role adds the other tank). Once two teammates are in, their shared style (Brawl, Dive, Poke or Rush) leads the ranking. Specific kit pairings add to it, such as Lúcio's Speed Boost with Reinhardt or Nano Boost on a Winston jump. The map's own plan counts when it agrees with the team. With no teammates entered, tanks are ranked for the map's plan. If you set their tank too, each suggestion shows its matchup rating against it.

Opening the tab fills empty slots from teammates and enemies you already entered in Match view.

## Your profile

**My profile** in setup looks up a public Overwatch career profile by BattleTag (Name#1234). The lookup goes through [OverFast](https://overfast-api.tekrop.fr/), an unofficial service that reads Blizzard's public profile pages. The profile must be public in Overwatch under Options › Social › Career Profile Visibility. The result is saved only in this browser.

The dialog shows your competitive ranks, can set the app's rank from your profile, lists your most played heroes for the selected role, and can save the top three to your practice pool. In Match view, **Your heroes** shows up to three heroes you have played at least three competitive games on. They are ordered by blending the app's own ranking for the current map, team and enemies (55%) with how much you play each hero (25%) and your win rate, shrunk toward 50% by 20 neutral games (20%). These are your own results on your current platform and do not change any source rate. Blizzard's profile can lag behind your latest games.

**Map votes** remembers favorites separately from the practice pool. It ranks each map by the best selected hero in your role. PC 5v5 averages the hero's Season 6 map and tier win rates equally to reduce the impact of extreme map rates with unknown sample sizes. The displayed percent is the original map rate. The 6v6 list uses map tactics and the pooled rank adjustment. Selecting a map updates Hero Select only.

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
verdict above the match settings. Click an enemy chip to correct it.

On desktop, choose **Match view** to keep the match controls at the top and
the roster beside the verdict. The browser remembers this choice on reload
and after you pick your next hero. **Exit match view** turns off automatic
entry. **New match** returns to setup. Clicking a different enemy tank
replaces the only tank in 5v5. Use **Undo** to reverse the last edit.
With the browser focused, press E to search or Tab into the roster and use
arrows and Enter. No global hotkeys or game integration are required.

Run `python tests/second-monitor.browser.py SITE_URL` to verify the desktop
layout, keyboard controls and saved Match view preference.

Run the scoreboard simulations with Python Playwright and Chromium using
`python tests/respawn.browser.py https://daboli69.github.io/hero-select/`.
The clock measures scripted entry and finding the answer. The simulated
deadlines are 8 seconds for single-enemy and correction scenarios and 20
seconds for the gradual lineup scenario.

### Compare matchups

Enter a teammate or enemy and open **Compare matchups** above the portrait grid. Each column uses the selected hero’s own OWTICS pair baseline. The table follows visible swap options and prioritizes the focused opponent. Each cell shows the observed win rate difference in percentage points, the rate itself and approximate weighted games. OWTICS returns selected pairings without rank, map, queue, side or region filters. Missing records and samples below 200 show a dash. These results do not alter the verdict.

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

**Respawn** hides secondary controls while keeping enemy portraits, the decision, and alternatives in place. **New fight** clears temporary problems, priority and ultimate. **New round** also resets the objective, flips attack or defense if selected, and leaves previous opponents unconfirmed until clicked. **Positioning** offers tactical landmarks to test, without claiming that specific sightlines have been verified.

**Comfort** stores a 1–5 rating and a separate competitive status. Main and Comfortable heroes get a bonus. Learning heroes remain available for practice. The optional strict checkbox limits live recommendations to Main and Comfortable. Saving a practice hero alone never restricts a verdict. The default 5v5 tier preference softly penalizes results below 48%. The 50% and 52% settings are strict.

Personal form uses at most 40 current-season decisive games per hero, role and queue, excluding swaps. After 10 games the bonus is 0.42 times the win fraction above 50% after adding 24 neutral results, capped at ±0.055. Tags and last-selected side are descriptive. Team counts reflect known heroes only. Evidence badges compare guide direction to seasonal pair records with 200 or more weighted games and a two-point difference. They do not estimate a swap’s causal benefit.

Cassidy's browser drill can shortlist one sensitivity for a separate
Practice Range check. Record four matched blocks per day and run two days
with reversed setting order and a fresh target sequence. The trainer
records paired time-to-first-hit gains and first-shot hits. A change needs
at least a 5% and 50 ms speed gain on each day, a speed gain in at least
three of the four pairs, and no daily drop in first-shot hits.

## Practice backups and climb tracking

Choose a base hero in **Practice pool** to find backups for that hero in your selected role. Recommendations use the selected queue, rank, map, and the available seasonal rates and general tactical advice. Your practice hero and data rank are remembered for the selected role or ladder. The Platinum 5v5 Torbjörn preset retains its specific practice cues. In the PC Americas King’s Row
bundled data, Ashe covered Pharah and Echo, and Symmetra covered the Sigma scenario.
Seasonal rates, map, bans, teammates, and the practice pool can affect results.
Practice order chooses up to three complementary heroes. Each must cover at least one previously unmet need.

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

### Season 6 source check

A daily ChatGPT scheduled task runs outside the browser at approximately 10:30 UTC. Run `python scripts/refresh.py` in a clean checkout with Python 3, curl and Node 24. It stages a temporary release, checks source coverage and season IDs, runs the Node suite, then copies validated files and updated asset references into dist. The scheduled task runs browser checks before publishing and verifies GitHub Pages afterwards. Review new seasons and balance notes separately.

OWTICS supplies 744 map, 24 tier and 24 ban tables. When a map query fails, the importer tries hero detail pages with matching tier, season and region. It retains the original import date unless every previously recorded hero is covered. More than 25% retained maps stops the release. Season ID `U2Vhc29uOlMyNk0w` covers the Season 6 launch split. The two Counterwatch snapshots must use the latest open ranked balance window. CounterPickGG supplies general tactical ratings only. OWCS series are checked without inferring missing map picks or perks.

## Map meta and OWCS

The Map meta tab shows seasonal ranked picks for the selected map and a separate OWCS series log. Refresh the public OWCS series snapshot with `python scripts/import-owcs.py`. The December snapshot contains 299 completed series from the public schedule, all before Season 6. The archive is opt-in. The schedule gives series results without hero or perk telemetry. OWTracker is linked as a ranked reference.

Populate `dist/owcs-observations.json` only with audited map records. Each entry in `maps` links to a schedule `series` ID and a catalog `map` key. Keep one record per played map, with `mapNumber` and a source permalink or VOD timestamp for auditing. List the two teams in schedule order. Each team's `heroes` contains every observed distinct hero used during that map. Set `complete` only when both teams' swaps are covered. The hero denominator is two team-maps per complete map. Each team's `perks` lists individual verified selections as objects with `hero`, `tier` (2 or 3), and `name`. Record a selection once per occurrence. Missing or unreadable choices stay out of the perk denominator. Current-season stats only join observations against the current-season series IDs. Do not import aggregate counts that lack dates, match IDs, or map attribution into this view.

Run `python tests/pro-meta.browser.py SITE_URL` to check the production data and a separate simulated match with known hero and perk counts.

### Match decisions and switch review

The next-fight line recognizes six tactical pairings. Focus takes priority, then the selected problem. These are manual cues, with no live detection or inferred cooldowns. An eligible swap can keep the lead within 0.04 score units as enemies are added. The normal swap threshold still applies. Removing a hero or changing context triggers a fresh comparison. The verdict badge opens observed pair evidence and matching personal switch reports.

Climb records the opening hero, latest switch, enemies at that switch, and last observed lineup separately. A switch rating and specific opponent are optional. Edit a game and choose Skip to remove a rating. Reports stay in browser storage and never boost a hero's score. Weekly priorities require five decisive logs with the same issue or enemy in seven days and more losses than wins. Season summaries group by role and queue. Save times approximate sessions with a one-hour gap.

Run node --test tests/*.test.mjs and python tests/fight-review.browser.py http://localhost:4344 against a server hosting dist. Browser scenarios use simulated inputs.

### Swap timing and checkpoint cues

Select Ult 80–99% or Ult ready in the match panel. Click again to clear. The current hero gets 0.08 or 0.14 tactical score credit respectively. Last-touch phases use 0 or 0.18, and Need to stall removes both. These are judgment calls, not measured win probabilities. If charge changes a swap into a stay, the normal fight verdict names the alternative to reassess. New fight, hero changes and round resets clear charge.

King’s Row, Dorado, Numbani, Hollywood and Watchpoint Gibraltar have side-specific landmark cues. The live switch summary needs five ratings for exactly the same switch and focused or sole opponent in the same season, queue and role. It pools maps and counts only Yes as solved. It does not alter rankings.

The staged refresh checks individual CounterPickGG rows and columns for coverage loss above 20% and flags missing heroes. Run python tests/swap-cost.browser.py with the site URL for simulated desktop checks.
