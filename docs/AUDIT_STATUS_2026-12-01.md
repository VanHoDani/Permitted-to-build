# Permitted to Build — controlling audit and publication status (December 1, 2026)

## Non-regression and source hierarchy
The Bel sender accounting is **resolved**: **seven known sending developments, 71 incoming restricted units**, plus **eight of The Bel's own restricted units** = **79 restricted units** (and one unrestricted manager apartment); arithmetic residual **zero**. Sender allocations: Park Summit 24 (T-001); The Lindley 35 (T-008); Denizen 4 (T-007); 2426 Fourth 1 (T-1005); Mission Village 3241 3 (T-1006); Mission Village 3222 2 (T-1007); Mission Village 2696 2 (T-1008). Never demote a named sender to unidentified merely because an executed instrument image or an individual occupancy record is not attached. Different primary documents may independently corroborate subsets; do not mistake the scope of one document for the complete reconciled ledger.

## Controlling analysis datasets
- Current query: **55 rows** from `Query Base 2026-11-30` in the 74-sheet expanded master. **12** rows are flagged in that workbook as current primary transfer-query rows; this analytical flag is distinct from complete geographic pairs. One self-to-self Terrasini administrative row requires pathway classification review and is not silently treated as an offsite journey.
- The **December 1 working master** contains **83 worksheets**, preserving the 77-sheet prior audit copy and appending publication, all-seven-Bel-sender, external-research-queue, current-source-access, assertion-testing, and subsequent verified-source sheets. The release file is available in the user's Research Housing policy Library.
- Public CSV **`docs/downloads/relationship-ledger.csv`** now contains the **current 55 rows**, with location join status, current status, source trail, opportunity context and the original ID. The prior November 28 **57-row** snapshot is archived separately at `docs/downloads/relationship-ledger-2026-11-28-historical.csv`; it is NOT the live analytic query.
- Geographic integrity at primary-current grain: **5 / 12 both endpoints**, **3 / 12 receiving endpoint only**, **4 / 12 neither endpoint**. GIS data is never inferred from project name alone. Other known sender/receiver allocations must appear in the table and evidence panel even when point placement is not justified.
- Refuge/Amani: **41 inbound units once**; 21 Cleveland/Kanso directly documented administrative, 14 Flora + Fauna and 6 Apollo analytically reconciled at separately shown confidence. Rowyn is superseded, not an unidentified sender.
- Query release audits: 55 unique relationship IDs; seven Bel IDs sum 71; + 8 = 79; twelve current primary rows. All reconciliation checks passed on publication export.

## External primary-source findings checked December 1, 2026
- SDHC The Bel June 8, 2026 grand opening: 79 affordable units plus manager apartment. Its FY26 annual report quotes a resident living there, establishing *some site occupancy*, not a sender-by-sender occupied count:
  - https://sdhc.org/news-release/the-bel-grand-opening/
  - https://sdhc.org/about-us/media-center/multimedia-reports/fy26-annual-report/affordable-housing/
- SDHC ShoreLINE: 124 affordable apartments opened April 30, 2024; SDHC FY24 annual report includes occupant narrative. Separately, the ledger connects 10 units from Twain to ShoreLINE:
  - https://sdhc.org/news-release/shorline-grand-opening/
  - https://sdhc.org/about-us/media-center/multimedia-reports/fy24-annual-report/affordable-housing/
- City Council resolution R-313815: two off-site affordable units at 6204 and 6206 Hobart from 6253-6273 Montezuma, receiving PRJ 642574 / permit 2318052. Certificate-of-occupancy requirement is explicit, proof of actual completion not acquired:
  - https://docs.sandiego.gov/council_reso_ordinance/rao2021/R-313815.pdf
