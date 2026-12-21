"""Refresh public OWCS series results. Map observations are maintained separately."""
import argparse
import datetime
import json
import re
from pathlib import Path
from urllib.request import Request, urlopen

URL = 'https://esports.overwatch.com/en-us/schedule'
OUT = Path(__file__).resolve().parents[1] / 'dist' / 'owcs-series.json'
SEASON_START = datetime.datetime.fromisoformat('2026-12-08T19:00:00+00:00')


def parse(html):
    chunks = []
    for match in re.finditer(r'self\.__next_f\.push\((.*?)\)</script>', html, re.S):
        values = json.loads(match[1])
        if len(values) > 1 and isinstance(values[1], str):
            chunks.append(values[1])
    data = ''.join(chunks)
    decoder = json.JSONDecoder()
    series = {}
    for match in re.finditer(r'\{"datetime":', data):
        row, _ = decoder.raw_decode(data, match.start())
        if row.get('matchStatus') != 'completed':
            continue
        keys = ('matchId', 'datetime', 'team1Name', 'team2Name',
                'Team 1 Score', 'Team 2 Score', 'event')
        if not all(row.get(key) is not None for key in keys):
            continue
        date = datetime.datetime.fromisoformat(row['datetime'].replace('Z', '+00:00'))
        series[row['matchId']] = {
            'id': row['matchId'], 'date': row['datetime'], 'event': row['event'],
            'teams': [row['team1Name'][0], row['team2Name'][0]],
            'score': [row['Team 1 Score'], row['Team 2 Score']],
            'season6': date >= SEASON_START,
        }
    if not series:
        raise ValueError('No completed series found. Existing snapshot preserved.')
    return series


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, help='Use a saved official schedule page')
    args = parser.parse_args()
    if args.html:
        html = args.html.read_text()
    else:
        with urlopen(Request(URL, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30) as response:
            html = response.read().decode()
    fresh = parse(html)
    existing = json.loads(OUT.read_text())['series'] if OUT.exists() else []
    merged = {row['id']: row for row in existing}
    merged.update(fresh)
    data = {
        'source': URL,
        'retrievedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'series': sorted(merged.values(), key=lambda row: (row['date'], row['id']), reverse=True),
    }
    temporary = OUT.with_suffix('.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    temporary.replace(OUT)
    print(f'Validated {len(fresh)} completed series, {sum(row["season6"] for row in fresh.values())} since Season 6 began.')


if __name__ == '__main__':
    main()
