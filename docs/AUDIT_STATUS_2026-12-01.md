# Permitted to Build — current audit status
**Research state:** December 1, 2026. **Not a completed certification or citywide census.**

## Governing principle
Display a documented origin-to-receiver relationship when supported by the City, SDHC, a recorded instrument, or a consistent evidence-led research reconciliation. Do **not** hide a relationship because a separate executed allocation schedule, construction final, or occupancy document has not been located. Keep a second, precise clarification indicator for the missing evidence. Track five different claims separately: identity/location, relationship, number of units, receiving-site completion, and sender-specific occupancy.

Where records conflict, apply the latest *competent and relevant primary evidence to the specific field*; preserve the superseded claim in the provenance register, never silently delete it. Recency alone does not convert a preliminary estimate into controlling legal evidence.

## Master and joins
- Current research source: `Permitted_to_Build_MASTER_IBA643_PRIORITY_ENTITY_EXPANDED_2026-11-30.xlsx`, 74 original sheets, 55 Query Base rows, 12 primary/current transfer rows, 173 quantified units.
- December 1 working audit version: 77 sheets, preserving all 74 originals and adding `Geographic Audit 2026-12-01`, `Evidence Queue 2026-12-01`, and `Public Records Verified 12-01`.
- The working master corrects the receiver point for `P2B-T-003` from `GIS Locations`, using the canonical location for “1267 11th Avenue,” also described as 1267 Eleventh Avenue: 32.71858348176153, -117.1544025772377.
- Current primary GIS coverage: **5/12 full coordinate pairs, 3/12 one endpoint, 4/12 neither endpoint**. The other documented pathways must remain visible in source-named relationship panels, not vanish from the website. No coordinates were invented.
- Audit scan: 74 worksheets, 55 query-base rows, 328 Evidence Register rows, 19 Open Records Entity Leads, and 59 preliminary issue classifications. This is a structural/internal join audit, **not an exhausted external government-database inquiry**.
- The earlier 57-row November 28 downloadable CSV is historical and **not** the controlling 55-row November 30 query universe. The public dashboard still needs a full current master-to-public-export synchronization.

## High-priority findings
- **The Bel**: SDHC's 2026 June opening documentation supports **79 restricted apartments and one manager unit**. Current November 30 correction `COR-001` gives primary SDHC Density Bonus sender scope as **24 Park Summit + 35 The Lindley = 59**. An earlier administrative reconstruction accounts for **71 incoming** (those 59 plus 12 additional) and an 8-own-unit accounting model. Display 59 as the currently SDHC-supported sender scope and 12 as separate administrative reconstruction, with the historical 79-unit arithmetic retained rather than mischaracterized as seven legally reviewed executed allocations.
- **The Refuge / Amani**: the 41-unit aggregate is represented once. **21 Cleveland/Kanso** directly documented administratively; **14 Flora + Fauna** and **6 Apollo** analytically attributed at stated confidence. Rowyn is superseded. Separate receiver legal-credit and individual occupancy documents.
- **T-003 Digital-Columbia → 1267 Eleventh**: coordinate pair now internally joined using official SanGIS/SANDAG address-point alias; site and project identity must still be cross-checked against recording/permit lineage.
- **T-1010 Montezuma → Hobart**: City Resolution R-313815 (December 7, 2021), PDP No. 2487055, identifies **2** off-site units from the 6253–6273 Montezuma Road development at **6204 and 6206 Hobart Street**, PRJ 642574 and building permit 2318052. This is a source-documented relationship; CO and occupancy are separate verification paths.
- **T-1012 3505 Fifth → 3990 Cleveland**: source-ledger administrative connection. 2026 CTCAC staff report CA-26-454 independently identifies **Promenade Apartments** at 3990 & 3972–3986 Cleveland Avenue as **95 total / 94 restricted / 1 manager**, with May 2026 construction estimate November 2026–November 2028. The CTCAC document **does not independently name 3505 Fifth as sender**; do not attribute sender-specific legal units to that report.

## Evidence and access limitations
The live site's rendered browser check cannot be certified from the current execution environment: external browser navigation returned `ERR_BLOCKED_BY_ADMINISTRATOR`. GitHub workflow `.github/workflows/current-dashboard-qa.yml` contains desktop/mobile Chromium tests, screenshots and interaction assertions, committed for GitHub CI. A passing run and human visual review **have not yet been observed**.

The research database and public-record inquiry remains active. Next specific searches include County Recorder original instruments/amendments, SDHC loan/regulatory agreements, OpenDSD final inspections and occupancy, 2026 address-APN pair confirmation, City CPRA supplement records, and payer-receipt-to-fund disbursement joins. Exhaustion of all available databases or all unknowns has **not** been claimed.

## Primary public sources
- [SDHC — The Bel grand opening, June 8 2026](https://sdhc.org/news-release/the-bel-grand-opening/)
- [City of San Diego — Resolution R-313815, Montezuma Road](https://docs.sandiego.gov/council_reso_ordinance/rao2021/r-313815.pdf)
- [CTCAC/CDLAC — Promenade Apartments CA-26-454 staff report](https://website-prod.treasurer.ca.gov/sites/default/files/ctcac/CA-26-454_SR.pdf)
- [SanGIS/SANDAG — Address Points feature service](https://geo.sandag.org/server/rest/services/Hosted/Address_Points/FeatureServer/0)
- [State Treasurer — 2026 TCAC/HCD adopted opportunity map](https://www.treasurer.ca.gov/ctcac/opportunity)
