# Master World Register — foundation (Dec 26, 2026)

Merlin's order: find every country, state/province/region, municipal/
town/city/village etc. for every country in the world, thorough,
reference documents/spreadsheets first (Canada R.E.M. is the model),
then layer the rest of the world layer by layer.

## What is here (real counts, no faked completeness)
- `register/countries.csv` — 252 countries/territories (ISO codes, capital, continent/region, label point, bounds, flag file/status, build status)
- `register/admin1.csv` — 5,245 first-order divisions (states/provinces/regions/departments…), GeoNames names joined to Natural Earth geometry where matched; 1,442 Natural-Earth-only rows kept and labelled
- `register/admin2.csv` — 47,804 second-order divisions (counties/districts/municipalities…)
- `register/populated_places.csv.gz` — 5,235,463 populated places (cities/towns/villages/hamlets/localities/sections…) with hierarchy codes, lat/lon, population, timezone
- `register/admin_features.csv.gz` — 462,145 admin feature rows ADM1–ADM5 + country/territory features (municipal-level names where the gazetteer carries them)
- `register/coverage_by_country.csv` — per-country admin1/admin2/populated counts + build status
- `register/coverage.json` — machine-readable counts + honest gaps
- `scripts/build_register.py` — reproducible build from `raw/` extracts

## Coverage
- Countries with Natural Earth geometry: 239/252
- Countries with populated places: 248/252
- Feature mix: A.ADM1 3,803, A.ADM2 47,804, A.ADM3 170,271, A.ADM4 224,774, A.ADM5 15,222, A.PCL 3, A.PCLD 35, A.PCLF 3, A.PCLH 18, A.PCLI 193, A.PCLIX 7, A.PCLS 5, A.TERR 7, P. 1, P.PPL 4,717,907, P.PPLA 3,476, P.PPLA2 23,383, P.PPLA3 30,532, P.PPLA4 27,381, P.PPLA5 41, P.PPLC 241, P.PPLCH 262, P.PPLF 20,560, P.PPLG 9, P.PPLH 1,680, P.PPLL 177,647, P.PPLQ 56,878, P.PPLR 164, P.PPLS 357, P.PPLW 3,130, P.PPLX 171,589, P.STLMT 225

## Honest gaps (named, not hidden)
- GeoNames populated places are gazetteer coverage, not a legal census of every village/hamlet; completeness varies by country
- Admin3/4/5 names only where GeoNames feature rows exist (admin_features.csv); no global municipal boundary polygons in this foundation
- Country/admin1 flags: every continent built (Canada+USA+Americas+Europe+Africa+Asia+Oceania+Antarctica, licence-verified per file); honest tint+label gaps named in public/flags/README.md
- Disputed/de facto boundaries follow Natural Earth de facto default; names follow GeoNames/NE, not a political ruling

## Layer order
Canada mastered (13 province/territory worlds, actual flags).
Layer 1: United States (50 states + DC, actual flags, register counts).
Americas batch 1 (Dec 26 2026, data-driven engine lib/master-world/engine.js
+ public/master-world/americas.json): 49 further North/South American
countries/territories, one verified actual flag each; 608 admin1 regions,
352 wearing verified actual flags, 256 honest country-tint + label gaps
(named in public/flags/README.md). French Guiana/Guadeloupe/Martinique/
Bonaire absent from NE admin-0 extract — named gap.
Europe batch 2 (Dec 26 2026, same engine + public/master-world/europe.json):
all 51 Natural Earth Europe admin-0 countries/territories (France/Norway/
Kosovo via ISO EH codes), one verified actual flag each; 1,686 admin1
regions, 1,127 wearing verified actual flags, 559 honest country-tint +
label gaps named in public/flags/README.md. Russia included whole
(transcontinental, NE Europe; not duplicated in Asia). Turkey, Cyprus,
Georgia, Armenia, Azerbaijan, Kazakhstan are NE Asia, built whole in
the Asia batch. France overseas departments + Netherlands Caribbean
municipalities at true places.
Africa batch 3 (Dec 26 2026, same engine + public/master-world/africa.json):
all 55 Natural Earth Africa admin-0 features plus Mauritius, Seychelles
and Saint Helena (NE Seven seas, UN region Africa) = 58 countries/
territories incl. Cameroon (10 provinces/regions register-verified, no
verified region flags — tint + label); 57 wearing one verified actual
flag (Bir Tawil unclaimed, no flag, honest gap), 921 admin1 regions,
155 wearing verified actual flags, 766 honest country-tint + label gaps
named in public/flags/README.md. Somaliland/Western Sahara disputed NE
de facto; Mayotte/Réunion stay inside France, not duplicated; British
Indian Ocean Territory named seven-seas exclusion (resolved in Asia).
Asia batch 4 (Dec 26 2026, same engine + public/master-world/asia.json):
all 59 Natural Earth Asia admin-0 features plus Maldives and British
Indian Ocean Territory (NE Seven seas, geographic Asia) = 61 countries/
territories; Turkey/Cyprus/Georgia/Armenia/Azerbaijan/Kazakhstan whole
here, Russia whole in Europe not duplicated; 54 wearing one verified
actual flag (UN Buffer Zone/Scarborough/Siachen/Spratly/Sovereign Base
Areas/Australian Indian Ocean Territories no own/unified flag — tint +
label, named), 1,120 admin1 regions, 375 wearing verified actual flags,
745 honest country-tint + label gaps named in public/flags/README.md.
Disputed outlines NE de facto/indeterminate; NE names its Spratly
feature Wake Island (display corrected, noted). Indian state emblem
banners, historical/movement/city-for-region flags dropped in audit.
Oceania + Antarctica final batch 5 (Dec 26 2026, same engine +
public/master-world/oceania.json + antarctica.json): all 26 Natural Earth
Oceania admin-0 features plus United States Minor Outlying Islands (Pacific,
prior named UM exclusion resolved) and Clipperton Island = 28; Antarctica
plus French Southern and Antarctic Lands, Heard Island and McDonald Islands
and South Georgia and the South Sandwich Islands (sub-Antarctic) = 4.
Oceania 24/28 wearing one verified actual flag (Coral Sea Islands, Ashmore
and Cartier Islands, Clipperton, US Minor Outlying Islands no own/unified
flag — tint + label), 176 admin1 regions, 83 verified flags, 93 gaps named.
Antarctica is NOT a country: no capital, no admin-1 (none faked), no
official flag — True South proposed flag (CC0) labelled proposed/unofficial,
30 GeoNames-register research stations at true places, seven territorial
claims frozen under the Antarctic Treaty named not drawn; sub-Antarctic
territories 3/4 flagged (Heard no own flag), 6 admin1, 1 verified flag.
COMPLETENESS AUDIT: Natural Earth admin-0 = 258 features = 251 layered JSON
(Americas 49 + Europe 51 + Africa 58 + Asia 61 + Oceania 28 + Antarctica 4)
+ Canada + USA built separately + 5 named indeterminate/lease exclusions
(Guantanamo Bay Naval Base, Brazilian Island, Southern Patagonian Ice
Field, Bajo Nuevo Bank, Serranilla Bank). Totals: 253 countries/territories,
240 verified country flags, 13 no-flag features named; 4,581 admin1 regions
(incl. 13 Canada + 51 USA), 2,157 verified admin1 flags, 2,424 honest gaps
named. Every continent built; next depth is admin2/municipal register ->
places, using this register as the spine.

