"""Snapshot active perk effects and public OWTICS pro pick counts."""
import concurrent.futures
import datetime
import functools
import importlib.util
import json
import pathlib
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('blend', ROOT / 'scripts/import-blend-data.py')
blend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blend)


def source_slugs():
    raw = blend.curl('https://owtics.gg/en-US/hero.data?region=AMER&tier=GOLD&mode=COMPETITIVE')
    payload = blend.unflatten(json.JSONDecoder().raw_decode(raw)[0])
    query = blend.query_data(payload['app/routes/hero']['data'], 'GetHeroesStatistics')
    return {blend.norm(hero['slug']): hero['slug'] for hero in query['heroes']}


def hero_perks(hero, slugs):
    slug = urllib.parse.quote(slugs[blend.norm(hero['key'])], safe='')
    url = f'https://owtics.gg/en-US/hero/{slug}.data?region=AMER&tier=GOLD'
    raw = blend.curl(url)
    payload = blend.unflatten(json.JSONDecoder().raw_decode(raw)[0])
    query = blend.query_data(payload['app/routes/hero.$slug']['data'], 'GetHeroBySlug')
    source_hero = query['heroBySlug']
    assert blend.norm(source_hero['slug']) == blend.norm(hero['key'])
    counts = {row['perk']['id']: row['pickedCount'] for row in source_hero['perkPickRates'] or []}
    perks = [
        {
            'name': perk['name'],
            'level': perk['level'],
            'effect': perk['description'],
            'picks': counts.get(perk['id'], 0),
        }
        for perk in source_hero['perks']
        if perk['isActive'] and perk['level'] in (2, 3)
    ]
    assert {perk['level'] for perk in perks} == {2, 3}, hero['key']
    return hero['key'], {'slug': source_hero['slug'], 'perks': perks}


def main():
    fetch = functools.partial(hero_perks, slugs=source_slugs())
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        rosters = dict(executor.map(fetch, blend.CAT['enemyHeroes']))
    dataset = {
        'source': 'OWTICS · OWCS pro matches',
        'retrievedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'heroes': rosters,
    }
    target = ROOT / 'dist/perk-data.mjs'
    target.write_text('export default ' + json.dumps(dataset, ensure_ascii=False, separators=(',', ':')) + ';\n')
    covered = sum(any(perk['picks'] > 0 for perk in hero['perks']) for hero in rosters.values())
    print(f'Imported active perks for {len(rosters)} heroes. {covered} have recorded OWCS picks.')


if __name__ == '__main__':
    main()
