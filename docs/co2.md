# CO₂ estimate

Transitly shows how much CO₂ a trip caused and how much the same distance would have caused by
car (trip detail, passport "CO₂ balance", profile). It is an **estimate per passenger-kilometer**,
not a carbon audit: real values depend on the vehicle, its occupancy and the electricity mix.

Code: `src/lib/co2.ts`.

## Factors (kg CO₂e per passenger-km)

From the German Environment Agency (Umweltbundesamt, UBA), *Emissionsdaten Personenverkehr*,
reference year 2024, model TREMOD 6.71B (10/2025), greenhouse gases as CO₂ equivalents including
the supply chain of fuel and electricity:

| Mode in Transitly | UBA category | Factor |
| ----------------- | ------------ | ------ |
| Car (comparison)  | Pkw, average occupancy 1.4 | 0.164 |
| Train, leg ≤ 50 km | Eisenbahn, Nahverkehr | 0.044 |
| Train, leg > 50 km | Eisenbahn, Fernverkehr | 0.026 |
| Bus, leg ≤ 50 km  | Linienbus, Nahverkehr | 0.090 |
| Bus, leg > 50 km  | Linienbus, Fernverkehr | 0.030 |
| Metro, tram       | Straßen-, Stadt- und U-Bahn | 0.042 |
| Cable car         | *assumption:* like tram/metro (electric) | 0.042 |
| Ferry             | *assumption:* no UBA figure; a cautious value for small diesel ferries | 0.120 |

Sources:
- UBA, Emissionsdaten Verkehr: <https://www.umweltbundesamt.de/themen/verkehr/emissionsdaten>
- UBA, table of passenger transport emissions 2024:
  <https://www.umweltbundesamt.de/sites/default/files/medien/366/bilder/dateien/vtv_2024_pv_tab_pdf.pdf>

Transitly only knows six categories, so the 50 km threshold stands in for local vs. long-distance
service. "Saved" is the car value minus the trip's own value, never below zero.