# Sources & licences
- GeoNames gazetteer extracts (countryInfo, admin1CodesASCII, admin2Codes,
  featureCodes_en, allCountries, cities500) — Creative Commons Attribution
  4.0 (CC BY 4.0), https://www.geonames.org/ — attribution: data © GeoNames.
  Downloaded 2026-12-26 from download.geonames.org/export/dump/.
- Natural Earth 1:10m cultural vectors (admin-0 countries, admin-1 states/
  provinces, populated places) — public domain, https://www.naturalearthdata.com/
  via github.com/nvkelso/natural-earth-vector. De facto boundaries default.
- Canada + province/territory flags — Wikimedia Commons, public domain
  (public/flags/README.md in repo).
- United States + state/DC flags — Wikimedia Commons PNG renders, licence
  checked per file via Commons API 2026-12-26: 50 public domain,
  Maine CC BY-SA 4.0 (credit in repo public/flags/README.md; share-alike
  applies to that image), Mississippi copyrighted free use (unrestricted
  use with designer credit). Flag designs unaltered, resized 480px.
- Americas flags — Wikimedia Commons, licence checked per file via
  Commons API extmetadata 2026-12-26 (PD/CC0/CC BY/CC BY-SA), credited
  in repo public/flags/README.md; 320px PNG renders, designs unaltered.
- Europe flags — same licence check 2026-12-26 (PD/CC0/CC BY/CC BY-SA/
  free use), credited in repo public/flags/README.md; 320px country /
  256px region PNG renders, designs unaltered. Coats of arms, seals,
  historical/proposed designs rejected as not flags.
- Africa flags — same licence check 2026-12-26 (PD/CC0/CC BY/CC BY-SA),
  credited in repo public/flags/README.md; 320px country / 256px region
  PNG renders, designs unaltered. Shared-Wikidata-id regions never
  dressed in one place's flag; historical/movement/former flags
  dropped to honest gaps in audit.
- Asia flags — same licence check 2026-12-26 (PD/CC0/CC BY/CC BY-SA/
  OGL-om for Oman), credited in repo public/flags/README.md; 320px
  country / 256px region PNG renders, designs unaltered. Current Syria
  (2025-) and Afghanistan de facto flags; French-mandate Syria, Hatay
  1938-39, separatist/city-for-region/emblem banners dropped in audit.
- Oceania + Antarctica flags — same licence check 2026-12-26 (PD/CC0/
  CC BY-SA), credited in repo public/flags/README.md; 320px country / 256px
  region PNG renders, designs unaltered. Antarctica True South proposed flag
  CC0, labelled proposed/unofficial (not a country, no official flag);
  Wallis and Futuna de facto flag unofficial, named; New Caledonia Kanaky
  flag co-official with French tricolour. Sovereign/historical/unofficial
  wrong-place flags (49-star US, NZ-for-Cook-Islands, UK-for-Pitcairn,
  France-for-Clipperton, US-for-Johnston, Australia-for-Heard) dropped/fixed
  in audit. Research stations GeoNames register (CC BY 4.0), subset named.
- Names/boundaries are source data, not a political ruling by Olympus.
