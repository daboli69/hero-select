// OWTICS season 26, displaySeason 6, OW era, launch split.
export const seasonId='U2Vhc29uOlMyNk0w';
export const seasonLabel='Season 6';
export function verifiedRegions(regions){
 return Object.fromEntries(Object.entries(regions).map(([region,tiers])=>[region,
  Object.fromEntries(Object.entries(tiers).map(([tier,scopes])=>[tier,
   Object.fromEntries(Object.entries(scopes).filter(([,record])=>record?.season===seasonId))
  ]))
 ]));
}
