/**
 * Operator names as people say them. Feeds write the legal name ("OEBB Personenverkehr AG
 * Kundenservice"); the trip sheet shows "ÖBB". Display only: the stored name stays untouched.
 */
const KNOWN: [RegExp, string][] = [
  [/^(OEBB|ÖBB)\b/i, 'ÖBB'],
  [/^Wiener Linien\b/i, 'Wiener Linien'],
  [/^(Deutsche Bahn|DB (Fernverkehr|Regio|Regio Bus))\b/i, 'DB'],
  [/^(SBB|Schweizerische Bundesbahnen)\b/i, 'SBB'],
  [/^Trenitalia\b/i, 'Trenitalia'],
  [/^WESTbahn\b/i, 'WESTbahn'],
  [/^(Postbus|ÖBB-Postbus|OEBB-Postbus)\b/i, 'Postbus'],
  [/^Graz Linien\b|^Holding Graz\b/i, 'Graz Linien'],
  [/^(Österreichische Postbus)\b/i, 'Postbus'],
  [/^Raaberbahn\b|^GySEV\b/i, 'Raaberbahn'],
  [/^(Steiermärkische Landesbahnen|StLB)\b/i, 'StLB'],
  [/^(Salzburg AG|Salzburger Lokalbahn)\b/i, 'Salzburg AG'],
]

/** Words that say what a company is, not who it is. */
const LEGAL = /\s*(,\s*)?\b(Kundenservice|Personenverkehr|GmbH\s*&\s*Co\.?\s*KG|Ges\.?\s*m\.?\s*b\.?\s*H\.?|GmbH|AG|KG|S\.p\.A\.|SpA|S\.A\.|SA|Ltd\.?|Inc\.?|e\.V\.)(?=\s|,|$)/gi

export function operatorName(raw: string): string {
  const name = raw.trim()
  for (const [pattern, short] of KNOWN) if (pattern.test(name)) return short
  const cleaned = name.replace(LEGAL, '').replace(/\s{2,}/g, ' ').trim()
  return cleaned || name
}
