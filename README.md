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
