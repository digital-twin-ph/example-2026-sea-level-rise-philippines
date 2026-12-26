# Sea-level rise at Manila's health facilities

Published sea-level projections for eight Philippine tide gauges, and the hospitals of the Department of Health's
National Health Facility Registry in a box over coastal Manila (75) and one over Surigao (4). Three questions: which
gauge's projection applies to each hospital, and how far is it; how much is sea level projected to rise there; and which
hospitals stand on ground below the sea level projected for 2100.

**This is not a flood model.** The third question compares three numbers: the ground's height, the local sea's, and
the projected rise, measured from one surface. No seawall, drain, pump or connection to the sea is in it. See
[What this does not say](#what-this-does-not-say).

## The files

| File | What it holds |
| --- | --- |
| `data/ar6-projections-philippine-gauges.csv` | 288 projections: 8 gauges × 3 scenarios × with and without vertical land motion × 2050 and 2100 × 3 quantiles, in millimetres |
| `data/ar6-projections-philippine-gauges-by-decade.csv` | 5,376 projections: 8 gauges × every decade 2020–2150 × with and without vertical land motion × 3 quantiles, five scenarios at medium confidence and three at low, in millimetres |
| `data/ar6-projection-sites.geojson` | The 8 tide gauges, with `site_id` and `name` |
| `data/psmsl-annual-philippine-gauges.zip` | The 8 gauges' annual mean sea level from PSMSL, the files as PSMSL publishes them (`145.rlrdata` to `1711.rlrdata`), retrieved 2026-12-10. Cite PSMSL as below |
| `data/manila-study-area.geojson` | The study area: a box over coastal Manila, 120.93° to 121.05° E, 14.52° to 14.68° N |
| `data/deltadtm-manila.tif` | DeltaDTM v1.1 around the study area: bare ground above EGM2008, 1 arcsecond, cut on the source's own cells. 30 is its ceiling, not a height |
| `data/dtu25mss-manila.tif` | DTU25MSS around the study area: the 1993–2012 mean sea surface above the WGS84 ellipsoid, 0.01°, values at grid nodes as published |
| `data/non-commercial/hospitals-doh-registry-manila.csv`, `…-surigao.csv` | The registry's hospitals in each study area, with their registry code and position. Kept apart: see [Sources](#sources) |
| `scripts/registry_hospitals.py` | Makes both from PhilFacilities' API |
| `scripts/make_grid_subsets.py` | Makes both from where they are published, reading only what is needed. Neither publisher lets a browser read its file in parts; both whole files can be downloaded instead and chosen in Fieldwork |
| `docs/vertical-datums.svg` | The heights a flood question would need, and how they relate. Not to scale |
| `docs/photos/palm-cove-tide-gauge.jpg` | A tide gauge on the jetty at Palm Cove, Queensland, 2018. Photo by Kerry Raymond, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Storm_tide_monitoring_equipment_on_the_jetty_at_Palm_Cove,_2018.jpg); not CC0, so kept apart in its own folder |

### The projections

Columns as the file spells them:

