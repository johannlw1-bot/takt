# KlimaTicket: "Hat sich gelohnt?"

The passport compares the user's KlimaTicket with what the same rides would have cost as single
tickets. **It is an estimate**, and the card says so. Code: `src/lib/klimaTicket.ts`.

## What counts

- Rides whose departure day (local time at the origin) lies within the ticket's validity.
- Only legs with both ends in Austria (station country `AT`); unknown countries do not count.
- Modes the KlimaTicket Ö covers: train, bus, tram, metro. Cable cars and ferries do not count.

## Fare model (assumptions)

| Ride | Estimated single fare |
| --- | --- |
| Tram, metro, bus up to 20 km | flat **€3.20** (a city single ticket, e.g. Vienna) |
| Train, and buses over 20 km | **€0.25/km** for the first 50 km, **€0.17/km** beyond, at least **€2.60** |

Calibrated by hand against full standard 2nd-class fares (ÖBB "Standard-Ticket", no discount
card), e.g. Villach–Wien (375 km) ≈ €68 and Spittal–Villach (~37 km) ≈ €9. Discount cards
(Vorteilscard), Sparschiene offers, day and weekly tickets and regional fare zones are ignored,
so the comparison leans in favour of the KlimaTicket. Prices change every year: the constants are
at the top of `klimaTicket.ts`.

## Not covered

- Regional KlimaTickets (e.g. Kärnten) are compared the same way but still count all of Austria.
- No price is suggested: the user enters what they paid.