- CTCAC May 2026: Promenade Apartments / 3990 Cleveland, 95 total / 94 restricted plus manager, projected completion November 2028. Subsequent October financing binder records financing changes. 3505 Fifth sender link comes from separate City research, not from CTCAC award:
  - https://website-prod.treasurer.ca.gov/sites/default/files/ctcac/CA-26-454_SR.pdf
  - https://www.treasurer.ca.gov/sites/default/files/cdlac/CDLAC_October-6-2026_E-Binder.pdf
- CTCAC 4350 Georgia Street: May 12 2026 CA-26-505 project listing of 111 total units (not interchangeable with IBA 103 excess capacity).
- CTCAC 4th and Penn: CA-26-524, 75 total / 74 restricted plus manager; May 2026 report projected June 2028 completion. Its 68-unit reported excess capacity measures a different category:
  - https://www.treasurer.ca.gov/sites/default/files/ctcac/CA-26-524_SR.pdf
- Operator Urban Coast lists The Leo at 715 15th as a 31-unit building with 29 units for 50% AMI income-qualified renters through SDHC. This is operational corroboration, not proof that the sender from 1200 Front was credited:
  - https://www.urbancoastproperties.com/find-your-home

## Legal and GIS access barriers, explicitly *not exhausted*
- County Recorder removed online **APN** search December 9, 2024; in-person kiosk still supports it. Online party/document-number index returns metadata, not the executed instrument image; image viewing or copies require account/order or in-person research. The critical `2023-0134728` instrument and all amendment/sender schedule images have not been fetched:
  https://www.sdarcc.gov/content/arcc/home/divisions/recorder-clerk/recording.html
- OpenDSD public search: https://opendsd.sandiego.gov/OpenDSD/Web/Approvals/Search
- City DSD issued/closed daily open-data dataset updated November 30, 2026; the 2026 CSV exports are available but full download/permit-APN join not yet completed:
  https://data.sandiego.gov/datasets/development-permits/
- City Housing Element permit service: https://webmaps.sandiego.gov/arcgis/rest/services/Planning/PLN_Housing_ServiceLayers/MapServer/0
- SanGIS/SANDAG Address Points: https://geo.sandag.org/server/rest/services/Hosted/Address_Points/FeatureServer/0?f=pjson
- Unretrieved user-authenticated CPRA portal productions: City 26-9030 and 26-9032, SDHC 26-167. Reconcile any new records with existing files, don't ask user to restate resolved findings.

## QA
The source-level public export assertions passed. GitHub Actions runs the desktop/mobile Chromium smoke and screenshot workflow; **do not claim a browser pass until a run reaches success with screenshots reviewed**. The deployment build and the browser test are different checks.

**Current release is an inspected and synchronized research dataset, not a complete legal instrument acquisition, County Recorder kiosk search, or a certification of citywide permit-to-delivery coverage.**

## December 1 additional chronological cross-checks
- **2426 Fourth (T-1005):** City Planning Commission Report PC-20-023 (April 9, 2020, PRJ 588751) proposed four very-low-income affordable homes at the origin. The controlling later research identifies one off-site unit to The Bel. Those source stages must be compared across amended compliance/recording records; the 2020 application does not invalidate the later 1-unit sender identification. [City staff report](https://www.sandiego.gov/sites/default/files/dsd_pc-20-023_4th_avenue_apartments.pdf).
- **3222 and 2696 Mission Village (T-1007/T-1008):** The Serra Mesa community newsletter Jan–Feb 2025 independently describes two affordable units built off site at each development. It does not name The Bel; destination remains established by the City/DSD cumulative research. [Community Observer, page 17](https://www.serramesa.org/wp-content/uploads/2025/01/Observer-Jan-Feb-2025.pdf).
- **3241 Mission Village (T-1006):** The same newsletter identifies the project; subsequent August 2026 local account describes three affordable homes set aside but does not independently name an offsite receiver. Maintain the three-unit The Bel link from the controlling DSD reconciliation while seeking the successive regulatory agreement.
- These additional public checks have been appended to the 83-sheet master, 55-row CSV, and source-access queue. Full legal instrument imaging remains gated by County Recorder's official restrictions.