| Column | Holds |
| --- | --- |
| `site_id` | The AR6 site: a tide gauge. All eight match a PSMSL station by number, name and position ([145](https://psmsl.org/data/obtaining/stations/145.php) is Manila, South Harbor), checked 2026-11-09; AR6's own pages do not say so |
| `scenario` | `ssp126`, `ssp245` or `ssp585` |
| `basis` | `medium`: medium confidence. A confidence level, not a model |
| `family` | `with_vlm`: the sea's rise relative to the land, including the land's own rise or sinking. `without_vlm`: the sea's rise alone |
| `year` | `2050` or `2100` |
| `quantile` | `0.17`, `0.5` or `0.83`: the likely range and its middle |
| `value_mm` | The rise above the 1995–2014 average, in millimetres |

At Manila's gauge (145), by 2100 under SSP2-4.5, the middle projection is 1,124 mm with vertical land motion and
602 mm without it. The land sinking there roughly doubles the rise.

### The hospitals

Columns as the files spell them: `registry_id` (the registry's code), `name`, `official_name`, `facility_subtype`,
`ownership`, `municipality_name`, `province_name`, `latitude`, `longitude`, `location_method`, `gauge_city`, `site_id`
(the gauge of that city) and `philfacilities_id`. Read on 2026-12-12 from [PhilFacilities](https://philapi.tech/facilities/data),
which joins the registry (September 2026 snapshot) with the National Housing Authority's positions for it and with
OpenStreetMap: every hospital inside each box that it links to a registry record, 75 of the 199 it lists in Manila's
box and 4 of 9 in Surigao's. Hospitals it knows only from OpenStreetMap are left out. All 79 positions come from the
National Housing Authority. Rerun `python3 scripts/registry_hospitals.py` to read them again; a later reading may find
a different number.

## Workflows

The project file `fieldwork-project.json.gz` holds the workflows and a write-up of forty notes, eight diagrams and a photo among them, as it would be
submitted: the question and the datum diagram in the Introduction; sources and methods, with how to read the diagram
and the two parts of the offset; the findings, from the gauges to the sea level projected at Manila and Surigao; and in
the Discussion what the land's motion means, why a few centimetres are kept, why this is not a flood map, and the
checks made. Eight notes, each opening "In plain words", say what each height and source is for a reader new to them (drafted 2026-12-12, for review). Fourteen works are cited.
`manual.json` builds all of it from an empty canvas.

A **story map** (Notes, *Draft as* Story map) is written whole, as the West Africa Ebola genomics example's is: a
subtitle and an introduction that breaks the question into nine; seven chapters (Manila and its gauges; how much the sea
will rise; which hospitals the rise reaches; where Manila's ground is below the 2100 level; how fast the sea is rising;
how the rise grows to 2150; what the satellite sees near the hospitals); nine Explore stops, each
a note with a diagram or photo from `docs/` (one question in nine workflows, what a tide gauge is, heights on a low coast, one ruler at Manila's gauge, the hospitals near the
line, how the 2100 level is built, what Sentinel-2 sees, how the satellite files are found and read, what this does not
say); a conclusion; about the data and methods; and the sources.
`scripts/make_story_diagrams.py` draws the diagrams 400 px wide with no text under 16 px, the hospitals near the line
from this repository's own files, and stops if it does not give the workflows' counts (6 of 75 below the level, 17
within 0.45 m of it). The nine Explore notes are in the write-up too. Everything in it was drafted on 2026-12-14 for
review. *Heights on a low coast* (added 2026-12-15) is the write-up's vertical-datum diagram, `docs/vertical-datums.svg`,
drawn again at the story's width with the Introduction note's words; at 1200 px its labels would read at 5 to 6 px there.
*What a tide gauge is* (added 2026-12-15) shows Kerry Raymond's photo of the gauge on the jetty at Palm Cove,
Queensland: rotated upright, resized to 800 px wide and its EXIF, with a GPS position, removed. *What Sentinel-2 sees* and
*How the satellite files are found and read* (added 2026-12-25) say what the satellite and its files are and how the
ninth workflow finds and reads them; the first draws the median band 11 reflectance of water and of land from the window
kept under `~/Downloads/Fieldwork/sentinel2-manila-b11`, and falls back to the recorded medians where it is not kept.

**How the story map is assembled.** The manual builds it as it builds the workflows: each chapter is marked on its step,
in that step's Inspector under **In the story map**, as soon as the step has run. Then come the Explore notes, then the
parts.

| Order | What you do | Where in the manual |
| --- | --- | --- |
| 1 | Chapter 1, *Manila and its tide gauges*: mark the Map *Hospitals and gauges* | workflow 1, after its inset |
| 2 | Chapter 2, *How much the sea will rise*: mark its Table, *Each hospital and the rise at its gauge* | workflow 2, at its end |
| 3 | Chapter 3, *Which hospitals the rise reaches*: mark the Map *Where the 2100 rise reaches the ground* | workflow 3, at its end |
| 4 | Chapter 4, *Where Manila's ground is below the 2100 level*: mark the Map *Manila: ground below the 2100 level* | workflow 5, at its end |
| 5 | Chapter 5, *How fast the sea is rising*: mark its Table, *Manila against Surigao, by the gauges and by AR6*, with the dates 1988 to 2014 | workflow 7 |
| 6 | Chapter 6, *How the rise grows to 2150*: mark the Chart *Manila's projected rise, every decade, each scenario*, with the dates 2020 to 2150 | workflow 8 |
| 7 | Chapter 7, *What the satellite sees near the hospitals*: mark the Map *Open water within 500 m of each hospital, 6 January 2025*, with the date 2025-01-06 | workflow 9 |
| 8 | Add the nine Explore notes in Notes, each with its diagram or photo from `docs/` | workflow 9, after its four notes |
| 9 | Open **Draft: Story map** and write the subtitle, introduction, conclusion, about the data and methods, and the sources | workflow 9 |
| 10 | Add the nine notes to Explore, in order | workflow 9, last |

Workflows 4 and 6 are not chapters: the baseline check and Surigao are in the write-up, not the story.

1. **Which tide gauge's projection applies to each facility, and how far is it?** **Measure distance** finds each
   Manila hospital's nearest gauge; all eight have projections. All 75 are nearest Manila's, at 1.3 to 12.0 km.
   The map spans the eight gauges, so Manila is enlarged in a focus inset beside them.
2. **How much is sea level projected to rise at each facility's gauge by 2100?** The projections are narrowed to one
   scenario, one family, one year and the middle quantile, and **Relate** brings the rise beside each facility,
   matching its nearest gauge (`nearest_site_id`) to the projections' `site_id`.
3. **Which facilities stand on ground below the sea level projected for 2100?** Raster input keeps three grids around
   the study area: EGM2008 read where PROJ publishes it, and the two subsets here. Sample a raster reads the ground at
   each facility and the sea surface and geoid at each gauge. Rules written on the canvas put the ground above the AR6
   baseline, and the published ruleset *Compare a projected rise with an elevation* sets the rise against it:
   **6 of 75**. A check in Python on the source files gives the same. Total within groups counts the hospitals by
   what the ruleset concluded, drawn as bars (Reaches 6, StaysBelow 69), and a map shows each hospital coloured by it.
4. **What does each tide gauge's record say about the AR6 baseline?** The eight gauges' annual means from PSMSL,
   fetched from this repository's copy and read by Tabular data. The shift from the 1993–2012 mean to the
   1995–2014 mean is the gauge's 2013 and 2014 less its 1993 and 1994, over 20: **29.35 mm at Manila, 8.05 mm at
   Surigao**. The other six lack at least one of those years, so their shift is not established.
5. **Where is the ground below the 2100 sea level at Manila?** The level at Manila's gauge, above EGM2008: the sea
   surface above the geoid, plus the shift from the fourth workflow (29.35 mm, entered as a number), plus the rise:
   **2.08 m**. Two ways to draw where the ground is below it: **Contour lines** gives the area as polygons, **Clip
   raster** keeps only the ground's cells below it. The registry's 75 hospitals are on the map, over the ground's
   contours every 5 m (thicker every 10 m), and a second map shows the ground's heights in colour with hillshade under
   them. Each hospital is then judged as in the third workflow, by the same ruleset, and counted beside the map: the
   same 6 and 69.
6. **Where is the ground below the 2100 sea level at Surigao?** The same for Surigao's gauge, with its shift of
   8.05 mm: **1.74 m**. Its 4 hospitals stand 6.4 to 9.7 m above EGM2008. Manila and Surigao were one workflow of
   42 steps until 2026-12-12; split, each has 22 (the practitioner: *"Too many widgets can be cognitive overload."*).
7. **How much faster does the sea rise at Manila than at Surigao, and does AR6 agree?** Two **Query tables
   with SQL** steps over the same annual means. The first joins the records with themselves, Manila's and Surigao's
   years side by side, each gauge taken from its own mean over the 15 years both recorded (PSMSL measures each gauge
   from its own zero, so only changes compare). The second reads two tables, the records and the projections: from
   the records, the straight-line rate of Manila less Surigao, **10.86 mm a year over 1988–2014**; from the
   projections, AR6's land motion at each gauge (the 2100 rise with it less without it, SSP2-4.5, the median, over the
   95 years from 2005), Manila less Surigao, **5.79 mm a year**. A check in Python on the source files gives the
   same. The gauges show Manila's land sinking against Surigao's about twice as fast as AR6 assumes over those years.
8. **How does Manila's projected rise grow, decade by decade, in each scenario?** The projections every
   decade to 2150, narrowed to Manila's gauge, medium confidence and the rise with the land's own motion, drawn by
   **Chart** as a **Middle line and its range**: each of the five scenarios' median as a line, shaded from the 17th to
   the 83rd percentile, as Kopp and others drew tide-gauge projections. At 2100 the SSP2-4.5 line passes 1,124 mm, the
   second workflow's number.
   Not established: why, how well a straight line fits 15 scattered years, or that the rate holds after 2014, where
   Surigao's shared years end.
9. **How much open water does the satellite see within 500 m of each hospital?** Sentinel-2B's band 11, shortwave
   infrared at 1.61 µm, on 6 January 2025 (scene `S2B_51PTS_20250106_0_L2A`, tile 51PTS, 4.0% of the tile under cloud
   as the catalog states it), found with **Find satellite products** (the topic *Flooding and surface water*) and
   **Search a satellite catalog** on Earth Search, and read by **Raster input** in its own grid, UTM zone 51N, at its
   20 m cells: only the window over the study area, about 5.6 MB of the 54.9 MB file. **Clip raster** keeps the cells
   below −0.05 as open water: the window's values have two peaks, water near −0.09 and land near 0.08, and −0.05 is
   the valley between them (Otsu's split, 0.009, falls on the land's side). **Geometry buffer** draws 500 m around each
   hospital on the ellipsoid, **Sample a raster** counts the cells whose centre is in each circle, and **Apply ruleset**
   gives the share that is water and its area. Water is within 500 m of **44 of the 75 hospitals**, and more than a
   tenth of the circle at 3: Tondo Medical Center (29.9%), Ospital ng Maynila Medical Center (14.6%) and Justice Jose
   Abad Santos General Hospital (14.0%). A count in Python on the window read again with rasterio (128-sided circles
   from pyproj, the study area clipped and the cells counted with shapely) agrees for every hospital, cell for cell.
   Not established: anything about floods. It is one dry-season morning; the level is read from this scene; about 30%
   of the cells read below zero, because the file's offset of −0.1 is larger than dark water's stored value, and are
   kept as read; deep shadow beside tall buildings can count as water. Sample a raster totals values over an area, and
   no widget counts the cells of one kind, so the counts are read from the cells column it writes beside the total.

## What this does not say

- **Which places would flood.** The third workflow compares numbers: no seawall, drain, pump or connection to the sea
  is in it, so it is an upper estimate of exposure. DeltaDTM's mean absolute error, 0.45 m, is a third of the rise, so
  hospitals near the line could fall either side: 17 of the 75 stand within 0.45 m of it. [What a flood question would need](#what-a-flood-question-would-need)
  says how the heights were put in one frame.
- **Anywhere but at Manila's gauge.** The sea's height is the gauge's, applied to hospitals up to 12 km away; the
  gauge is read at the sites file's position, 14.58° N 120.97° E, rounded from PSMSL's.
- **That a facility's rise is its gauge's.** A projection is for a gauge. The distance to it is part of the result.
- **Anything about health.** No outcome is here.
- **Every hospital.** The registry's hospitals with a position; a clinic, a health centre, or a hospital the registry
  does not list is not among them.

## What a flood question would need

From Fieldwork's research note on terrain models and vertical datums, 2026-11-07 to 2026-11-09.

**How the third workflow does it, with no national datum.** A mean sea surface is a height above the ellipsoid; a geoid
is too. At the gauge, DTU25MSS less EGM2008 is the 1993–2012 mean sea level above EGM2008, the surface DeltaDTM measures
from: 0.93 m at PSMSL's position for the gauge. The gauge's own record (PSMSL 145) puts 1995–2014, the AR6 baseline, 0.029 m
higher (the fourth workflow). So ground DeltaDTM gives as H stands about H − 0.96 m above the baseline there. NAMRIA's geoid fitted to mean
sea level agrees within 10 cm, its stated error, but it does not say which years its mean sea level stands for, which
by the gauge's record matters by up to 0.76 m.

The tables below are what was compared to get there.

![A cross-section of a low coast, not to scale. From the bottom: the WGS84 ellipsoid; the geoid (EGM2008, EGM96); local mean sea level over 1995–2014, the AR6 baseline, above the geoid by an offset; and a projected sea level, the baseline plus the AR6 rise. On land, bare ground and the surface with roofs and trees. At one place, h = H + N, and its height above local sea is H minus the offset.](docs/vertical-datums.svg)

A projected sea level is a height above the **1995–2014 local mean sea level**. An open terrain model gives a height
above a **geoid**. Comparing the two needs the offset between that geoid and local mean sea level at Manila, which can
be tens of centimetres to more than a metre.

**Open terrain models:**

| Model | Heights measured from | Licence | The surface |
| --- | --- | --- | --- |
| DeltaDTM v1.1 ([data record](https://data.4tu.nl/datasets/1da2e70f-6c4d-4b03-86bd-b53e789cc629), doi:10.4121/21997565) | **EGM2008**, as its paper states ([`docs/41597_2024_Article_3091.pdf`](docs/41597_2024_Article_3091.pdf), CC BY 4.0) | CC BY 4.0 | Bare ground, made for low coasts; stated error about 0.43 m |
| Copernicus DEM GLO-30 | EGM2008 geoid | Free, credited "© DLR e.V." | Roofs and trees included |
| NASADEM | EGM96 geoid | NASA data, any use; its archive asks for a login | Roofs and trees included, from 2000 radar |
| FABDEM | EGM2008, by one secondary source | CC BY-NC-SA 4.0: non-commercial | Bare ground |

**The geoid-to-sea-level offset:**

| Source | What it gives | Open? |
| --- | --- | --- |
| PGM2018, NAMRIA's Philippine geoid ([NAMRIA](https://www.namria.gov.ph/projects.aspx); method: Gatchalian, Forsberg and Olesen 2021, [doi:10.3319/TAO.2021.11.15.01](https://doi.org/10.3319/TAO.2021.11.15.01)) | A geoid fitted to each island's mean sea level, and a gravimetric one | Downloadable without sign-in; NAMRIA says the files are for public use |
| DTU22MDT, DTU Space (doi:10.11583/DTU.26947894) | The mean sea surface above a geoid, 1993–2012 | Licence not confirmed |
| CNES-CLS22, AVISO+ | The same, 1993–2012 | Needs an account and a licence agreement: not open |

**At the Manila gauge, 2026-11-09:**

| Surface | Height above the ellipsoid |
| --- | --- |
| EGM2008, which DeltaDTM and Copernicus DEM measure from | 43.009 m |
| PGM2018, gravimetric | 43.011 m |
| PGM2018, fitted to mean sea level (ITRF) | 43.862 m |

So a DeltaDTM height at Manila is about 0.85 m more than the same ground's height above NAMRIA's mean sea level, within
about 10 cm, the fitted model's stated error. This holds on Luzon only: each island has its own mean sea level.

**Not established: which years NAMRIA's mean sea level stands for.** NAMRIA's documents say the network was levelled from
the Manila harbour tide-gauge benchmark, BM-66, from the early 1900s, and that mean sea level is taken over about 19
years; none gives the years. It matters: by PSMSL's record at the gauge, the 1995–2014 mean, AR6's baseline, stands
757 mm above the 1902–1920 mean, 686 mm above 1947–1965 and 104 mm above 1990–2008. Until NAMRIA says which, nothing
here can say that a place lies below a projected sea level.

## Source, terms and credit

**Sea-level projections and sites:** IPCC AR6 Sea Level Projections, version 20210809,
[doi:10.5281/zenodo.5914709](https://doi.org/10.5281/zenodo.5914709). CC BY 4.0. Extracted for eight Philippine
gauges by `validation-lab/scripts/extract_ar6_philippines.py`, for 2050 and 2100 and, in the file by decade, every
decade from 2020 to 2150 (validation-lab pull request 6); values unchanged. Its terms ask for three citations:

- Fox-Kemper, B., et al. 2021: Ocean, Cryosphere and Sea Level Change. In *Climate Change 2021: The Physical Science
  Basis*. IPCC AR6 WG1, Chapter 9. [doi:10.1017/9781009157896.011](https://doi.org/10.1017/9781009157896.011)
- Kopp, R. E., Garner, G. G., et al. 2023. The Framework for Assessing Changes To Sea-Level (FACTS) v1.0.
  *Geoscientific Model Development* 16, 7461–7489. [doi:10.5194/gmd-16-7461-2023](https://doi.org/10.5194/gmd-16-7461-2023)
- Garner, G. G., et al. 2021. IPCC AR6 Sea Level Projections. Version 20210809.
  [doi:10.5281/zenodo.5914709](https://doi.org/10.5281/zenodo.5914709)

**Ground:** DeltaDTM v1.1, Pronk, M., et al. 2024. DeltaDTM: A global coastal digital terrain model. *Scientific Data*
11, 273. [doi:10.1038/s41597-024-03091-9](https://doi.org/10.1038/s41597-024-03091-9); data
[doi:10.4121/21997565](https://doi.org/10.4121/21997565). CC BY 4.0. `data/deltadtm-manila.tif` is cut from its two
tiles N14E120 and N14E121, values unchanged; `data/deltadtm-surigao.tif` from N09E125, the same way, by
`scripts/make_grid_subsets.py`, which reproduces the Manila files byte for byte. The paper is in `docs/`, under the same licence.

**Mean sea surface:** DTU25MSS, Andersen, O. B., and Nilsson, B. 2025, DTU Space,
[doi:10.11583/DTU.29412275](https://doi.org/10.11583/DTU.29412275). CC BY 4.0. `data/dtu25mss-manila.tif` is cut from
`DTU25MSS_WGS84.nc`, values unchanged. `data/dtu25mss-surigao.tif` likewise, by the same script.

**Geoid:** EGM2008, US National Geospatial-Intelligence Agency, public domain, read by Fieldwork from PROJ's
`us_nga_egm08_25.tif` on cdn.proj.org. Its paper: Pavlis, N. K., Holmes, S. A., Kenyon, S. C., and Factor, J. K. 2012,
Journal of Geophysical Research: Solid Earth 117, B04406, [doi:10.1029/2011JB008916](https://doi.org/10.1029/2011JB008916).
Free to read at the journal.

**Hospitals of the Department of Health registry:** `data/non-commercial/hospitals-doh-registry-manila.csv` and
`hospitals-doh-registry-surigao.csv`, from the [PhilFacilities API](https://philapi.tech/facilities/api), read
2026-12-12. Each hospital is linked to its record in the Department of Health's National Health Facility Registry
(September 2026 snapshot, which PhilFacilities marks as approved with attribution: "Department of Health — National
Health Facility Registry, September 2026 snapshot"); each position comes from the National Housing Authority's
GeoServer layer of the registry. The licence of the positions is not established, so the files are kept apart from the
openly licensed files here. PhilFacilities states that its data rights vary by source.

**Tide gauge records:** PSMSL, [psmsl.org](https://psmsl.org/data/obtaining/). The records of all eight gauges were
supplied to PSMSL by the National Mapping and Resource Information Authority (NAMRIA), Hydrography Department, the data
authority on each station's PSMSL page (checked 2026-12-11). PSMSL states no licence; it asks that
the data set and its last paper be cited (Permanent Service for Mean Sea Level (PSMSL), 2026, "Tide Gauge Data",
retrieved from psmsl.org/data/obtaining/, with the date the files were extracted; Holgate et al. 2013, *Journal of
Coastal Research* 29(3): 493–504, doi:10.2112/JCOASTRES-D-12-00175.1). A copy of the eight annual files
(`145.rlrdata`, `260.rlrdata`, `394.rlrdata`, `522.rlrdata`, `537.rlrdata`, `664.rlrdata`, `1708.rlrdata`,
`1711.rlrdata`), as published at [PSMSL's annual data](https://psmsl.org/data/obtaining/rlr.annual.data/) and
retrieved 2026-12-10, is kept in `data/psmsl-annual-philippine-gauges.zip`, cited as PSMSL asks, so the fourth and seventh
workflows fetch it and run (the practitioner, 2026-12-12). The project file keeps none of its rows.

**Surigao's study area:** a box inside Surigao City's bounds in geoBoundaries' PHL ADM3 (gbOpen, 2020, CC BY 3.0
IGO).

**Satellite:** contains modified Copernicus Sentinel data 2025, processed by ESA. Sentinel-2B Level-2A, scene
`S2B_51PTS_20250106_0_L2A`, band 11, read by Fieldwork from
[Earth Search](https://earth-search.aws.element84.com/v1) by Element 84, on Amazon Web Services' open data, under the
[Sentinel data legal notice](https://sentinel.esa.int/documents/247904/690755/Sentinel_Data_Legal_Notice) that the
scene's catalog record names as its licence: free, full and open. Nothing of it is kept in this repository; Fieldwork's tests read a cut of the window, kept in Fieldwork.

**Photo of a tide gauge:** Kerry Raymond, *Storm tide monitoring equipment on the jetty at Palm Cove, 2018*,
[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Storm_tide_monitoring_equipment_on_the_jetty_at_Palm_Cove,_2018.jpg),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rotated upright, resized and its metadata removed.

**Study area, diagram, manual and scripts:** the Fieldwork project, [digital-twin-ph](https://github.com/digital-twin-ph).
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), no rights reserved, as in the rulesets example.
