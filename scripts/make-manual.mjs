// Writes manual.json: the steps that build this example's workflows in Fieldwork from an empty canvas.
// Nothing is random; running it again gives the same file. Usage: node scripts/make-manual.mjs <data commit>
import {writeFileSync} from 'node:fs';

const COMMIT=process.argv[2];
if(!/^[0-9a-f]{40}$/.test(COMMIT??''))throw new Error('Give the full commit the data files are read from.');
const RAW=`https://raw.githubusercontent.com/digital-twin-ph/example-2026-sea-level-rise-philippines/${COMMIT}/data/`;
const KEYS=['site_id','scenario','basis','family','year','quantile'];
const SELECT='Select rows by value',RELATE='Relate a column from another table';

// EACH STEP NAMED FOR WHAT IT HOLDS OR DOES (the practitioner, 2026-12-12): a default label, three Raster inputs each called
// Raster input, does not say which is the geoid, the sea surface or the ground, so whoever changes an input cannot tell
// which one feeds what. `id` is the step's label field in the Inspector; the step must be the one selected.
const labelled=(id,value)=>[{fill:id,label:'Label',value},{click:`[data-label-form="${id}"] button`,label:'Apply label'}];
const steps={
  newProject:()=>[
    {click:'#new-project',label:'New project',opens:'New project'},
    {fill:'project-name-input',label:'Name',value:'Sea-level rise at Manila’s health facilities',dialog:'New project'},
    {fill:'project-subject-input',label:'Subject',value:'Published sea-level projections, and which applies to each facility',dialog:'New project'},
    {tick:'project-targets-new',label:'Writing towards',values:['publication','story-map'],dialog:'New project'},
    {click:'#project-create',label:'Create project',dialog:'New project'}],
  newWorkflow:()=>[{click:'#add-workflow',label:'Add workflow',view:'workflow'}],
  name:question=>[{fill:'workflow-name-edit',view:'project',label:'This workflow’s name — the question it answers',value:question}],
  // A POINT LAYER FROM A FILE OF THIS REPOSITORY.
  points:(as,path,label)=>[
    {add:'point_input',as},{select:as},
    {click:'#configure-step',label:'Configure…',opens:'Input data'},
    {choose:'input-mode',label:'Input method',value:'geojson',shown:'Import GeoJSON'},
    {file:'input-file',label:'Local file · 40 MB maximum',path},
    // #config-apply, NOT #input-apply (2026-11-24). Fieldwork has no control by that id and no button reading
    // "Save Edits"; every Configure… dialog applies with #config-apply. The committed manual.json already said so,
    // which is the only reason the test passed: this generator had drifted from its own output, so regenerating it
    // would have replaced two working steps with ones that click nothing.
    {click:'#config-apply',label:'Apply'},
    {fill:'source-label',label:'Label',value:label},
    {click:'[data-label-form="source-label"] button',label:'Apply label'}],
  // THE HOSPITALS OF THE NATIONAL REGISTRY (the practitioner, 2026-12-12: "The health facilities for Manila and Surigao
  // should be from the national facility registry ... focusing on hospitals only"). One file per study area, made by
  // scripts/registry_hospitals.py from PhilFacilities' API; kept apart because the positions' licence is not established.
  hospitals:(as,city,label)=>[
    {add:'point_input',as},{select:as},
    {click:'#configure-step',label:'Configure…',opens:'Input data'},
    {source:GET_IT.hospitals(city)},
    {choose:'input-mode',label:'Input method',value:'csv',shown:'Import CSV'},
    {file:'input-file',label:'Local file · 40 MB maximum',path:`data/non-commercial/hospitals-doh-registry-${city}.csv`},
    {choose:'csv-longitude',label:'Longitude',value:'longitude'},
    {choose:'csv-latitude',label:'Latitude',value:'latitude'},
    {choose:'csv-id',label:'Record ID',value:'registry_id'},
    {choose:'csv-name',label:'Label',value:'name'},
    {click:'#csv-preview',label:'Preview mapped records'},
    {click:'#config-apply',label:'Apply'},
    {fill:'source-label',label:'Label',value:label},
    {click:'[data-label-form="source-label"] button',label:'Apply label'}],
  // THE STUDY AREA, a box over coastal Manila, from its file.
  area:(as,path='data/manila-study-area.geojson',unit='Manila coastal study area')=>[
    {add:'study_area',as},{select:as},
    {click:'#configure-step',label:'Configure…',opens:'Study area'},
    {click:'#area-file-source summary',label:'Use a boundary file you already have',dialog:'Study area'},
    {fill:'area-file-name-key',label:'Property holding each boundary’s name',value:'name',dialog:'Study area'},
    {file:'area-file-input',label:'Choose a boundary file…',path,dialog:'Study area'},
    {pick:'area-boundary-pick',label:'Units',values:[unit],dialog:'Study area'},
    {click:'#area-boundary-use',label:'Use the selected units',dialog:'Study area'},
    {click:'#area-dialog #config-apply',label:'Apply',dialog:'Study area'}],
  // THE PROJECTIONS, one row per gauge, scenario, family, year and quantile, fetched at a fixed commit.
  projections:(as,{file='ar6-projections-philippine-gauges.csv',label='AR6 projections at the gauges',source=GET_IT.projections}={})=>[
    {add:'table_input',as},{select:as},
    {click:'#configure-step',label:'Configure…',opens:'Tabular data'},
    {click:'#table-tab-remote',label:'From an address',dialog:'Tabular data'},
    {fill:'table-url',label:'URL of a CSV, Stata file or zip',value:RAW+file,dialog:'Tabular data'},
    {click:'#table-fetch',label:'Fetch',dialog:'Tabular data'},
    {source},
    {choose:'table-shape',label:'Shape of the file',value:'long',shown:'Long',dialog:'Tabular data'},
    {choose:'table-value',label:'Value column',value:'value_mm',dialog:'Tabular data'},
    {tick:'table-keys',label:'Key columns',values:KEYS,dialog:'Tabular data'},
    {fill:'table-unit',label:'Unit of the value',value:'millimetre',dialog:'Tabular data'},
    {click:'#table-dialog #config-apply',label:'Apply',dialog:'Tabular data'},
    ...labelled('table-label',label),
    // ITS SOURCE, AS PUBLISHED EXTRACT 1.1.0 REQUIRES IT (2026-12-13): the dataset's DOI and its licence.
    {click:'#describe-source',label:'Describe source…',opens:'Describe source'},
    {fill:'source-source',label:'Who published it',value:'IPCC AR6 Sea Level Projections',dialog:'Describe source'},
    {fill:'source-address',label:'DOI or web address',value:'10.5281/zenodo.5914709',dialog:'Describe source'},
    {fill:'source-licence',label:'Licence',value:'CC-BY-4.0',dialog:'Describe source'},
    {click:'#source-dialog #config-apply',label:'Apply',dialog:'Describe source'}],
  // THE AR6 CONTRACT, a published ruleset: the dataset, its baseline, its unit and its three citations.
  contract:(as,from)=>[
    {add:'apply_ruleset',as},{select:as},
    {click:'#configure-step',label:'Configure…',opens:'Apply ruleset'},
    {choose:'ruleset-choice',label:'Ruleset',value:'urn:fieldwork:ruleset:extract-contract@1.1.0',dialog:'Apply ruleset'},
    {click:'#ruleset-config #config-apply',label:'Apply',dialog:'Apply ruleset'},
    {connect:{from,to:as,port:'projections'}},
    {select:as},...labelled('ruleset-label','What the projections are')],
  // THE NEAREST GAUGE AND HOW FAR, by Measure distance: every gauge here has projections, so every one is eligible.
  nearest:(as,{points,sites})=>[
    {add:'measure_distance',as},
    {connect:{from:points,to:as,port:'points'}},
    {connect:{from:sites,to:as,port:'candidates'}},
    {select:as},{fill:'distance-label',label:'Label',value:'Nearest gauge, and how far'}],
  // NAMED FOR WHAT IT KEEPS (the practitioner, 2026-12-12: the names were the table's column names, "msl_1994 beside
  // each gauge", "Rows where year is 1993"): a label says what the step does for the question.
  keep:(as,from,column,value,label)=>[
    {add:'select_rows',as},{connect:{from,to:as,port:'records'}},{select:as},
    {click:'#configure-step',label:'Configure…',opens:SELECT},
    {choose:'select-key',label:'Key column to choose by',value:column,dialog:SELECT},
    {click:`label:has([data-select-value="${value}"])`,label:value,dialog:SELECT},
    {click:'#config-apply',label:'Apply',dialog:SELECT},
    ...labelled('select-label',label)],
};


// A NOTE OF THE WRITE-UP: its words, its function, whose words and argument where it draws on works, and each work it
// cites, entered through the note's citation builder so every one is checked as it is added.
const writeNote=({section,text,fn,words,argument,works=[]})=>[
  {click:`.notes-part [data-add-note="${section}"]`,view:'notes',label:'note'},
  {fill:'note-text',label:'The note',value:text},
  {choose:'note-function',label:'Function',value:fn},
  ...(words?[{choose:'note-words',label:'Whose words?',value:words}]:[]),
  ...(argument?[{choose:'note-argument',label:'Whose argument?',value:argument}]:[]),
  ...(works.length?[{click:'[data-note-tab="cite"]',label:'Citations'}]:[]),
  ...works.flatMap(w=>[
    {choose:'cite-type',label:'Kind of work',value:w.type},
    {fill:'cite-authors',label:'Authors, one per line',value:w.authors},
    ...(w.etAl?[{click:'label:has(#cite-et-al)',label:'The work names more authors than these (et al.)'}]:[]),
    {fill:'cite-title',label:'Title',value:w.title},
    {fill:'cite-published',label:'Published',value:w.published},
    ...(w.container?[{fill:'cite-container',label:'Journal or containing work',value:w.container}]:[]),
    ...(w.volume?[{fill:'cite-volume',label:'Volume',value:w.volume}]:[]),
    ...(w.pages?[{fill:'cite-pages',label:'Pages',value:w.pages}]:[]),
    ...(w.publisher?[{fill:'cite-publisher',label:'Publisher',value:w.publisher}]:[]),
    ...(w.doi?[{fill:'cite-doi',label:'DOI',value:w.doi}]:[]),
    ...(w.url?[{fill:'cite-url',label:'URL',value:w.url}]:[]),
    ...(w.retrieved?[{fill:'cite-retrieved',label:'Accessed',value:w.retrieved}]:[]),
    {click:'#cite-add',label:'Add citation'}]),
  {click:'#note-save',label:'Add note'}];
const WORKS={
  ar6chapter:{type:'chapter',authors:'Fox-Kemper, B.',etAl:true,title:'Ocean, Cryosphere and Sea Level Change',published:'2021',
    container:'Climate Change 2021: The Physical Science Basis. Contribution of Working Group I to the Sixth Assessment Report of the Intergovernmental Panel on Climate Change',
    pages:'1211–1362',publisher:'Cambridge University Press',doi:'10.1017/9781009157896.011'},
  ar6data:{type:'dataset',authors:'Garner, Gregory G.',etAl:true,title:'IPCC AR6 Sea Level Projections, version 20210809',published:'2021-08-09',
    publisher:'Zenodo',doi:'10.5281/zenodo.5914709'},
  facts:{type:'article',authors:'Kopp, Robert E.',etAl:true,title:'The Framework for Assessing Changes To Sea-level (FACTS) v1.0',published:'2023',
    container:'Geoscientific Model Development',volume:'16',pages:'7461–7489',doi:'10.5194/gmd-16-7461-2023'},
  psmsl:{type:'webpage',authors:'Permanent Service for Mean Sea Level',title:'Manila, South Harbor: station 145',published:'2026-10-19',
    url:'https://psmsl.org/data/obtaining/stations/145.php',retrieved:'2026-11-09'},
  tao:{type:'article',authors:'Gatchalian, Ronaldo Cruz\nForsberg, René\nOlesen, Arne Vestergaard',title:'A new Philippine geoid model from airborne and terrestrial gravity data',
    published:'2021',container:'Terrestrial, Atmospheric and Oceanic Sciences',volume:'32',pages:'913–920',doi:'10.3319/TAO.2021.11.15.01'},
  deltadtm:{type:'article',authors:'Pronk, Maarten',etAl:true,title:'DeltaDTM: A global coastal digital terrain model',published:'2024',
    container:'Scientific Data',volume:'11',pages:'273',doi:'10.1038/s41597-024-03091-9'},
  dtu25:{type:'dataset',authors:'Andersen, Ole Baltazar\nNilsson, Bjarke',title:'DTU25MSS Mean Sea Surface',published:'2025',
    publisher:'Technical University of Denmark',doi:'10.11583/DTU.29412275'},
  egm2008:{type:'article',authors:'Pavlis, Nikolaos K.\nHolmes, Simon A.\nKenyon, Steve C.\nFactor, John K.',
    title:'The development and evaluation of the Earth Gravitational Model 2008 (EGM2008)',published:'2012',
    container:'Journal of Geophysical Research: Solid Earth',volume:'117',pages:'B04406',doi:'10.1029/2011JB008916'},
  egm2008grid:{type:'dataset',authors:'National Geospatial-Intelligence Agency',title:'EGM2008 geoid heights, 2.5-minute grid (us_nga_egm08_25.tif), as PROJ publishes it',
    published:'2008',publisher:'PROJ',url:'https://cdn.proj.org/us_nga_egm08_25.tif',retrieved:'2026-12-10'},
  geographiclib:{type:'webpage',authors:'Karney, Charles F. F.',title:'Geoid height (GeographicLib documentation)',published:'2024',
    url:'https://geographiclib.sourceforge.io/C++/doc/geoid.html',retrieved:'2026-12-12'},
  dtu25paper:{type:'article',authors:'Nilsson, Bjarke\nAndersen, Ole Baltazar\nKnudsen, Per',title:'The DTU25 mean sea surface: from and for SWOT',
    published:'2026',container:'Earth System Science Data',volume:'18',pages:'5027–5051',doi:'10.5194/essd-18-5027-2026'},
  psmslrlr:{type:'webpage',authors:'Permanent Service for Mean Sea Level',title:'Revised Local Reference (RLR) data',published:'2026',
    url:'https://psmsl.org/data/obtaining/rlr.php',retrieved:'2026-12-12'},
  ibarra:{type:'article',authors:'Ibarra-Marinas, Daniel',etAl:true,title:'Climate Change and Subsidence in Metro Manila: Relative Sea-Level Projections Through Tide-Gauge Records and Satellite Altimetry up to 2150',
    published:'2026',container:'Geographies',volume:'6',pages:'41',doi:'10.3390/geographies6020041'},
  namria:{type:'dataset',authors:'National Mapping and Resource Information Authority',title:'Philippine Geoid Model 2018 (PhilGeoidApp2019)',published:'2019',
    url:'https://www.namria.gov.ph/projects.aspx',retrieved:'2026-11-09'},
};

// THE THIRD WORKFLOW'S PIECES: a raster kept around the study area, read at points, and rules written by hand.
const RULES='Apply ruleset',SAMPLE='Sample a raster at points or over areas';
const predicate=column=>`fwa:${column.replace(/[^A-Za-z0-9]+(.)/g,(_,c)=>c.toUpperCase()).replace(/[^A-Za-z0-9]/g,'')}`;
const at=(r,part,extra='')=>`[data-rule="${r}"]${extra}[data-part="${part}"]`;
const cond=(r,c)=>`[data-group="0"][data-condition="${c}"]`;
// WHERE EACH RASTER COMES FROM, as the README's sources say, written into the raster's source fields (Fieldwork's labels).
const SOURCE_LABELS={title:'Dataset title',provider:'Provider / publisher',sourceURL:'Dataset landing page URL',downloadURL:'Original asset download URL',
  identifier:'DOI or other identifier',citation:'Recommended citation',license:'License / terms',version:'Product / release version',
  temporalCoverage:'Year or temporal coverage',units:'Pixel value units',notes:'Methods, limitations and source notes'};
const SOURCES={
  egm:{title:'EGM2008 geoid heights (PROJ grid us_nga_egm08_25.tif)',provider:'US National Geospatial-Intelligence Agency; grid published by PROJ',
    sourceURL:'https://cdn.proj.org/',downloadURL:'https://cdn.proj.org/us_nga_egm08_25.tif',identifier:'doi:10.1029/2011JB008916',
    citation:'Pavlis, N. K., Holmes, S. A., Kenyon, S. C., and Factor, J. K. 2012. The development and evaluation of the Earth Gravitational Model 2008 (EGM2008). Journal of Geophysical Research: Solid Earth 117, B04406.',
    license:'Public domain',version:'EGM2008, 2.5 arcminute grid',units:'m',notes:'The geoid’s height above the WGS84 ellipsoid. Values at grid nodes. Only the window around the study area is read.'},
  mss:file=>({title:'DTU25MSS mean sea surface',provider:'DTU Space',sourceURL:'https://doi.org/10.11583/DTU.29412275',identifier:'doi:10.11583/DTU.29412275',
    citation:'Andersen, O. B., and Nilsson, B. 2025. DTU25MSS. DTU Space.',license:'CC BY 4.0',version:'DTU25MSS',temporalCoverage:'1993–2012',units:'m',
    notes:`The mean sea surface above the WGS84 ellipsoid, 0.01°, values at grid nodes as published. ${file} is cut from DTU25MSS_WGS84.nc by scripts/make_grid_subsets.py, values unchanged.`}),
  ground:(file,tiles)=>({title:'DeltaDTM: a global coastal digital terrain model',provider:'4TU.ResearchData',sourceURL:'https://data.4tu.nl/datasets/1da2e70f-6c4d-4b03-86bd-b53e789cc629',
    identifier:'doi:10.4121/21997565',citation:'Pronk, M., et al. 2024. DeltaDTM: A global coastal digital terrain model. Scientific Data 11, 273. doi:10.1038/s41597-024-03091-9',
    license:'CC BY 4.0',version:'v1.1',units:'m',
    notes:`Bare ground above EGM2008, 1 arcsecond. 30 is its ceiling, not a height. ${file} is cut from tile${tiles.length>1?'s':''} ${tiles.join(' and ')} by scripts/make_grid_subsets.py, values unchanged.`})};
// WHERE EACH INPUT COMES FROM, TO GET IT YOURSELF (the practitioner, 2026-12-12: "It's worth keeping a copy but also
// helping the user download files because that's really the hard work in problem solving in mapping is knowing how to
// get your inputs to your workflow"). Shown beside the steps and in a walkthrough; the manual's run uses the copy.
const GET_IT={
  egm:{site:'PROJ, on cdn.proj.org',from:'https://cdn.proj.org/',names:['us_nga_egm08_25.tif'],
    how:'Here the grid is read in parts by its address, so only the window around the study area is fetched. To keep it on your computer, download the whole grid and choose it under GeoTIFF or NetCDF file instead.'},
  mss:{site:'DTU Space’s data record',from:'https://doi.org/10.11583/DTU.29412275',
    how:'Download DTU25MSS_WGS84.nc and choose it under GeoTIFF or NetCDF file: Fieldwork keeps only the window around the study area. The file in this example is cut from it, values unchanged.'},
  ground:tiles=>({site:'4TU.ResearchData',from:'https://data.4tu.nl/datasets/1da2e70f-6c4d-4b03-86bd-b53e789cc629',
    how:`Download DeltaDTM tile${tiles.length>1?'s':''} ${tiles.join(' and ')} and choose ${tiles.length>1?'them together':'it'} under GeoTIFF or NetCDF file${tiles.length>1?': Fieldwork joins tiles that lie side by side':''}. The file in this example is cut from ${tiles.length>1?'them':'it'}, values unchanged.`}),
  projections:{site:'Zenodo, IPCC AR6 Sea Level Projections',from:'https://doi.org/10.5281/zenodo.5914709',
    how:'The published files hold every tide gauge and grid point and are large. The eight gauges here were taken from them, values unchanged, by validation-lab’s scripts/extract_ar6_philippines.py; an extract of your own is chosen under Your file in Tabular data.'},
  decades:{site:'Zenodo, IPCC AR6 Sea Level Projections',from:'https://doi.org/10.5281/zenodo.5914709',
    how:'The same published files, every decade from 2020 to 2150: the eight gauges, five scenarios at medium confidence and three at low, taken from them, values unchanged, by validation-lab’s scripts/extract_ar6_philippines.py; an extract of your own is chosen under Your file in Tabular data.'},
  psmsl:{site:'PSMSL’s annual data',from:'https://psmsl.org/data/obtaining/rlr.annual.data/',names:['145','260','394','522','537','664','1708','1711'].map(id=>`${id}.rlrdata`),
    how:'Download each file, then choose all eight together under Your file in Tabular data: Fieldwork reads PSMSL’s format, and the table is the same as the copy fetched here.'},
  hospitals:city=>({site:'PhilFacilities, which joins the Department of Health’s National Health Facility Registry with the National Housing Authority’s positions for it',
    from:'https://philapi.tech/facilities/data',
    how:`Its Data page offers the whole list to download. For one study area, its API’s facilities/within address gives the hospitals inside a box (type health_facility, subtype HOSPITAL); keep those linked to a registry record (dataset doh-nhfr), and leave out hospitals known only from OpenStreetMap. This example’s scripts/registry_hospitals.py does exactly that and writes the CSV chosen here; the ${city==='manila'?'75':'4'} hospitals in ${city==='manila'?'Manila’s':'Surigao’s'} box are the result on 2026-12-12.`})};
const describe=about=>Object.entries(about).map(([key,value])=>({fill:`raster-source-${key}`,label:SOURCE_LABELS[key],value,dialog:'Raster input'}));
const rasterFrom=(as,area,source)=>[
  {add:'raster_input',as},{connect:{from:area,to:as,port:'area'}},{select:as},
  // NAMED FIRST: the window is saved after Apply, and the Inspector drawn again then, so a name typed straight after
  // Apply could be lost (found 2026-12-12; three of nine came back unnamed).
  ...labelled('raster-label',source.label),
  {click:'#prepare-raster',label:'Configure…'},
  ...(source.getIt?[{source:source.getIt}]:[]),
  ...(source.url?[
    {click:'#raster-url-source summary',label:'Or a GeoTIFF at a URL'},
    {fill:'raster-url',label:'URL of a GeoTIFF',value:source.url},
    {click:'#raster-url-read',label:'Read'}]
   :[{file:'raster-file',label:'GeoTIFF or NetCDF file',path:source.path}]),
  {choose:'raster-padding',label:'Extra source coverage (when preparing a file)',value:'1'},
  ...describe(source.about),
  {click:'#config-apply',label:'Apply',dialog:'Raster input'}];
const sampleAt=(as,{points,raster,attribute,unit,bilinear,label})=>[
  {add:'sample_raster',as},{connect:{from:points,to:as,port:'points'}},{connect:{from:raster,to:as,port:'raster'}},{select:as},
  {click:'#configure-step',label:'Configure…',opens:SAMPLE},
  {fill:'sample-attribute',label:'Attribute to write',value:attribute,dialog:SAMPLE},
  {fill:'sample-unit',label:'What those values measure',value:unit,dialog:SAMPLE},
  ...(bilinear?[{choose:'sample-method',label:'Read each value as',value:'bilinear',shown:'between the four nearest cells',dialog:SAMPLE}]:[]),
  {click:'#config-apply',label:'Apply',dialog:SAMPLE},
  // ITS LABEL IS SAVED ON LEAVING THE FIELD: Sample a raster over a raster has no Apply label button.
  {fill:'sample-label',label:'Label',value:label}];
const operand=(r,side,o)=>typeof o==='number'
  ?[{choose:at(r,`${side}-source`,'[data-then="0"]'),label:side==='left'?'First value':'Second value',value:'',shown:'a number'},
    {fill:at(r,`${side}-number`,'[data-then="0"]'),label:side==='left'?'First number':'Second number',value:String(o)}]
  :[{choose:at(r,`${side}-source`,'[data-then="0"]'),label:side==='left'?'First value':'Second value',
    value:o.computed?`fwa:c_${o.computed.replace(/[^A-Za-z0-9]+/g,'_')}`:predicate(o.column),shown:o.computed??o.column}];
const computedEvery=(r,column,left,op,right,unit)=>[
  {click:'#rule-editor-add-every',label:'+ Add a value computed for every record'},
  {fill:at(r,'column','[data-then="0"]'),label:'New column',value:column},
  ...operand(r,'left',left),
  {choose:at(r,'operator','[data-then="0"]'),label:'Operation',value:op},
  ...operand(r,'right',right),
  {fill:at(r,'unit','[data-then="0"]'),label:'Unit of the new column',value:unit}];

// THE WRITE-UP, as it would be submitted: what was asked, how, what was found, and what it does not say.
const WRITE_UP=[
  {section:'Introduction',fn:'context',words:'points',argument:'reports',works:[WORKS.ar6chapter],
    text:'Health facilities on low coasts are among the services a rising sea reaches first, and planning for them starts from a projection that applies to the place. IPCC AR6 publishes projections of relative sea-level change at tide gauges and on a grid, for several emissions scenarios. We asked which published projection applies to each of 75 hospitals in coastal Manila, how far from the facility it is measured, and how much sea level is projected to rise there by 2100.'},
  // DRAFTED 2026-12-12 FOR THE PRACTITIONER TO REACT TO (*"You can provide draft authored notes so we know what the whole
  // looks like with flesh and bones"*): plain-language notes, each opening "In plain words", from open sources read
  // that day. Kept, changed or taken out as the practitioner decides.
  {section:'Introduction',fn:'context',
    text:'**In plain words: the question.** Manila’s coast on Manila Bay is low, and much of it is built over. Hospitals stand on that ground. This project asks two things of the published evidence: how much higher the sea is projected to stand by 2100 at the tide gauge nearest each hospital, and which hospitals stand on ground lower than that. To answer, four heights have to be set on one ruler: the ground, the average sea, the surface gravity gives the sea, and the rise projected to come. Each of the notes that follow says what one of them is, where it comes from, and how far it can be trusted.'},
  {section:'Introduction',fn:'context',words:'points',argument:'reports',works:[WORKS.geographiclib,WORKS.dtu25paper],
    text:'**In plain words: why heights need one ruler.** “Above sea level” sounds simple, but the sea is not flat, and heights are measured from different surfaces. Satellite positioning measures from the ellipsoid, a smooth mathematical shape of the Earth. Heights on land are usually measured from the geoid, the surface of equal gravity that lies close to mean sea level: a height above the ellipsoid is the geoid’s height there plus the height above the geoid. The average sea itself stands a little off the geoid, held there by winds and currents. Two heights can be compared only once both are measured from the same surface; the diagram shows the surfaces this project brings together.'},
  {section:'Methods',fn:'source',words:'points',argument:'reports',works:[WORKS.ar6data,WORKS.facts],
    text:'**Projections.** IPCC AR6 Sea Level Projections, version 20210809, medium confidence, extracted for the eight Philippine sites that are tide gauges: 288 values, for SSP1-2.6, SSP2-4.5 and SSP5-8.5, with and without vertical land motion, for 2050 and 2100, at the 0.17, 0.5 and 0.83 levels, in millimetres above the 1995–2014 mean. The middle level is reported as the median and the outer two as the likely range.'},
  {section:'Methods',fn:'source',
    text:'**Hospitals.** The 75 hospitals of the Department of Health’s National Health Facility Registry (September 2026) in a box over coastal Manila, 120.93° to 121.05° E and 14.52° to 14.68° N, and the 4 in a box over Surigao, 125.42° to 125.75° E and 9.66° to 9.93° N, read on 2026-12-12 from PhilFacilities, which joins the registry with the National Housing Authority’s positions for it. Each has its registry code and an NHA position. PhilFacilities lists 199 hospitals in Manila’s box and 9 in Surigao’s; those it knows only from OpenStreetMap are left out. The positions’ licence is not established, so the files are kept apart in the repository.'},
  {section:'Methods',fn:'method',
    text:'**Nearest gauge and its projection.** Each facility’s nearest gauge, and the great-circle distance to it on a sphere of 6,371.0088 km, came from Measure distance. Select rows narrowed the projections to one scenario, SSP2-4.5; one family, with vertical land motion; one year, 2100; and the median. Relate then brought that value beside each facility, matching its nearest gauge to the projections’ site.'},
  {section:'Methods',fn:'rationale',
    text:'**Why these choices.** SSP2-4.5 is an intermediate scenario, not a forecast. The family with vertical land motion is the change relative to the land, which is the change a building on that land meets; the family without it is reported beside it to show how much of the change is the land’s own motion. The median is reported with its likely range.'},
  {section:'Methods',fn:'method',words:'points',argument:'reports',works:[WORKS.deltadtm,WORKS.dtu25],
    text:'**Three heights in one frame.** The ground under each facility is DeltaDTM’s bare ground above EGM2008, about 30 m cells, the cell containing the facility. Local mean sea level comes from the gauge: DTU25MSS, the 1993–2012 mean sea surface above the ellipsoid, less EGM2008’s height there, both read between the four nearest cells, plus 0.029 m, by which the gauge’s own record puts 1995–2014 above 1993–2012 (the fourth workflow). Ground above the AR6 baseline is the ground less that sea level, and the published ruleset *Compare a projected rise with an elevation* sets the rise against it. No national datum is used.'},
  // DRAFTED 2026-12-10 FOR THE PRACTITIONER'S REVIEW: the notes that read the figures off the diagram.
  {section:'Methods',fn:'method',words:'points',argument:'reports',works:[WORKS.egm2008,WORKS.egm2008grid],
    text:'**What EGM2008 is.** A height has to be measured from something. Satellite positioning measures from the ellipsoid, a smooth mathematical shape of the Earth. The sea, left to gravity alone, would rest on a lumpier surface, the geoid, which rises and falls with the mass of rock beneath it. EGM2008, the Earth Gravitational Model of 2008, maps that surface for the whole world, from satellite and ground measurements of gravity. At Manila’s gauge it lies 43.0 m above the ellipsoid. DeltaDTM gives the ground’s height above EGM2008, so it is the surface every height here is set against; Fieldwork reads it from the grid PROJ publishes. It is where the sea would rest, not where it does: the real average sea stands 0.96 m above it here, the offset in the diagram.'},
  {section:'Methods',fn:'source',words:'points',argument:'reports',works:[WORKS.egm2008,WORKS.geographiclib,WORKS.egm2008grid],
    text:'**In plain words: EGM2008, from its paper.** The geoid is not measured directly; it is worked out from the Earth’s gravity. EGM2008, from the US National Geospatial-Intelligence Agency, describes that gravity field in enough detail to resolve features of about 9 km, six times finer than the model it replaced, EGM96. Its paper reports that where gravity is well measured, its geoid agrees with heights from GPS and levelling to about 5 to 10 cm. Fieldwork reads it from PROJ’s public-domain grid, which gives the geoid’s height every 2.5 minutes of arc, about 4.6 km; between grid points the value is interpolated, which adds an error of about 3 mm on average and up to 13 cm at worst. Only the paper’s abstract could be read here: the publisher’s page was closed to us.'},
  {section:'Methods',fn:'source',words:'points',argument:'reports',works:[WORKS.dtu25paper,WORKS.dtu25],
    text:'**In plain words: the average sea, DTU25MSS.** Satellites have measured the height of the sea from orbit along the same tracks for decades. Averaged, those measurements give the mean sea surface: where the sea stands on average, everywhere at sea. DTU25MSS, from the Technical University of Denmark, gives it on a grid of one hundredth of a degree, about 1.1 km. It is the geoid plus the steady height winds and currents give the sea, the mean dynamic topography, and it is measured from the ellipsoid; taking the geoid away sets the average sea against the ground. This project uses its 1993–2012 average.'},
  {section:'Methods',fn:'source',words:'points',argument:'reports',works:[WORKS.deltadtm],
    text:'**In plain words: the ground, DeltaDTM.** Most global height maps show the tops of trees and roofs, not the ground. DeltaDTM takes them away for coasts lower than 10 m: it corrects the Copernicus elevation model with laser measurements of the ground from two satellites, ICESat-2 and GEDI, and gives bare ground in cells of about 30 m, measured from EGM2008. Checked against laser surveys flown from aircraft, it is off by 0.45 m on average, and by 0.61 m in built-up areas such as Manila’s shore. The larger figure is about half the 1.12 m rise projected at Manila, so a facility within half a metre of the line could fall on either side of it.'},
  {section:'Methods',fn:'source',words:'points',argument:'reports',works:[WORKS.facts,WORKS.ar6data],
    text:'**In plain words: the projections.** The IPCC’s sixth assessment projects how much the sea will rise at each tide gauge, for several futures. SSP2-4.5, the one used here, is a middle path, close to the emissions expected under current policies. Each projection is a rise above the average sea of 1995–2014, given as a middle value, the median, and a range from the 17th to the 83rd percentile. One family of projections includes the land’s own rise or sinking at the gauge, estimated as a steady trend; the other leaves it out. A building meets the sea relative to the land it stands on, so this project uses the family with it: at Manila’s gauge, 1,124 mm by 2100, against 602 mm without.'},
  {section:'Methods',fn:'source',words:'points',argument:'reports',works:[WORKS.psmslrlr,WORKS.psmsl],
    text:'**In plain words: the tide gauges.** A tide gauge measures the sea against the land it stands on, so its record mixes the sea’s rise with the land’s own movement: relative sea level. The Permanent Service for Mean Sea Level gathers these records from around the world. It puts each station’s values on one reference, set about 7 m below mean sea level so that no value is negative, and gives no annual mean for a year missing more than two months. Manila’s gauge, station 145, has recorded since 1901 and was moved about 1 km in 2002. This project uses the gauges’ annual means to tie the satellites’ 1993–2012 average sea to the projections’ 1995–2014 baseline.'},
  {section:'Methods',fn:'method',
    text:'**Reading the diagram.** Every height in this study is drawn on the one cross-section above, read from the bottom up. The geoid is where the sea would rest under gravity alone, and the ground’s height, H, is measured from it. Above the geoid is the average sea of 1995–2014, the AR6 baseline; the gap between the two is the offset. On top of the baseline is the AR6 rise. A place is below the sea projected for 2100 when its H is less than the offset plus the rise.'},
  {section:'Methods',fn:'method',words:'points',argument:'reports',works:[WORKS.dtu25,WORKS.psmsl],
    text:'**The offset, in two parts.** The first part is the average sea surface of 1993–2012, from DTU25MSS, less the geoid: 0.93 m at Manila’s gauge and 1.14 m at Surigao’s. The second part is how much higher the sea stood in 1995–2014, the years AR6 measures from, than in 1993–2012. Each gauge’s own record gives it: the averages of 2013 and 2014 less those of 1993 and 1994, divided by 20, because every year between is in both periods and cancels. It is 29 mm at Manila and 8 mm at Surigao. So the offset is 0.96 m at Manila and 1.15 m at Surigao.'},
  {section:'Results',fn:'finding',
    text:'All 75 Manila hospitals are nearest the Manila, South Harbor gauge, PSMSL 145, at 1.3 to 12.0 km; the median distance is 6.3 km, and 23 are within 5 km. Surigao’s 4 are 1.1 to 2.6 km from its gauge, PSMSL 1708. Each gauge is placed where PSMSL places it, to the nearest minute of latitude and longitude, about 1.8 km. Manila’s gauge moved about 1 km in 2002, and Surigao’s was moved for a time to the Port of Lipata in 2018.'},
  {section:'Results',fn:'finding',
    text:'By 2100 under SSP2-4.5, relative sea level at the Manila gauge is projected to rise 1,124 mm above the 1995–2014 mean (likely range 963 to 1,366 mm), including vertical land motion. Without it, the same projection is 602 mm (442 to 841 mm), so the land’s motion accounts for about 520 mm of the median.'},
  {section:'Results',fn:'finding',
    text:'At the Manila gauge, local mean sea level of 1995–2014 stands 0.96 m above EGM2008. On that reckoning 6 of the 75 hospitals stand on ground below the mean sea level projected for 2100 (SSP2-4.5, median, with vertical land motion), the lowest 1.60 m above EGM2008 against a level of 2.08 m. None stands below today’s. At Surigao the level is 1.74 m, and its 4 hospitals stand 6.4 to 9.7 m above EGM2008.'},
  {section:'Results',fn:'finding',
    text:'Of the eight gauges, only Manila and Surigao have all four years the second part of the offset needs. Jolo’s record ends in 1994, and Cebu, Legaspi, Davao, Tacloban and San Jose each lack at least one of 1993, 1994, 2013 and 2014. At those six the offset, and so the sea projected for 2100 on the ground, is not established, and nothing is drawn there.'},
  {section:'Results',fn:'finding',
    text:'Added together, the sea projected for 2100 (SSP2-4.5, median, with the land’s own motion) stands 2.08 m above the geoid at Manila, an offset of 0.96 m and a rise of 1.12 m, and 1.74 m at Surigao, 1.15 m and 0.59 m. Ground lower than that is shown two ways: Contour lines draws the area below the level, and Clip raster keeps only the ground’s cells below it. In the study areas, 21,763 of DeltaDTM’s cells are below at Manila and 18,749 at Surigao.'},
  {section:'Discussion',fn:'context',words:'points',argument:'reports',works:[WORKS.ibarra],
    text:'**In plain words: why the land matters at Manila.** Along Manila Bay the ground itself is sinking. A 2026 study that combined tide-gauge records with satellite measurements reports sinking of 2 to 11 cm a year along broad stretches of the bay’s coast, and a rise of the sea relative to the land at the Port of Manila of about 13 mm a year over 1992–2022, against about 3 mm a year for the oceans as a whole. The land’s sinking is what makes the projection with it about twice the one without it here.'},
  {section:'Discussion',fn:'context',words:'points',argument:'own',works:[WORKS.psmsl],
    text:'The land’s own motion roughly doubles the projected rise at Manila. The tide gauge’s record at PSMSL notes a rising trend “suspected to be due to deposition from the river discharges and excessive reclamation although subsidence not totally discarded”. A projection that left out vertical land motion would understate the change facilities here meet.'},
  {section:'Discussion',fn:'limitation',
    text:'**Why a few centimetres are kept.** The second part of the offset is small beside the rise, 29 mm against 1.12 m at Manila, yet it changes the count: without it, 5 hospitals are below the line, not 6, because one stands 2.07 m above EGM2008, 1 cm under the level. It is kept because a sea level that mixes two periods is off by that much everywhere it is used. The larger doubt is the ground itself: DeltaDTM’s typical error, 0.45 m, is fifteen times the 29 mm. Where the gauge is placed matters more: placed half a kilometre off, at PSMSL’s position rounded to two decimals, the first part changes by 3 cm at Manila and 13 cm at Surigao.'},
  {section:'Discussion',fn:'limitation',works:[WORKS.namria,WORKS.tao],words:'points',argument:'own',
    text:'**Not a flood map.** The 6 are a comparison of three numbers, not a flood: no seawall, drain, pump or connection to the sea is in it, and DeltaDTM’s mean absolute error, 0.45 m, is a third of the rise, so hospitals near the line could fall either side: 17 of the 75 stand within 0.45 m of it. Measuring the ground and the sea from one surface needed care. At the Manila gauge, EGM2008, which DeltaDTM and other open terrain models measure from, and NAMRIA’s gravimetric geoid agree within 2 mm (43.009 and 43.011 m above the ellipsoid), and NAMRIA’s geoid fitted to mean sea level stands 0.85 m above both, within about 10 cm. Which years that mean sea level stands for is not stated by NAMRIA, and it matters: the gauge’s 1995–2014 mean, the AR6 baseline, stands 104 to 757 mm above the means of earlier 19-year periods. No hospital is said to lie below a projected sea level.'},
  {section:'Discussion',fn:'limitation',
    text:'**One projection for all.** Every Manila hospital takes the Manila gauge’s projection, from 1.3 to 12.0 km away. A projection is for its gauge, and how much the change varies across the city is not known from these data. The hospitals are those the registry lists with a position; a clinic, health centre or hospital missing from the registry is not among them.'},
  {section:'Discussion',fn:'verification',
    text:'**Checks.** The eight AR6 site numbers were compared with PSMSL’s station pages: number, name and position agree for all eight, although AR6’s own pages do not state the numbering. Both workflows were built by performing this repository’s manual from an empty canvas, and the published project is the result of that run.'},
];

// A CHAPTER OF THE STORY MAP (the practitioner, 2026-12-14: "for sea level rise, let's also make a story map", then "Yes
// to 5 sections and draft notes"): a step marked from its Inspector, its title and note drafted for the practitioner's
// review, as the DRC story map's were ("I draft, you review", 2026-12-10).
// THIS EXAMPLE'S STORY MAP, ASSEMBLED AS IT IS BUILT (the practitioner, 2026-12-15: "for worked examples they are specific
// to the steps in the workflow, because worked examples have to teach users how a particular example's story map
// workflow for assembled"): each chapter is marked on its step as soon as that step has run, so a note before each says
// which chapter it is, and the first says how the whole is put together.
const STORY_CHAPTERS=['Manila and its tide gauges','How much the sea will rise','Which hospitals the rise reaches',
  'Where Manila’s ground is below the 2100 level','How fast the sea is rising','How the rise grows to 2150',
  'What the satellite sees near the hospitals'];
const chapterNote=title=>{const n=STORY_CHAPTERS.indexOf(title)+1;
  if(!n)throw new Error(`${title} is not one of STORY_CHAPTERS`);
  return n===1
    ?{note:`This project writes towards a story map as well as a publication. Its story map is assembled as you build: ${STORY_CHAPTERS.length} chapters, each a step marked In the story map under Story chapters… as soon as the step has run, in workflows 1, 2, 3, 5, 7, 8 and 9. After the last chapter, you add the nine notes a reader explores, then write the story's parts. This map is chapter 1 of ${STORY_CHAPTERS.length}: “${title}”.`}
    :{note:`Chapter ${n} of ${STORY_CHAPTERS.length}: press Story chapters… and mark this step In the story map. Its chapter is “${title}”.`};};
// A CHAPTER IS WRITTEN IN A DIALOG, not on the step's panel (Fieldwork 0.234 item 5, 2026-12-18). The Inspector's
// Story map section says in one sentence which chapters the story takes from this step, and **Story chapters…** opens
// the form; nothing reaches the story until **Apply**, where before each box wrote to the project as you left it.
// Caught by `sea-level-from-scratch` in Fieldwork's gate: these steps waited two minutes for `label.story-take` on the
// panel, where it is now inside the dialog.
const chapter=(node,title,note,{date,dateEnd}={})=>[
  chapterNote(title),
  {select:node},
  {click:'#story-chapters',label:'Story chapters…'},
  {click:'label.story-take',label:'In the story map',dialog:'Story map'},
  {fill:'[data-story-title]',label:'Title',value:title,dialog:'Story map'},
  {fill:'[data-story-note]',label:'Story note',value:note,dialog:'Story map'},
  ...(date?[{fill:'[data-story-date]',label:'Date',value:date,dialog:'Story map'}]:[]),
  ...(dateEnd?[{fill:'[data-story-date-end]',label:'To',value:dateEnd,dialog:'Story map'}]:[]),
  {click:'#config-apply',label:'Apply',dialog:'Story map'}];

// THE STORY MAP WRITTEN WHOLE (the practitioner, 2026-12-14: "You can follow the content fill up for the genomic epi worked
// examples for sea level rise. They would appear to be a convincing example of what a story map looks like. Not a half
// filled template."). As the West Africa Ebola genomics example's: its parts, a chapter for each workflow, and Explore
// stops each with a diagram from docs/, drawn by scripts/make_story_diagrams.py. Every number is the workflows' own,
// as the write-up states it. Drafted for the practitioner's review, as the chapters were.
const p=(...paragraphs)=>paragraphs.join('\n\n');
const CHAPTERS={
  gauges:p('**Which gauge speaks for each hospital.** A sea-level projection is made for a place: here, each of the eight Philippine tide gauges that IPCC AR6 projects for. Before reading one for a hospital, find the gauge it is nearest and how far away that is.',
    'All 75 hospitals in Manila’s study area are nearest the same gauge, Manila, South Harbor (PSMSL station 145), at 1.3 to 12.0 km. Half are within 6.3 km of it, and 23 within 5 km. The inset enlarges Manila; the whole map shows how far away the other seven gauges are.',
    '**What this does not say:** a projection is for its gauge. How much the change varies across 12 km of city is not known from these data, so every hospital here takes the one gauge’s projection.'),
  rise:p('**How much higher the sea will stand.** AR6 gives many projections for each gauge: three emissions scenarios, two years, three levels of its range, and each with and without the land’s own rise or sinking. This workflow states one choice of each: SSP2-4.5, a middle path close to current policies; 2100; the median; and the rise relative to the land.',
    'At Manila’s gauge that is **1,124 mm** above the average sea of 1995–2014, with a likely range of 963 to 1,366 mm. Without the land’s own motion, the same projection is 602 mm. About 520 mm of the median, nearly half of it, is the land sinking.',
    '**Why the land counts:** a hospital meets the sea relative to the ground it stands on, so the projection with the land’s motion is the one that applies to it. The other is kept beside it, to show how much of the rise is the land.'),
  reach:p('**Setting the rise against the ground.** The ground under each hospital is DeltaDTM’s bare ground, measured from the geoid, the surface of equal gravity. The rise is measured from the average sea. At Manila’s gauge the average sea of 1995–2014 stands 0.96 m above the geoid, so the sea projected for 2100 stands **2.08 m** above it.',
    'On that reckoning the 2100 level reaches the ground of **6 of the 75 hospitals** and stays below the other 69. None stands below today’s average sea. Four of the six are in the City of Manila. The other two are the only registry hospitals of the study area in Navotas and in Malabon, and both are government hospitals.',
    '**What this does not say:** it compares two numbers at each hospital and is not a flood model. No tide, storm surge, drain, pump or seawall is counted. DeltaDTM’s heights are off by 0.45 m on average, so the 17 hospitals within 0.45 m of the line could fall on either side of it.'),
  manila:p('**From the hospitals to the whole shore.** The same level, 2.08 m above the geoid, drawn over all of Manila’s ground. Shaded: DeltaDTM’s cells below the level, a darker blue for every half metre deeper. Lines: the ground’s contours, every 5 m. The hospitals are drawn over it, so a reader sees which stand on the shaded ground.',
    'In the study area, 21,763 of DeltaDTM’s cells, each about 30 m across, are below the level.',
    '**What this does not say:** the level is the gauge’s, applied to ground up to 12 km away. Ground below the level is not ground that floods: low ground behind a seawall, or with no way for the sea to reach it, stays dry.'),
  rate:p('**Do the gauges agree with AR6?** A tide gauge measures the sea against the land it stands on, so where the land sinks the sea rises faster there. Over the 15 years both gauges recorded between 1988 and 2014, the sea at Manila rose **10.86 mm a year** faster than at Surigao, a straight line through the difference between them.',
    'AR6’s own figures for the land’s motion at the two gauges put that difference at **5.79 mm a year**. The gauges show Manila’s land sinking against Surigao’s about twice as fast as AR6 assumes over those years.',
    '**What this does not say:** why, and whether it holds after 2014, is not established here. Two queries answer it, in SQL, from the records and the projections.'),
  // DRAFTED FOR THE PRACTITIONER'S REVIEW (2026-12-15, "Yes to Kopp style figure"), as the other chapters were.
  decades:p('**How the rise grows to 2150.** AR6 projects Manila’s gauge every decade, under five scenarios of emissions, each with a likely range: the 17th to the 83rd percentile. Drawn together, as Kopp and others drew tide-gauge projections, each scenario’s median is a line and its range is shaded.',
    'To 2050 the scenarios barely part: **434 to 484 mm**. By 2100 they span **932 to 1,329 mm**, with SSP2-4.5 at the 1,124 mm the second chapter reads. By 2150 they span **1,418 to 2,199 mm**, and the likely ranges are wider than the gap between neighbouring scenarios.',
    '**What this does not say:** which scenario the world will follow. Low confidence, which adds ice-sheet processes AR6 could not rule out, is in the file and not drawn; at Manila it reaches higher.')};
// THE SATELLITE'S CHAPTER (the practitioner, 2026-12-25: "Yes, build the Manila sea-level example with B11", then "Yes,
// add it as workflow 9 and chapter 7"). Its numbers are the ninth workflow's, checked in Python against rasterio's read of
// the same window and pyproj's geodesic circles. Drafted for the practitioner's review, as the other chapters were.
CHAPTERS.water=p('**What a satellite sees today.** The other chapters ask where the sea is projected to stand. This one asks where water stands now. On 6 January 2025, a clear morning in the dry season, Sentinel-2B photographed Manila Bay. Its band 11, shortwave infrared at 1.61 µm, is dark wherever there is open water, because water absorbs that light. Cells reflecting less than −0.05 are counted as open water, the level between the dark peak of the water and the bright peak of the land.',
  'Within 500 m of **44 of the 75 hospitals** the satellite saw some open water, mostly the bay, the Pasig River and the esteros. For three it was more than a tenth of the circle: **Tondo Medical Center, 29.9%**, Ospital ng Maynila Medical Center, 14.6%, and Justice Jose Abad Santos General Hospital, 14%.',
  '**What this does not say:** one dry-season morning is not a flood. A hospital with no water near it on 6 January can stand in water after a typhoon. The level is a choice read from the data, and another level gives other counts. About 30% of the cells read below zero, because the file’s offset of −0.1 is larger than dark water’s stored value; they are kept as read.');
const STORY_PARTS=[
  // A DRAFT FOR THE PRACTITIONER TO REVIEW (2026-12-15: "For sea level example just add a draft title"); the story was
  // titled with the project's name.
  ['role:title','Title · up to 15 words','Which of Manila’s hospitals stand below the sea projected for 2100?'],
  ['role:storySubtitle','Subtitle · one line','Manila Bay, by 2100: how high the sea is projected to stand at its tide gauge, and which hospitals stand on ground below it.'],
  ['role:storyIntroduction','Introduction · one paragraph',p(
    'Manila’s shore on Manila Bay is low, built over, and sinking. In a box over coastal Manila, the Department of Health’s registry lists 75 hospitals, all within 12 km of the Manila tide gauge. IPCC AR6 projects how much higher the sea will stand at that gauge by 2100. The question a planner asks next is plain: **which of those hospitals stand on ground lower than that?**',
    'It cannot be answered in one step. A projection is a rise at a gauge, measured from the average sea of 1995–2014. A terrain model gives the ground’s height above the geoid, a surface of equal gravity. Neither says the other’s height. Before a rise can be set against the ground, four heights have to be put on one ruler: the ground, the geoid it is measured from, the average sea, and the rise.',
    '**Breaking the question into nine.** Each is one workflow, built from the same files:',
    '1. **Which gauge’s projection applies to each hospital, and how far away is it?**\n2. **How much is the sea projected to rise at that gauge by 2100?**\n3. **Which hospitals stand on ground below the sea level projected for 2100?**\n4. **What does each gauge’s own record say about the baseline AR6 measures from?**\n5. **Where is Manila’s ground below the 2100 level?**\n6. **Where is Surigao’s, at a second gauge, for comparison?**\n7. **How much faster does the sea rise at Manila than at Surigao, and does AR6 agree?**\n8. **How does Manila’s projected rise grow, decade by decade, in each scenario?**\n9. **How much open water does the satellite see within 500 m of each hospital, today?**',
    'Read through the seven chapters, then go on to Explore for what lies behind them: what a tide gauge is, the heights a coast is measured from, the ruler, the hospitals near the line, how the level is built, what Sentinel-2 is, how its files are found and read, and what this does not say.')],
  ['role:conclusion','Conclusion · one paragraph',p(
    'Set on one ruler, the published evidence gives an answer that is narrow, and that can be checked.',
    '- **The rise at Manila is large, and nearly half of it is the land.** By 2100 under SSP2-4.5, the median projection at Manila’s gauge is 1,124 mm, of which about 520 mm is the land’s own sinking.\n- **The gauges say the land is sinking faster than AR6 assumes.** Over 1988–2014 the sea at Manila rose 10.86 mm a year faster than at Surigao; AR6’s land motion accounts for 5.79.\n- **Six of Manila’s 75 hospitals stand on ground below the 2100 level, and 17 are too close to the line to call.** Two of the six are the only registry hospitals of the study area in Navotas and in Malabon.\n- **Small numbers matter near the line.** The 29 mm between two averaging periods moves one hospital across it; DeltaDTM’s typical error of 0.45 m could move many more.\n- **Where a gauge’s record is incomplete, nothing is drawn.** Six of the eight gauges miss a year the baseline needs.',
    'Read with its limits, this is a list of hospitals whose ground is worth surveying first. It is not a list of hospitals that will flood.')],
  ['role:storyAbout','About the data and methods · one or two paragraphs',p(
    '**How it was made.** Nine workflows, each built in Fieldwork by following this example’s manual from an empty canvas; the published project is the result of that run. Each step’s receipt states what it read and how it was set, and the steps that make a table from tables show the SQL each amounts to.',
    '**The heights.** The ground is DeltaDTM v1.1, bare ground in cells of about 30 m, above EGM2008. The average sea is DTU25MSS, the 1993–2012 mean sea surface above the ellipsoid, less EGM2008’s height there, plus the shift to 1995–2014 that each gauge’s PSMSL record gives. The rise is IPCC AR6’s Sea Level Projections, version 20210809, medium confidence: SSP2-4.5, 2100, the median, with vertical land motion. No national datum is used.',
    '**The hospitals.** The 75 hospitals in a box over coastal Manila, 120.93° to 121.05° E and 14.52° to 14.68° N, and the 4 in a box over Surigao, that the Department of Health’s National Health Facility Registry (September 2026) lists with a position from the National Housing Authority, read through PhilFacilities on 2026-12-12. Clinics, health centres and hospitals missing from the registry are not among them.',
    '**Today’s water.** Sentinel-2B’s Level-2A surface reflectance, band 11, of 6 January 2025 (scene S2B_51PTS_20250106_0_L2A, tile 51PTS, 4.0% of the tile under cloud as the catalog states it), from Earth Search, read in its own grid, UTM zone 51N, at its 20 m cells. A cell counts as open water below −0.05. A cell counts towards a hospital when its centre is within 500 m of it, measured on the ellipsoid.',
    '**Checks.** The eight AR6 site numbers agree with PSMSL’s station pages in number, name and position. The count of hospitals below the line, 6 of 75, and the two rates of rise, 10.86 and 5.79 mm a year, were each checked in Python on the source files. The satellite window was read again with rasterio and agrees cell for cell, and the water within 500 m of each hospital was counted again with pyproj and shapely.')],
  ['role:storyCredits','Sources and credits · as needed',p(
    '**Sea-level projections:** Garner, G. G., et al. 2021, IPCC AR6 Sea Level Projections, version 20210809, doi:10.5281/zenodo.5914709, CC BY 4.0; Fox-Kemper, B., et al. 2021, Ocean, Cryosphere and Sea Level Change, IPCC AR6 WG1 Chapter 9, doi:10.1017/9781009157896.011; Kopp, R. E., Garner, G. G., et al. 2023, The Framework for Assessing Changes To Sea-Level (FACTS) v1.0, Geoscientific Model Development 16, 7461–7489, doi:10.5194/gmd-16-7461-2023.',
    '**Ground:** Pronk, M., et al. 2024, DeltaDTM: a global coastal digital terrain model, Scientific Data 11, 273, doi:10.1038/s41597-024-03091-9; data doi:10.4121/21997565, CC BY 4.0.',
    '**Mean sea surface:** Andersen, O. B., and Nilsson, B. 2025, DTU25MSS, DTU Space, doi:10.11583/DTU.29412275, CC BY 4.0.',
    '**Geoid:** EGM2008, US National Geospatial-Intelligence Agency, public domain, read from PROJ’s grid; Pavlis, N. K., et al. 2012, Journal of Geophysical Research: Solid Earth 117, B04406, doi:10.1029/2011JB008916.',
    '**Tide gauge records:** Permanent Service for Mean Sea Level (PSMSL), 2026, Tide Gauge Data, retrieved 2026-12-10 from psmsl.org; Holgate, S. J., et al. 2013, Journal of Coastal Research 29(3), 493–504, doi:10.2112/JCOASTRES-D-12-00175.1. The eight gauges’ records were supplied to PSMSL by NAMRIA’s Hydrography Department.',
    '**Hospitals:** Department of Health — National Health Facility Registry, September 2026 snapshot, read through PhilFacilities; positions from the National Housing Authority. The positions’ licence is not established.',
    '**Study areas:** Surigao’s inside Surigao City’s bounds in geoBoundaries’ PHL ADM3 (gbOpen, CC BY 3.0 IGO). The study areas, diagrams, manual and scripts are the Fieldwork project’s, CC0 1.0.',
    '**Satellite:** contains modified Copernicus Sentinel data 2025, processed by ESA: Sentinel-2B Level-2A, scene S2B_51PTS_20250106_0_L2A, read from Earth Search by Element 84, on Amazon Web Services’ open data, under the Sentinel data legal notice its catalog record names: free, full and open.',
    '**Photo:** the tide gauge at Palm Cove, Kerry Raymond, CC BY 4.0, via Wikimedia Commons.')]];
// THE EXPLORE STOPS: a note each, with its diagram, in the write-up's sections as the genomics example's are.
const EXPLORE=[
  {section:'Methods',fn:'rationale',file:'docs/story-nine-questions.svg',
    text:p('**1. One question, nine workflows.**','“Which hospitals will the sea reach?” sounds like one question. It is nine, each small enough to check: which gauge applies, how much it rises, which hospitals stand below it, what the gauges’ records say about the baseline, where the ground is low at Manila and at Surigao, whether the gauges agree with AR6, how the rise grows, decade by decade, to 2150, and where a satellite sees water near the hospitals today.','Every workflow reads the same files, so every answer stands on the same evidence. Open any of them in this project to look at, or run again, each step.'),
    alt:'Nine numbered boxes, one for each workflow, each with its question and its answer: 1, all 75 hospitals take Manila’s gauge, 1.3 to 12.0 km away; 2, 1,124 mm by 2100, 520 mm of it the land; 3, 6 of 75 below the level, 17 too close to call; 4, the baseline shift is 29 mm at Manila and 8 at Surigao; 5, the level is 2.08 m above the geoid at Manila; 6, 1.74 m at Surigao, whose 4 hospitals stand higher; 7, the gauges show 10.86 mm a year, AR6 5.79; 8, by 2100 the scenarios span 932 to 1,329 mm; 9, the satellite sees open water within 500 m of 44 of the 75 hospitals, and more than a tenth of the circle at 3.',
    caption:'One question about hospitals and the sea, broken into nine workflows that read the same files.'},
  // WHAT A TIDE GAUGE LOOKS LIKE (the practitioner, 2026-12-15: "Can we look for a picture or tide gauge?"; download
  // agreed the same day). Kerry Raymond's photo, CC BY 4.0, from Wikimedia Commons, rotated upright, resized to 800 px wide
  // and its EXIF (with a GPS position) removed; kept in docs/photos/ apart from the CC0 files.
  {section:'Methods',fn:'method',file:'docs/photos/palm-cove-tide-gauge.jpg',
    text:p('**2. What a tide gauge is.**','A tide gauge measures the height of the sea at one place, many times an hour, for years. This one stands on the jetty at Palm Cove, in Queensland: the sensor at the end of the arm measures the distance down to the water. Averaged over a year, a gauge’s readings give its local mean sea level. Its record over decades is what a projection is measured from. Manila’s gauge, at South Harbor, does the same work.'),
    alt:'A grey metal hut on a frame at the end of a jetty, above a grey sea under cloud. An arm reaches out from the hut over the water, with a cone-shaped sensor at its end pointing down. A danger sign is on the hut.',
    caption:'A tide gauge on the jetty at Palm Cove, Queensland, in 2018: the sensor on the arm measures the distance down to the sea. Photo: Kerry Raymond, CC BY 4.0, via Wikimedia Commons.'},
  // THE WRITE-UP'S DIAGRAM OF HEIGHTS, AT THE STORY'S WIDTH (the practitioner, 2026-12-15: "We also should include our
  // diagram about tide gauges which are in the notes"): the Introduction note's words, drawn 400 px wide.
  {section:'Methods',fn:'method',file:'docs/story-heights-on-a-coast.svg',
    text:p('**3. Heights on a low coast.**','A projected rise is a change in the sea’s level at a tide gauge. Saying which ground it would reach needs the height of the ground and the height of the local sea measured from the same surface, and open terrain models measure from a geoid, not from the local sea.'),
    alt:'A cross-section of a low coast, not to scale. From the top: the sea projected for 2100; local mean sea level over 1995 to 2014, the AR6 baseline; the geoid, where the sea would rest under gravity alone; and the WGS84 ellipsoid. A tide gauge stands in the water, the offset from the geoid up to local mean sea beside it. A place on land has H, its height above the geoid, which terrain models give; its height above local sea is H less the offset. The place is above today’s sea and below the projected one.',
    caption:'Heights and the surfaces they are measured from. A terrain model gives H above the geoid; a projection is a rise above local mean sea level; comparing them needs the offset between the two. Not to scale.'},
  {section:'Methods',fn:'method',file:'docs/story-one-ruler.svg',
    text:p('**4. One ruler at Manila’s gauge.**','“Above sea level” sounds simple, but heights are measured from different surfaces. Read the ruler from the bottom up. The geoid is where the sea would rest under gravity alone; DeltaDTM measures the ground from it. The average sea of 1993–2012 stands 0.93 m above it at the gauge. The gauge’s own record lifts that by 29 mm to the average of 1995–2014, the baseline AR6 measures from. AR6’s median rise adds 1.12 m, to 2.08 m.','The lowest hospital’s ground, 1.60 m, is below the 2100 line, and above today’s average sea.'),
    alt:'A vertical ruler of heights above the geoid at Manila’s gauge, in metres: the geoid at 0; the average sea of 1993–2012 at 0.93; the AR6 baseline of 1995–2014 at 0.96; and the sea projected for 2100 at 2.08, the rise shaded between them. A dot marks the lowest hospital’s ground at 1.60, below the 2100 line.',
    caption:'Every height at Manila’s gauge on one ruler: a height compares with another only once both are measured from the same surface.'},
  {section:'Results',fn:'finding',file:'docs/story-near-the-line.svg',
    text:p('**5. The hospitals near the line.**','Each dot is one of Manila’s hospitals, placed by how far its ground stands above or below the 2100 level. Six are below it. The shaded band is DeltaDTM’s typical error, 0.45 m either side of the line: 17 hospitals fall inside it, and the data cannot say which side of the line they are truly on.','Most hospitals are far from the line: 51 stand more than a metre above it, up to 27.9 m. The question that matters is about the few near it, and for those the ground should be surveyed, not read from a satellite.'),
    alt:'A dot plot of Manila’s 75 hospitals by their ground less the 2100 level, from minus 0.6 to plus 1.0 m. Six filled dots are below zero. A shaded band from minus 0.45 to plus 0.45 m holds 17 hospitals. 51 more stand higher than plus 1.0 m and are not drawn.',
    caption:'Six hospitals stand below the 2100 level, and 17 within the ground’s typical error of it.'},
  {section:'Methods',fn:'method',file:'docs/story-how-the-level-is-built.svg',
    text:p('**6. Under the hood: how the 2100 level is built.**','No height in this story is typed in. Two Sample raster steps read the average sea and the geoid at the gauge. An Apply ruleset step then computes, rule by rule, the sea above the geoid, the shift to the AR6 baseline, and the level for 2100, each rule reading what the one before it gave; its SQL shows the same arithmetic as a query. Contour lines and Clip raster draw the ground below the level.','Open the fifth workflow and select any step to see what it read, what it gave, and its receipt.'),
    alt:'Six boxes from top to bottom. Sample raster reads DTU25MSS at the gauge, 43.937 m, and EGM2008, 43.009 m, above the ellipsoid. Apply ruleset takes one from the other, 0.928 m, adds the shift to 1995–2014 from the gauge’s record, 0.029 m, and AR6’s median rise, 1.124 m, giving 2.081 m. Contour lines and Clip raster draw the ground below it.',
    caption:'The 2100 level at Manila’s gauge, built step by step from three published sources.'},
  // WHAT SENTINEL-2 IS, AND HOW ITS FILES ARE FOUND AND READ (the practitioner, 2026-12-25: "We have to explain what
  // Sentinel 2a satellite and its data are. And in Explore, we also need to describe the process for downloading satellite
  // data or what makes sense as an exploration flow."). The scene is Sentinel-2B's: the two satellites are a pair.
  {section:'Methods',fn:'source',file:'docs/story-what-sentinel-2-sees.svg',
    text:p('**7. What Sentinel-2 sees.**','Sentinel-2 is a pair of European satellites, Sentinel-2A and Sentinel-2B, of the Copernicus programme, run by the European Space Agency. They fly the same orbit on opposite sides of the Earth, so between them they pass over the same place every five days at the equator, more often further north and south. Each photographs a strip 290 km wide, in 13 bands of light from blue to shortwave infrared, in cells of 10, 20 or 60 m.','The files are cut into tiles of about 110 km in the UTM grid: Manila is on tile 51PTS, in zone 51 north, so its cells are 20 m squares in metres east and north, not degrees. Level-2A is the surface reflectance: the share of the light reaching the ground that the ground sends back, with the atmosphere taken out. In band 11, at 1.61 µm, water sends back almost none, so open water is the darkest thing in the picture.'),
    alt:'A diagram, not to scale. At the top, two satellites, 2A and 2B, on one orbit on opposite sides of the Earth. Below, a strip of ground 290 km wide under one of them, divided into square tiles of 110 km; one tile, 51PTS, holds Manila. Below that, a row of 13 bands from blue to shortwave infrared, band 11 marked at 1.61 µm, 20 m cells. At the bottom, two bars for band 11: water reflects almost nothing, land a tenth or more.',
    caption:'Sentinel-2 is two satellites on one orbit. Each scene is cut into tiles in the UTM grid, and in band 11 open water is the darkest thing seen.'},
  {section:'Methods',fn:'method',file:'docs/story-finding-the-files.svg',
    text:p('**8. How the satellite files are found and read.**','Nothing is downloaded whole. Find satellite products turns a question into a product: here, the topic Flooding and surface water offers Sentinel-2 Level-2A on Earth Search, which needs no account. Search a satellite catalog asks Earth Search which scenes cover the study area on the dates given, and lists them with their files. Raster input then reads only the part of band 11’s file over the study area, by asking for those bytes: about 5.6 MB of a 54.9 MB file.','To explore further, widen the dates in Search a satellite catalog: every scene over the area is listed, and each can be read the same way. A cloudy scene shows cloud, not water, so a clear scene is chosen before reading. This one was the clearest of January to April 2025.'),
    alt:'Four boxes from top to bottom, joined by arrows. Find satellite products: a question becomes a product, Sentinel-2 L2A on Earth Search, no account. Search a satellite catalog: the study area and a date give one scene, S2B_51PTS_20250106_0_L2A, and its files; nothing is downloaded. Raster input: only the window over Manila is read from band 11, about 5.6 MB of 54.9 MB. Clip raster and Sample a raster: the water cells and the water near each hospital.',
    caption:'From a question to the cells over Manila: a product, a catalog search, and a read of only the window needed.'},
  {section:'Discussion',fn:'limitation',file:'docs/story-what-this-does-not-say.svg',
    text:p('**9. What this does not say.**','Four limits to keep in mind whenever a sea-level projection is read for a place. It is not a flood map: no tide, surge, drain, pump or seawall is counted. One gauge stands for the whole city, up to 12 km away. The ground is known to about 0.45 m, and 17 hospitals stand within that of the line. And AR6 takes the land’s sinking as steady, while the gauges show Manila sinking faster.','No hospital is said here to lie below a projected sea level. The six are where to look first.'),
    alt:'Four cards: Not a flood map, two numbers at each hospital with no tide, surge, drain, pump or seawall; One gauge for the whole city, up to 12 km away; The ground is known to plus or minus 0.45 m, with 17 hospitals within it of the line; The land’s sinking, assumed steady, while the gauges show Manila sinking against Surigao twice as fast as AR6 assumes.',
    caption:'Four limits for reading a sea-level projection at a place.'}];
const exploreNote=({section,fn,file,text,alt,caption})=>[
  {click:`.notes-part [data-add-note="${section}"]`,view:'notes',label:'note'},
  {fill:'note-text',label:'The note',value:text},
  {choose:'note-function',label:'Function',value:fn},
  {click:'[data-note-tab="image"]',label:'Image'},
  {file:'note-image-file',label:'Picture: PNG, JPEG, WebP or SVG',path:file},
  {fill:'note-image-alt',label:'Alt text: what the picture shows',value:alt},
  {fill:'note-image-caption',label:'Caption: what a reader is to take from it',value:caption},
  {click:'#note-save',label:'Add note'}];
// THE STORY MAP'S OWN PARTS, written in it, and its Explore stops chosen there.
const storyMap=()=>[
  {note:'The story map is written last: its parts, then the notes a reader explores after the chapters. First add those notes in Notes, each with its diagram from this repository.'},
  ...EXPLORE.flatMap(exploreNote),
  {note:'Open the story map from Notes and write its parts: the subtitle, the introduction, the conclusion, about the data and methods, and the sources.'},
  {click:'[data-publication-open="story-map"]',view:'notes',label:'Story map'},
  ...STORY_PARTS.flatMap(([key,label,value])=>[
    {click:`[data-pub-write="${key}"]`,label:`Write ${label.split(' · ')[0].toLowerCase()}`},
    {fill:'pub-text',label,value},
    {click:'[data-pub-save]',label:'Save'}]),
  {note:'Then choose the notes for Explore, in order.'},
  ...EXPLORE.map(n=>({choose:'story-explore-add',label:'Add a note to Explore',option:n.text.split('\n\n')[0]})),
  {see:'the story map whole: its subtitle, introduction, seven chapters, Explore with nine notes, the photo and the diagrams, the conclusion and the sources',within:'#publication-view',check:'What this does not say'},
  {click:'[data-publication-back]',label:'Back to Notes'}];
const workflows=[];

// 1. WHICH GAUGE, AND HOW FAR: each facility's nearest gauge, by Measure distance, and the distance.
workflows.push({name:'Which tide gauge’s projection applies to each facility, and how far is it?',steps:[
  ...steps.newProject(),
  ...steps.name('Which tide gauge’s projection applies to each facility, and how far is it?'),
  {note:'A published sea-level projection is for a tide gauge, not for every place. Before reading one for a facility, find which gauge it is nearest and how far away that is.'},
  ...steps.area('area'),
  {note:'The hospitals in the box that the Department of Health’s National Health Facility Registry lists, placed where the National Housing Authority’s copy of the registry puts them.'},
  ...steps.hospitals('facilities','manila','Registry hospitals, Manila'),
  {note:'The eight Philippine tide gauges the projections cover.'},
  ...steps.points('sites','data/ar6-projection-sites.geojson','AR6 projection sites'),
  {note:'Find each facility’s nearest gauge and how far it is. Every one of the eight has projections.'},
  ...steps.nearest('nearest',{points:'facilities',sites:'sites'}),
  {add:'map_output',as:'map'},
  {connect:{from:'area',to:'map',port:'area'}},
  {connect:{from:'facilities',to:'map',port:'points'}},
  {select:'map'},
  {click:'#add-point-input',label:'Add point input'},
  {connect:{from:'sites',to:'map',port:'points_2'}},
  {select:'map'},
  {fill:'map-label',label:'Label',value:'Hospitals and gauges'},
  {add:'table_output',as:'table'},
  {connect:{from:'nearest',to:'table',port:'table'}},
  {run:true},
  {see:'every facility’s nearest gauge, Manila’s, 145, with its distance in kilometres',check:'145'},
  // MANILA ENLARGED (the practitioner, 2026-12-14: "Manila and faciltities need to be in a zoom in inset"): the map spans
  // the eight gauges, so the 75 hospitals crowd one corner; a focus inset holds the study area beside the whole.
  {note:'The map spans the eight gauges, so Manila’s hospitals crowd together. Enlarge Manila in an inset beside the whole.'},
  {select:'map'},
  {click:'#configure-step',label:'Configure…',opens:'Map'},
  {click:'[data-inset-from-area]',label:'Centre the inset on the study area',dialog:'Map'},
  {choose:'map-inset-size',label:'Its size',value:'half',shown:'Half the figure’s width',dialog:'Map'},
  {click:'#config-apply',label:'Apply',dialog:'Map'},
  {run:true},
  ...chapter('map','Manila and its tide gauges',CHAPTERS.gauges)]});

// 2. HOW MUCH: the projections narrowed to one scenario, family, year and quantile, and the rise brought beside each
// facility, matched on its nearest gauge.
workflows.push({name:'How much is sea level projected to rise at each facility’s gauge by 2100?',steps:[
  ...steps.newWorkflow(),
  ...steps.name('How much is sea level projected to rise at each facility’s gauge by 2100?'),
  {note:'The same hospitals, gauges and projections. Then one projection for each gauge, so it can be brought beside each hospital.'},
  ...steps.hospitals('facilities','manila','Registry hospitals, Manila'),
  ...steps.points('sites','data/ar6-projection-sites.geojson','AR6 projection sites'),
  ...steps.nearest('nearest',{points:'facilities',sites:'sites'}),
  {note:'The projections, in millimetres above the 1995–2014 average.'},
  ...steps.projections('projections'),
  {note:'Declare what the projections are: the AR6 dataset, its baseline, its unit and the three citations its licence asks for. A published ruleset holds them.'},
  ...steps.contract('extract','projections'),
  {note:'Narrow the projections to one of each: a middle-of-the-road scenario, SSP2-4.5; the rise relative to the land, which counts the land’s own sinking; 2100; and the middle of the likely range. Each is a choice you state; the file holds the others.'},
  ...steps.keep('scenario','extract','scenario','ssp245','Only SSP2-4.5, a middle scenario'),
  ...steps.keep('family','scenario','family','with_vlm','Only the rise with the land’s own motion'),
  ...steps.keep('year','family','year','2100','Only 2100'),
  ...steps.keep('median','year','quantile','0.5','Only the median'),
  {note:'Bring each gauge’s rise beside each facility, matched on the gauge: Measure distance names it nearest_site_id, the projections site_id.'},
  {add:'relate_table',as:'rise'},
  {connect:{from:'nearest',to:'rise',port:'records'}},
  {connect:{from:'median',to:'rise',port:'related'}},
  {select:'rise'},
  {click:'#configure-step',label:'Configure…',opens:RELATE},
  {choose:'relate-on',label:'Matched on, in the first table',value:'nearest_site_id',dialog:RELATE},
  {choose:'relate-right-on',label:'The same, in the second table',value:'site_id',dialog:RELATE},
  {choose:'relate-bring',label:'Bring across',value:'value_mm',dialog:RELATE},
  {click:'#config-apply',label:'Apply',dialog:RELATE},
  ...labelled('relate-label','Projected rise at each facility’s gauge'),
  {add:'table_output',as:'table'},
  {connect:{from:'rise',to:'table',port:'table'}},
  {select:'table'},{fill:'table-label',label:'Label',value:'Each hospital and the rise at its gauge'},
  {run:true},
  {see:'each facility, its gauge, its distance, and the rise there: 1,124 mm by 2100 under SSP2-4.5, the middle projection, with vertical land motion',check:'1124'},
  ...chapter('table','How much the sea will rise',CHAPTERS.rise),
  // THE DIAGRAM, AS A NOTE OF THE PROJECT: why a rise at a gauge is not a flood map, in the Introduction of the write-up.
  {note:'In Notes, add a note to the Introduction saying why a rise at a gauge does not say which ground would flood, with the vertical-datum diagram from this repository.'},
  {click:'.notes-part [data-add-note="Introduction"]',view:'notes',label:'note'},
  {fill:'note-text',label:'The note',value:'A projected rise is a change in the sea’s level at a tide gauge. Saying which ground it would reach needs the height of the ground and the height of the local sea measured from the same surface, and open terrain models measure from a geoid, not from the local sea.'},
  {click:'[data-note-tab="image"]',label:'Image'},
  {file:'note-image-file',label:'Picture: PNG, JPEG, WebP or SVG',path:'docs/vertical-datums.svg'},
  {fill:'note-image-alt',label:'Alt text: what the picture shows',value:'A cross-section of a low coast, not to scale. From the bottom: the WGS84 ellipsoid; the geoid; local mean sea level over 1995–2014, the AR6 baseline, above the geoid by an offset; and a projected sea level above that. On land, bare ground and the surface with roofs and trees.'},
  {fill:'note-image-caption',label:'Caption: what a reader is to take from it',value:'Heights and the surfaces they are measured from. A terrain model gives H above the geoid; a projection is a rise above local mean sea level; comparing them needs the offset between the two. Not to scale.'},
  {click:'#note-save',label:'Add note'},
  {see:'the diagram above the note, with its caption',within:'.notes-part[data-section="Introduction"]',check:'Heights and the surfaces they are measured from'},
  {note:'Then the write-up as it would be submitted: what was asked, the sources and methods, what was found, and what it does not say. Each work is cited through the note’s citation builder and numbered in References.'},
  ...WRITE_UP.flatMap(writeNote),
  {see:'twenty authored notes across the four parts, the diagram among them, and References listing the works cited',within:'.notes-part[data-section="References"]',check:'Kopp'}]});


// 3. WHICH FACILITIES: the ground under each facility, the sea level it is measured against, and the rise, all in one
// frame. DeltaDTM is bare ground above EGM2008; DTU25MSS the 1993-2012 sea surface above the ellipsoid; EGM2008 the geoid,
// read where PROJ publishes it. At the gauge, sea surface minus geoid puts the sea in DeltaDTM's frame.
workflows.push({name:'Which facilities stand on ground below the sea level projected for 2100?',steps:[
  ...steps.newWorkflow(),
  ...steps.name('Which facilities stand on ground below the sea level projected for 2100?'),
  {note:'Three heights, measured from one surface: the ground under each facility, the sea it is set against, and the projected rise. This is a comparison of numbers, not a flood model: no seawall, drain, pump or connection to the sea is in it.'},
  ...steps.area('area'),
  ...steps.hospitals('facilities','manila','Registry hospitals, Manila'),
  ...steps.points('sites','data/ar6-projection-sites.geojson','AR6 projection sites'),
  {note:'The geoid, EGM2008, read where PROJ publishes it: only the window around the study area is fetched. Its values sit at grid nodes, and it says so.'},
  ...rasterFrom('egm','area',{url:'https://cdn.proj.org/us_nga_egm08_25.tif',about:SOURCES.egm,getIt:GET_IT.egm,label:'Geoid heights, EGM2008'}),
  {note:'The mean sea surface of 1993–2012, DTU25MSS, from the subset in this repository: DTU’s server lets no browser read the whole file in parts. Download the whole file from DTU instead and choose it here, if you prefer.'},
  ...rasterFrom('mss','area',{path:'data/dtu25mss-manila.tif',about:SOURCES.mss('data/dtu25mss-manila.tif'),getIt:GET_IT.mss,label:'Mean sea surface, DTU25MSS'}),
  {note:'The ground, DeltaDTM, from the subset in this repository: bare ground above EGM2008, about 30 m cells, a mean absolute error of 0.45 m. A value of 30 is its ceiling, above its range.'},
  ...rasterFrom('ground','area',{path:'data/deltadtm-manila.tif',about:SOURCES.ground('data/deltadtm-manila.tif',['N14E120','N14E121']),getIt:GET_IT.ground(['N14E120','N14E121']),label:'Ground heights, DeltaDTM'}),
  {note:'At the gauges: the geoid and the sea surface, each read between the four nearest cells, as PROJ reads a geoid.'},
  ...sampleAt('gaugeGeoid',{points:'sites',raster:'egm',attribute:'egm2008_m',unit:'metres above the WGS84 ellipsoid',bilinear:true,label:'Geoid height at each gauge'}),
  ...sampleAt('gaugeSea',{points:'gaugeGeoid',raster:'mss',attribute:'mss_m',unit:'metres above the WGS84 ellipsoid, 1993–2012',bilinear:true,label:'Sea surface at each gauge'}),
  {note:'At the facilities: the ground, the cell containing each.'},
  ...sampleAt('facilityGround',{points:'facilities',raster:'ground',attribute:'ground_m',unit:'metres above EGM2008',label:'Ground height at each facility'}),
  {note:'Each facility’s nearest gauge, carrying the gauge’s geoid and sea surface, and the facility’s ground.'},
  {add:'measure_distance',as:'nearest'},
  {connect:{from:'facilityGround',to:'nearest',port:'points'}},
  {connect:{from:'gaugeSea',to:'nearest',port:'candidates'}},
  {note:'Show the distances in a table and run, so the rules can read their columns.'},
  {add:'table_output',as:'table'},
  {connect:{from:'nearest',to:'table',port:'table'}},
  {run:true},
  {note:'The arithmetic, written as rules. The sea surface above the geoid at the gauge is local sea level in the ground’s frame; the gauge’s own record puts 1995–2014, the AR6 baseline, 0.029 m above 1993–2012, as the fourth workflow works out from it.'},
  {add:'apply_ruleset',as:'height'},{select:'height'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'authored',shown:'Write rules for this step',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  {connect:{from:'nearest',to:'height',port:'subjects'}},
  {select:'height'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {fill:'[aria-label="Unit for point_ground_m"]',label:'Unit for point_ground_m',value:'metres',dialog:RULES},
  {fill:'[aria-label="Unit for nearest_egm2008_m"]',label:'Unit for nearest_egm2008_m',value:'metres',dialog:RULES},
  {fill:'[aria-label="Unit for nearest_mss_m"]',label:'Unit for nearest_mss_m',value:'metres',dialog:RULES},
  ...computedEvery(0,'sea_above_geoid_m',{column:'nearest_mss_m'},'minus',{column:'nearest_egm2008_m'},'metres'),
  ...computedEvery(1,'above_1993_2012_m',{column:'point_ground_m'},'minus',{computed:'sea_above_geoid_m'},'metres'),
  ...computedEvery(2,'elevation_m',{computed:'above_1993_2012_m'},'minus',0.02935,'metres'),
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','Ground above the AR6 baseline'),
  {note:'The projected rise at each facility’s gauge, as in the second workflow.'},
  ...steps.projections('projections'),
  ...steps.contract('extract','projections'),
  ...steps.keep('scenario','extract','scenario','ssp245','Only SSP2-4.5, a middle scenario'),
  ...steps.keep('family','scenario','family','with_vlm','Only the rise with the land’s own motion'),
  ...steps.keep('year','family','year','2100','Only 2100'),
  ...steps.keep('median','year','quantile','0.5','Only the median'),
  {add:'relate_table',as:'rise'},
  {connect:{from:'height',to:'rise',port:'records'}},
  {connect:{from:'median',to:'rise',port:'related'}},
  {select:'rise'},
  {click:'#configure-step',label:'Configure…',opens:RELATE},
  {choose:'relate-on',label:'Matched on, in the first table',value:'nearest_site_id',dialog:RELATE},
  {choose:'relate-right-on',label:'The same, in the second table',value:'site_id',dialog:RELATE},
  {choose:'relate-bring',label:'Bring across',value:'value_mm',dialog:RELATE},
  {click:'#config-apply',label:'Apply',dialog:RELATE},
  ...labelled('relate-label','Projected rise at each facility’s gauge'),
  {note:'The comparison, a published ruleset: the rise against the ground above the baseline. Equal counts as reaching; a missing value is Unknown.'},
  {add:'apply_ruleset',as:'compare'},{select:'compare'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'urn:fieldwork:ruleset:compare-level-to-elevation@1.0.0',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','Does the 2100 rise reach the ground?'),
  {connect:{from:'rise',to:'compare',port:'records'}},
  {connect:{from:'compare',to:'table',port:'table'}},
  {run:true},
  {see:'each facility with its ground above the AR6 baseline, the rise at its gauge, its margin and Reaches or StaysBelow',check:'Reaches'},
  // HOW MANY, BESIDE WHICH (the practitioner, 2026-12-14: "we need a bar chart that shows how many facilities will be
  // under 2100 level in addition to the map. The map is hard to interpret without context cues."): the facilities
  // counted by what the comparison concluded, each one row, and drawn as bars.
  {note:'Count the facilities by what the comparison concluded: the 2100 rise reaches the ground, stays below it, or cannot be told.'},
  {add:'group_table',as:'counted'},
  {connect:{from:'compare',to:'counted',port:'records'}},
  {select:'counted'},
  {click:'#configure-step',label:'Configure…',opens:'Total within groups'},
  {tick:'group-keep',label:'Key columns to keep',values:['level'],dialog:'Total within groups'},
  {choose:'group-aggregate',label:'Aggregate',value:'count',shown:'Count rows',dialog:'Total within groups'},
  {click:'#config-apply',label:'Apply',dialog:'Total within groups'},
  ...labelled('group-label','Facilities by whether the 2100 rise reaches them'),
  {add:'chart_output',as:'bars'},{connect:{from:'counted',to:'bars',port:'records'}},{select:'bars'},
  {fill:'chart-label',label:'Label',value:'How many facilities the 2100 rise reaches'},
  {click:'#configure-step',label:'Configure…',opens:'Chart'},
  {fill:'chart-title',label:'Chart title',value:'Registry hospitals, Manila, by whether the 2100 sea level reaches their ground',dialog:'Chart'},
  {fill:'chart-x-axis',label:'Horizontal axis label',value:'The projected 2100 rise, SSP2-4.5 median, with the land’s own motion',dialog:'Chart'},
  {fill:'chart-source-note',label:'Source / method note',value:'Ground: DeltaDTM v1.1 at each hospital. Sea: DTU25MSS above EGM2008 at the nearest gauge, shifted to 1995–2014. Rise: IPCC AR6, nearest gauge. A comparison of numbers, not a flood model.',dialog:'Chart'},
  {click:'#config-apply',label:'Apply',dialog:'Chart'},
  {note:'Put each hospital back on the map, from the longitude and latitude its row carries, with what the comparison concluded for it.'},
  {add:'point_input',as:'judged'},
  {connect:{from:'compare',to:'judged',port:'records'}},
  {fill:'source-label',label:'Label',value:'Hospitals, by whether the 2100 rise reaches them'},
  {click:'[data-label-form="source-label"] button',label:'Apply label'},
  {run:true},
  {select:'judged'},
  {click:'#configure-step',label:'Configure…',opens:'Point data'},
  {choose:'from-table-x',label:'x (longitude)',value:'point_longitude',dialog:'Point data'},
  {choose:'from-table-y',label:'y (latitude)',value:'point_latitude',dialog:'Point data'},
  {choose:'from-table-id',label:'Record ID',value:'point_id',dialog:'Point data'},
  {choose:'from-table-name',label:'Label',value:'point_name',dialog:'Point data'},
  {click:'#config-apply',label:'Apply',dialog:'Point data'},
  {add:'map_output',as:'where'},
  {connect:{from:'area',to:'where',port:'area'}},
  {connect:{from:'judged',to:'where',port:'points'}},
  {select:'where'},
  {fill:'map-label',label:'Label',value:'Where the 2100 rise reaches the ground'},
  {run:true},
  {select:'where'},
  {click:'#configure-step',label:'Configure…',opens:'Map'},
  {choose:'[data-pin-class]',label:'Pin class for Hospitals, by whether the 2100 rise reaches them',value:'level',dialog:'Map'},
  {click:'#config-apply',label:'Apply',dialog:'Map'},
  {run:true},
  {see:'a bar for each conclusion, its height the number of hospitals, and on the map each hospital coloured by it',check:'Reaches'},
  ...chapter('where','Which hospitals the rise reaches',CHAPTERS.reach)]});

// 4. WHAT EACH GAUGE'S RECORD SAYS ABOUT THE AR6 BASELINE (2026-12-10). AR6 measures a rise from the 1995–2014 mean;
// DTU25MSS, the sea surface the ground is set against, is the 1993–2012 mean. The two windows share 1995–2012, so the
// shift between them is the gauge's 2013 and 2014 less its 1993 and 1994, over 20. Where one of the four years has no
// value the shift is not established there: the practitioner, "No years in a tide gauge is itself a finding".
// PSMSL'S RECORDS, FETCHED FROM THIS REPOSITORY'S COPY (the practitioner, 2026-12-12: "Lets keep a copy in of PSMSL in
// the repo for fetching and cite"): the eight annual files as PSMSL publishes them, in one zip, which Tabular data reads
// as PSMSL's bundle. PSMSL asks to be cited; the README does. The project file keeps none of the rows, as for any
// fetched table, so a worked example opened on a new device fetches them and runs.
const TABLE='Tabular data';
const gaugeRecords=as=>[
  {add:'table_input',as},{select:as},
  ...labelled('table-label','Annual means'),
  {click:'#configure-step',label:'Configure…',opens:TABLE},
  {click:'#table-tab-remote',label:'From an address',dialog:TABLE},
  {fill:'table-url',label:'URL of a CSV, Stata file or zip',value:RAW+'psmsl-annual-philippine-gauges.zip',dialog:TABLE},
  {click:'#table-fetch',label:'Fetch',dialog:TABLE},
  {source:GET_IT.psmsl},
  {choose:'table-shape',label:'Shape of the file',value:'long',shown:'Long',dialog:TABLE},
  {choose:'table-value',label:'Value column',value:'msl_mm',dialog:TABLE},
  {tick:'table-keys',label:'Key columns',values:['psmsl_id','year'],dialog:TABLE},
  {fill:'table-unit',label:'Unit of the value',value:'millimetre',dialog:TABLE},
  {click:'#table-dialog #config-apply',label:'Apply',dialog:TABLE}];
const bring=(as,{records,related,as:named,label})=>[
  {add:'relate_table',as},
  {connect:{from:records,to:as,port:'records'}},
  {connect:{from:related,to:as,port:'related'}},
  {select:as},
  {click:'#configure-step',label:'Configure…',opens:RELATE},
  {choose:'relate-on',label:'Matched on, in the first table',value:'psmsl_id',dialog:RELATE},
  {choose:'relate-right-on',label:'The same, in the second table',value:'psmsl_id',dialog:RELATE},
  {choose:'relate-bring',label:'Bring across',value:'msl_mm',dialog:RELATE},
  {fill:'relate-bring-as',label:'Bring it in as',value:named,dialog:RELATE},
  {click:'#config-apply',label:'Apply',dialog:RELATE},
  ...labelled('relate-label',label)];
// THE SHIFT AT EACH GAUGE, from the records, in the fourth workflow.
const shiftSteps=()=>[
  {note:'The four years, each on its own.'},
  ...steps.keep('y1993','records','year','1993','Each gauge’s 1993 mean'),
  ...steps.keep('y1994','records','year','1994','Each gauge’s 1994 mean'),
  ...steps.keep('y2013','records','year','2013','Each gauge’s 2013 mean'),
  ...steps.keep('y2014','records','year','2014','Each gauge’s 2014 mean'),
  {note:'Side by side, one row per gauge: 1993’s value stays msl_mm, and the others are brought beside it, matched on the gauge.'},
  ...bring('with1994',{records:'y1993',related:'y1994',as:'msl_1994',label:'1993 and 1994, side by side'}),
  ...bring('with2013',{records:'with1994',related:'y2013',as:'msl_2013',label:'1993, 1994 and 2013, side by side'}),
  ...bring('with2014',{records:'with2013',related:'y2014',as:'msl_2014',label:'The four years, side by side'}),
  {note:'Show them in a table and run. Jolo’s record ends in 1994, so it has no row for 2013 or 2014, and the run stops to ask what happens to it. Keep it with the value left empty: the gap stays in the table, and the years stay numbers for the rules after.'},
  {add:'table_output',as:'table'},
  {connect:{from:'with2014',to:'table',port:'table'}},
  ...['with2013','with2014'].flatMap(as=>[
    {run:true,stops:'no row in the second'},
    {select:as},
    {click:'#configure-step',label:'Configure…',opens:RELATE},
    {click:'label:has([name="relate-decision"][value="empty"])',label:'Keep them with the value left empty',dialog:RELATE},
    {fill:'relate-join-reason',label:'Why (recorded in the evidence)',value:'The gauge’s PSMSL record has no row for that year: the gap is kept, not filled',dialog:RELATE},
    {click:'#config-apply',label:'Apply',dialog:RELATE}]),
  {run:true},
  {note:'The arithmetic, written as rules. A year with no value gives no shift, and the step says which gauges.'},
  {add:'apply_ruleset',as:'shift'},{select:'shift'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'authored',shown:'Write rules for this step',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  {connect:{from:'with2014',to:'shift',port:'subjects'}},
  {select:'shift'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  ...computedEvery(0,'later_mm',{column:'msl_2013'},'plus',{column:'msl_2014'},'millimetres'),
  ...computedEvery(1,'earlier_mm',{column:'msl_mm'},'plus',{column:'msl_1994'},'millimetres'),
  ...computedEvery(2,'difference_mm',{computed:'later_mm'},'minus',{computed:'earlier_mm'},'millimetres'),
  ...computedEvery(3,'shift_mm',{computed:'difference_mm'},'dividedBy',20,'millimetres'),
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','Shift to the AR6 baseline at each gauge'),
  {connect:{from:'shift',to:'table',port:'table'}},
  {run:true}];
workflows.push({name:'What does each tide gauge’s record say about the AR6 baseline?',steps:[
  ...steps.newWorkflow(),
  ...steps.name('What does each tide gauge’s record say about the AR6 baseline?'),
  {note:'AR6 measures a rise from the 1995–2014 mean sea level. The sea surface the ground is set against, DTU25MSS, is the 1993–2012 mean. Each gauge’s own record says how far apart the two are: the two windows share 1995–2012, so the difference is its 2013 and 2014 less its 1993 and 1994, over 20 years. Where one of those years has no value, the difference is not established at that gauge.'},
  {note:'The eight gauges’ annual means from PSMSL, fetched from this repository’s copy. Cite PSMSL when you use them.'},
  ...gaugeRecords('records'),
  ...shiftSteps(),
  {see:'one row per gauge: the shift at Manila, 145, is 29.35 mm and at Surigao, 1708, 8.05 mm; the other six have none, a year missing',check:'29.35'}]});

// 5. WHERE THE GROUND IS BELOW THE 2100 SEA LEVEL, AT MANILA AND SURIGAO (2026-12-10). The practitioner: "We should put
// both pathways in the Manila example - one is clip raster the other contour lines." The level at each gauge, in the
// ground's frame, is the sea surface above the geoid there, plus the gauge's own shift to the AR6 baseline, plus the
// projected rise. Only Manila and Surigao have every year the shift needs; at the other six the level is not
// established, so nothing is drawn there.
const CONTOUR='Contour lines',CLIP='Clip raster';
const city=(c,{name,gauge,area,unit,mss,ground,tiles})=>[
  {note:`${name}: its study area, the geoid read around it, and the two subsets in this repository.`},
  ...steps.area(`${c}Area`,area,unit),
  ...rasterFrom(`${c}Egm`,`${c}Area`,{url:'https://cdn.proj.org/us_nga_egm08_25.tif',about:SOURCES.egm,getIt:GET_IT.egm,label:`Geoid heights, EGM2008, ${name}`}),
  ...rasterFrom(`${c}Mss`,`${c}Area`,{path:mss,about:SOURCES.mss(mss),getIt:GET_IT.mss,label:`Mean sea surface, DTU25MSS, ${name}`}),
  ...rasterFrom(`${c}Ground`,`${c}Area`,{path:ground,about:SOURCES.ground(ground,tiles),getIt:GET_IT.ground(tiles),label:`Ground heights, DeltaDTM, ${name}`})];
// MANILA ONLY, FOR NOW (the practitioner, 2026-12-14: "let's focus on Manila, drop Surigao (we can pick it up later)").
const contours=(c,name)=>[
  // HEIGHTS TO READ IT BY (the practitioner, 2026-12-14: "The map is hard to interpret without context cues. Perhaps it
  // would be good to do contour lines also without hill shade but over basemap?"): the ground's own contours, a line
  // every 5 m and a heavier one every 10 m, drawn over the streets with the area below the level. A line each metre was
  // tried first (2026-12-14): DeltaDTM's 30 m cells drew 14,886 pieces over Manila, a solid mass.
  {note:`Contours of ${name}’s ground, a line every 5 m, every 10 m heavier, so the area below the level reads against the heights around it and the streets under it.`},
  {add:'contour_lines',as:`${c}Heights`},
  {connect:{from:`${c}Ground`,to:`${c}Heights`,port:'raster'}},
  {select:`${c}Heights`},
  {click:'#configure-step',label:'Configure…',opens:CONTOUR},
  {fill:'contour-interval',label:'Interval, in the raster\'s unit',value:'5',dialog:CONTOUR},
  {choose:'contour-major',label:'Major lines, thicker and labelled',value:'2',shown:'Every 2nd level',dialog:CONTOUR},
  {click:'#config-apply',label:'Apply',dialog:CONTOUR},
  ...labelled('contour-label',`${name}: the ground’s contours`),
  {connect:{from:`${c}Heights`,to:`${c}Map`,port:'lines'}},
];
const pathways=(c,{name,gauge},heights=false)=>[
  {note:`${name}’s level, its gauge’s row of the levels.`},
  ...steps.keep(`${c}Level`,'level','site_id',gauge,`${name}’s level`),
  {note:`The first pathway, Contour lines: the area where ${name}’s ground is below the level, as polygons, with its area.`},
  {add:'contour_lines',as:`${c}Below`},
  {connect:{from:`${c}Ground`,to:`${c}Below`,port:'raster'}},
  {connect:{from:`${c}Level`,to:`${c}Below`,port:'levels'}},
  {select:`${c}Below`},
  {click:'#configure-step',label:'Configure…',opens:CONTOUR},
  {choose:'contour-yields',label:'It gives',value:'below',shown:'The area below each level, as polygons',dialog:CONTOUR},
  {click:'#config-apply',label:'Apply',dialog:CONTOUR},
  ...labelled('contour-label',`${name}: the area below the level`),
  {note:`The second pathway, Clip raster: only the cells of ${name}’s ground below the level, inside the study area.`},
  {add:'clip_raster',as:`${c}Clip`},
  {connect:{from:`${c}Area`,to:`${c}Clip`,port:'area'}},
  {connect:{from:`${c}Ground`,to:`${c}Clip`,port:'raster'}},
  {connect:{from:`${c}Level`,to:`${c}Clip`,port:'levels'}},
  {select:`${c}Clip`},...labelled('clip-raster-label',`${name}: the ground’s cells below the level`),
  {add:'map_output',as:`${c}Map`},
  {connect:{from:`${c}Area`,to:`${c}Map`,port:'area'}},
  {connect:{from:'hospitals',to:`${c}Map`,port:'points'}},
  {connect:{from:`${c}Below`,to:`${c}Map`,port:'polygons'}},
  {connect:{from:`${c}Clip`,to:`${c}Map`,port:'raster'}},
  {select:`${c}Map`},
  {fill:'map-label',label:'Label',value:`${name}: ground below the 2100 level`},
  ...(heights?contours(c,name):[]),
  {note:`${name}’s ground itself: DeltaDTM’s heights, with relief, to read the level’s polygons against.`},
  {add:'map_output',as:`${c}Relief`},
  {connect:{from:`${c}Area`,to:`${c}Relief`,port:'area'}},
  {connect:{from:`${c}Ground`,to:`${c}Relief`,port:'raster'}},
  {select:`${c}Relief`},
  {fill:'map-label',label:'Label',value:`${name}: the ground’s heights`},
  {click:'#configure-step',label:'Configure\u2026',opens:'Map'},
  {choose:'raster-relief',label:'Relief',value:'under',shown:'Hillshade under the colours',dialog:'Map'},
  {click:'#map-config #config-apply',label:'Apply',dialog:'Map'}];
const configurePathways=(c,{name,gauge})=>[
  {select:`${c}Below`},
  {click:'#configure-step',label:'Configure…',opens:CONTOUR},
  {choose:'contour-level-column',label:`Levels from “${name}’s level”: its column`,value:'level_m',dialog:CONTOUR},
  {note:'Depth in bands: the area at least half a metre below the level, a metre, and so on, each shaded a darker blue.'},
  {fill:'contour-band-step',label:'Bands below each level, every',value:'0.5',dialog:CONTOUR},
  {click:'#config-apply',label:'Apply',dialog:CONTOUR},
  {select:`${c}Clip`},
  {click:'#configure-step',label:'Configure…',opens:CLIP},
  {choose:'clip-level-column',label:`Keep only the cells below the level in “${name}’s level”: its column`,value:'level_m',dialog:CLIP},
  {click:'#config-apply',label:'Apply',dialog:CLIP}];
const MANILA={name:'Manila',gauge:'145',area:'data/manila-study-area.geojson',unit:'Manila coastal study area',mss:'data/dtu25mss-manila.tif',ground:'data/deltadtm-manila.tif',tiles:['N14E120','N14E121']};
const SURIGAO={name:'Surigao',gauge:'1708',area:'data/surigao-study-area.geojson',unit:'Surigao coastal study area',mss:'data/dtu25mss-surigao.tif',ground:'data/deltadtm-surigao.tif',tiles:['N09E125']};
// A CITY TO A WORKFLOW (the practitioner, 2026-12-12: "We should also probably separate Manila and Surigao in that large
// workflow as two workflows. Too many widgets can be cognitive overload."). Together they held 42 steps. Each city's
// shift to the AR6 baseline is the fourth workflow's result, entered as a stated number, as the third workflow does; a
// computed result cannot be taken from another workflow, only an input.
// HOW MANY HOSPITALS, BESIDE THE MAP (the practitioner, 2026-12-14: the chart "Both" in the third workflow and beside
// the city's map, then "let's focus on Manila"): each hospital judged as the third workflow judges it, by the same
// published ruleset, so the two counts are one computation and must agree.
const hospitalsJudged=(c,{name},shiftMm)=>[
  {note:`Each of ${name}’s hospitals judged as in the third workflow: its ground, the sea surface above the geoid at its nearest gauge shifted to the AR6 baseline, and the 2100 rise there.`},
  ...sampleAt('hospitalGround',{points:'hospitals',raster:`${c}Ground`,attribute:'ground_m',unit:'metres above EGM2008',label:'Ground height at each hospital'}),
  {add:'measure_distance',as:'hospitalGauge'},
  {connect:{from:'hospitalGround',to:'hospitalGauge',port:'points'}},
  {connect:{from:'gaugeSea',to:'hospitalGauge',port:'candidates'}},
  {select:'hospitalGauge'},{fill:'distance-label',label:'Label',value:'Each hospital’s nearest gauge'},
  {add:'table_output',as:'hospitalTable'},
  {connect:{from:'hospitalGauge',to:'hospitalTable',port:'table'}},
  {run:true},
  {add:'apply_ruleset',as:'hospitalHeight'},{select:'hospitalHeight'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'authored',shown:'Write rules for this step',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  {connect:{from:'hospitalGauge',to:'hospitalHeight',port:'subjects'}},
  {select:'hospitalHeight'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {fill:'[aria-label="Unit for point_ground_m"]',label:'Unit for point_ground_m',value:'metres',dialog:RULES},
  {fill:'[aria-label="Unit for nearest_egm2008_m"]',label:'Unit for nearest_egm2008_m',value:'metres',dialog:RULES},
  {fill:'[aria-label="Unit for nearest_mss_m"]',label:'Unit for nearest_mss_m',value:'metres',dialog:RULES},
  ...computedEvery(0,'sea_above_geoid_m',{column:'nearest_mss_m'},'minus',{column:'nearest_egm2008_m'},'metres'),
  ...computedEvery(1,'above_1993_2012_m',{column:'point_ground_m'},'minus',{computed:'sea_above_geoid_m'},'metres'),
  ...computedEvery(2,'elevation_m',{computed:'above_1993_2012_m'},'minus',shiftMm/1000,'metres'),
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','Ground above the AR6 baseline'),
  {add:'relate_table',as:'hospitalRise'},
  {connect:{from:'hospitalHeight',to:'hospitalRise',port:'records'}},
  {connect:{from:'median',to:'hospitalRise',port:'related'}},
  {select:'hospitalRise'},
  {click:'#configure-step',label:'Configure…',opens:RELATE},
  {choose:'relate-on',label:'Matched on, in the first table',value:'nearest_site_id',dialog:RELATE},
  {choose:'relate-right-on',label:'The same, in the second table',value:'site_id',dialog:RELATE},
  {choose:'relate-bring',label:'Bring across',value:'value_mm',dialog:RELATE},
  {click:'#config-apply',label:'Apply',dialog:RELATE},
  ...labelled('relate-label','Projected rise at each hospital’s gauge'),
  {add:'apply_ruleset',as:'hospitalCompare'},{select:'hospitalCompare'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'urn:fieldwork:ruleset:compare-level-to-elevation@1.0.0',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','Does the 2100 rise reach the ground?'),
  {connect:{from:'hospitalRise',to:'hospitalCompare',port:'records'}},
  {connect:{from:'hospitalCompare',to:'hospitalTable',port:'table'}},
  {run:true},
  {note:'Count them by what the comparison concluded, beside the map.'},
  {add:'group_table',as:'hospitalCount'},
  {connect:{from:'hospitalCompare',to:'hospitalCount',port:'records'}},
  {select:'hospitalCount'},
  {click:'#configure-step',label:'Configure…',opens:'Total within groups'},
  {tick:'group-keep',label:'Key columns to keep',values:['level'],dialog:'Total within groups'},
  {choose:'group-aggregate',label:'Aggregate',value:'count',shown:'Count rows',dialog:'Total within groups'},
  {click:'#config-apply',label:'Apply',dialog:'Total within groups'},
  ...labelled('group-label',`${name}’s hospitals by whether the 2100 rise reaches them`),
  {add:'chart_output',as:'hospitalBars'},{connect:{from:'hospitalCount',to:'hospitalBars',port:'records'}},{select:'hospitalBars'},
  {fill:'chart-label',label:'Label',value:`How many of ${name}’s hospitals the 2100 rise reaches`},
  {click:'#configure-step',label:'Configure…',opens:'Chart'},
  {fill:'chart-title',label:'Chart title',value:`Registry hospitals, ${name}, by whether the 2100 sea level reaches their ground`,dialog:'Chart'},
  {fill:'chart-x-axis',label:'Horizontal axis label',value:'The projected 2100 rise, SSP2-4.5 median, with the land’s own motion',dialog:'Chart'},
  {fill:'chart-source-note',label:'Source / method note',value:'Ground: DeltaDTM v1.1 at each hospital. Sea: DTU25MSS above EGM2008 at the nearest gauge, shifted to 1995–2014. Rise: IPCC AR6, nearest gauge. A comparison of numbers, not a flood model.',dialog:'Chart'},
  {click:'#config-apply',label:'Apply',dialog:'Chart'},
  {run:true},
  {see:'a bar for each conclusion, as in the third workflow: 6 hospitals the rise reaches, 69 it stays below',check:'Reaches'}];
const cityWorkflow=(c,place,{shiftMm,level,count,judged=false,story})=>({name:`Where is the ground below the 2100 sea level at ${place.name}?`,steps:[
  ...steps.newWorkflow(),
  ...steps.name(`Where is the ground below the 2100 sea level at ${place.name}?`),
  {note:'Two ways to draw it: Contour lines gives the area below the level as polygons; Clip raster keeps only the ground’s cells below it. Both read the same level, worked out at the gauge in the ground’s frame. This is a comparison of heights, not a flood model.'},
  ...steps.points('sites','data/ar6-projection-sites.geojson','AR6 projection sites'),
  ...city(c,place),
  {note:`At the gauge: the geoid and the sea surface, each read between the four nearest cells. Only ${place.name}’s gauge, ${place.gauge}, lies on these grids; the other seven have no value.`},
  ...sampleAt('gaugeGeoid',{points:'sites',raster:`${c}Egm`,attribute:'egm2008_m',unit:'metres above the WGS84 ellipsoid',bilinear:true,label:'Geoid height at the gauge'}),
  ...sampleAt('gaugeSea',{points:'gaugeGeoid',raster:`${c}Mss`,attribute:'mss_m',unit:'metres above the WGS84 ellipsoid, 1993–2012',bilinear:true,label:'Sea surface at the gauge'}),
  {note:'The projected rise at each gauge, as in the second workflow.'},
  ...steps.projections('projections'),
  ...steps.contract('extract','projections'),
  ...steps.keep('scenario','extract','scenario','ssp245','Only SSP2-4.5, a middle scenario'),
  ...steps.keep('family','scenario','family','with_vlm','Only the rise with the land’s own motion'),
  ...steps.keep('year','family','year','2100','Only 2100'),
  ...steps.keep('median','year','quantile','0.5','Only the median'),
  {add:'relate_table',as:'rise'},
  {connect:{from:'gaugeSea',to:'rise',port:'records'}},
  {connect:{from:'median',to:'rise',port:'related'}},
  {select:'rise'},
  {click:'#configure-step',label:'Configure…',opens:RELATE},
  {choose:'relate-on',label:'Matched on, in the first table',value:'site_id',dialog:RELATE},
  {choose:'relate-bring',label:'Bring across',value:'value_mm',dialog:RELATE},
  {fill:'relate-bring-as',label:'Bring it in as',value:'rise_mm',dialog:RELATE},
  {click:'#config-apply',label:'Apply',dialog:RELATE},
  ...labelled('relate-label','Projected rise at each gauge'),
  {add:'table_output',as:'levels'},
  {connect:{from:'rise',to:'levels',port:'table'}},
  {run:true},
  {note:`The level, written as rules: the sea surface above the geoid, plus ${place.name}’s shift to the AR6 baseline, ${shiftMm} mm from the fourth workflow, plus the rise, in metres. Where any of them has no value, the level has none.`},
  {add:'apply_ruleset',as:'level'},{select:'level'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'authored',shown:'Write rules for this step',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  {connect:{from:'rise',to:'level',port:'subjects'}},
  {select:'level'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {fill:'[aria-label="Unit for egm2008_m"]',label:'Unit for egm2008_m',value:'metres',dialog:RULES},
  {fill:'[aria-label="Unit for mss_m"]',label:'Unit for mss_m',value:'metres',dialog:RULES},
  ...computedEvery(0,'sea_above_geoid_m',{column:'mss_m'},'minus',{column:'egm2008_m'},'metres'),
  ...computedEvery(1,'rise_m',{column:'rise_mm'},'dividedBy',1000,'metres'),
  ...computedEvery(2,'baseline_m',{computed:'sea_above_geoid_m'},'plus',shiftMm/1000,'metres'),
  ...computedEvery(3,'level_m',{computed:'baseline_m'},'plus',{computed:'rise_m'},'metres'),
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','The 2100 level at the gauge'),
  {connect:{from:'level',to:'levels',port:'table'}},
  {note:`The hospitals in ${place.name}’s box that the Department of Health’s registry lists, as in the first workflow.`},
  ...steps.hospitals('hospitals',c,`Registry hospitals, ${place.name}`),
  ...pathways(c,place,judged),
  {note:'Run. It stops at Contour lines and asks which column of the level’s table holds the level: the run has made the table, so its columns can now be chosen.'},
  {run:true,stops:'choose its column of levels'},
  ...configurePathways(c,place),
  {run:true},
  {see:`the level at ${place.name}’s gauge, ${place.gauge}, in metres above EGM2008; the other seven have none. On the map, ${count}`,check:level},
  ...(judged?hospitalsJudged(c,place,shiftMm):[]),
  ...(story?chapter(`${c}Map`,story.title,story.note):[])]});
workflows.push(cityWorkflow('manila',MANILA,{shiftMm:29.35,level:'2.0809',count:'the 75 registry hospitals over the ground below the level',judged:true,
  story:{title:'Where Manila’s ground is below the 2100 level',note:CHAPTERS.manila}}));
workflows.push(cityWorkflow('surigao',SURIGAO,{shiftMm:8.05,level:'1.7389',count:'the 4 registry hospitals, all on ground above the level'}));

// 6. HOW MUCH FASTER AT MANILA THAN AT SURIGAO, AND DOES AR6 SAY THE SAME? (2026-12-11). Query tables with SQL, the
// worked example experiment 248 asked for: a question no other step answers. The practitioner: "For SQL, we can just add a
// workflow to an existing worked example", then "It would be good to demo two table inputs to SQL widget", and the
// records "Download by user". The first query joins the records with themselves, year by year; the second reads the
// records and the projections together. Checked in Python on the source files: 15 years, 10.86 mm a year from the
// gauges, 5.79 from AR6's land motion.
const QUERY='Query tables with SQL',CHART='Chart';
const APART_SQL="-- Each gauge's annual mean above its own mean, over the years both gauges recorded. PSMSL measures each gauge\n-- from its own zero, so two gauges' heights compare only as changes.\nWITH shared AS (\n  SELECT year FROM \"Annual means\"\n  WHERE psmsl_id IN ('145', '1708') AND msl_mm IS NOT NULL\n  GROUP BY year HAVING COUNT(*) = 2\n),\ngauge AS (\n  SELECT a.psmsl_id, a.year,\n         a.msl_mm - AVG(a.msl_mm) OVER (PARTITION BY a.psmsl_id) AS above_mean_mm\n  FROM \"Annual means\" a JOIN shared USING (year)\n  WHERE a.psmsl_id IN ('145', '1708')\n)\n-- Manila (145) and Surigao (1708) side by side, year by year: the table joined with itself.\nSELECT m.year,\n       ROUND(m.above_mean_mm, 1) AS manila_mm,\n       ROUND(s.above_mean_mm, 1) AS surigao_mm,\n       ROUND(m.above_mean_mm - s.above_mean_mm, 1) AS manila_less_surigao_mm\nFROM gauge m JOIN gauge s ON s.year = m.year AND s.psmsl_id = '1708'\nWHERE m.psmsl_id = '145'\nORDER BY m.year";
const AGAINST_SQL="-- The years both gauges recorded.\nWITH shared AS (\n  SELECT year FROM \"Annual means\"\n  WHERE psmsl_id IN ('145', '1708') AND msl_mm IS NOT NULL\n  GROUP BY year HAVING COUNT(*) = 2\n),\n-- Manila (145) less Surigao (1708), each year. Each gauge has its own zero, so only the change in this matters.\napart AS (\n  SELECT CAST(m.year AS REAL) AS y, m.msl_mm - s.msl_mm AS d\n  FROM \"Annual means\" m\n  JOIN \"Annual means\" s ON s.year = m.year AND s.psmsl_id = '1708'\n  JOIN shared ON shared.year = m.year\n  WHERE m.psmsl_id = '145'\n),\n-- AR6's land motion at each gauge: the 2100 rise with it less the rise without it, SSP2-4.5, the median, over the\n-- 95 years from 2005, the middle of AR6's 1995–2014 baseline.\nland AS (\n  SELECT site_id,\n         (SUM(CASE WHEN family = 'with_vlm' THEN value_mm END)\n          - SUM(CASE WHEN family = 'without_vlm' THEN value_mm END)) / 95.0 AS rate\n  FROM \"Projections\"\n  WHERE scenario = 'ssp245' AND year = '2100' AND quantile = '0.5' AND site_id IN ('145', '1708')\n  GROUP BY site_id\n)\n-- How much faster the sea rises at Manila than at Surigao, in millimetres a year, by each source.\nSELECT 'Tide gauge records, ' || CAST(MIN(y) AS INTEGER) || '–' || CAST(MAX(y) AS INTEGER) || ', a straight line' AS source,\n       ROUND((COUNT(*) * SUM(y * d) - SUM(y) * SUM(d)) / (COUNT(*) * SUM(y * y) - SUM(y) * SUM(y)), 2) AS manila_less_surigao_mm_a_year\nFROM apart\nUNION ALL\nSELECT 'AR6 land motion, SSP2-4.5, the median, 2005–2100',\n       ROUND((SELECT rate FROM land WHERE site_id = '145') - (SELECT rate FROM land WHERE site_id = '1708'), 2)";
// THE QUERY FIRST: an empty query stops a run. Its columns' units after a run, once the query has made them.
const query=(as,{label,count,sql})=>[
  {select:as},
  {fill:'query-label',label:'Label',value:label},
  {click:'[data-label-form="query-label"] button',label:'Apply label'},
  {click:'#configure-step',label:'Configure…',opens:QUERY},
  ...(count>1?[{fill:'query-count',label:'How many tables it reads',value:String(count),dialog:QUERY}]:[]),
  {fill:'query-text',label:'The query',value:sql,dialog:QUERY},
  {click:'#config-apply',label:'Apply',dialog:QUERY}];
const units=(as,named)=>[
  {select:as},
  {click:'#configure-step',label:'Configure…',opens:QUERY},
  ...Object.entries(named).map(([column,unit])=>({fill:`[data-query-unit="${column}"]`,label:`Unit of ${column}`,value:unit,dialog:QUERY})),
  {click:'#config-apply',label:'Apply',dialog:QUERY}];
workflows.push({name:'How much faster does the sea rise at Manila than at Surigao, and does AR6 agree?',steps:[
  ...steps.newWorkflow(),
  ...steps.name('How much faster does the sea rise at Manila than at Surigao, and does AR6 agree?'),
  {note:'A tide gauge measures the sea against the land it stands on, so where the land sinks the sea rises faster there. Two queries ask how much faster at Manila than at Surigao: the first from the gauges’ records, year by year; the second sets the records beside what AR6 assumes about the land.'},
  {note:'The eight gauges’ annual means from PSMSL, fetched as in the fourth workflow.'},
  ...gaugeRecords('records'),
  {note:'The projections, as in the first three workflows. A query names each table by its step’s label, so this one is Projections.'},
  ...steps.projections('projections'),
  {select:'projections'},
  {fill:'table-label',label:'Label',value:'Projections'},
  {click:'[data-label-form="table-label"] button',label:'Apply label'},
  {note:'The first query reads one table, the records, joined with itself: Manila’s and Surigao’s rows side by side for each year both recorded. PSMSL measures each gauge from its own zero, so each is taken from its own mean over those years, and only the difference’s change means anything.'},
  {add:'query_tables',as:'apart'},
  {connect:{from:'records',to:'apart',port:'records'}},
  ...query('apart',{label:'Manila against Surigao',count:1,sql:APART_SQL}),
  {add:'table_output',as:'table'},
  {connect:{from:'apart',to:'table',port:'table'}},
  {select:'table'},{fill:'table-label',label:'Label',value:'Manila against Surigao, by the gauges and by AR6'},
  {run:true},
  {note:'The query made three columns of numbers. Give each its unit.'},
  ...units('apart',{manila_mm:'millimetres',surigao_mm:'millimetres',manila_less_surigao_mm:'millimetres'}),
  {run:true},
  {see:'fifteen years, 1988 to 2014; in 1988 Manila stood 133.2 mm below Surigao against their means over those years, in 2013 100.2 mm above',check:'manila_less_surigao_mm'},
  {note:'The second query reads two tables: the records and the projections. From the records, the straight-line rate of Manila less Surigao, in millimetres a year. From the projections, AR6’s land motion at each gauge: the 2100 rise with it less the rise without it, over the 95 years from 2005, the middle of AR6’s baseline.'},
  {add:'query_tables',as:'against'},
  {connect:{from:'records',to:'against',port:'records'}},
  ...query('against',{label:'The gauges against AR6',count:2,sql:AGAINST_SQL}),
  {connect:{from:'projections',to:'against',port:'records_2'}},
  {connect:{from:'against',to:'table',port:'table'}},
  {run:true},
  {note:'Give the rate its unit.'},
  ...units('against',{manila_less_surigao_mm_a_year:'millimetres a year'}),
  {run:true},
  {see:'two rows: 10.86 mm a year from the tide gauge records, 1988–2014, and 5.79 from AR6’s land motion',check:'10.86'},
  ...chapter('table','How fast the sea is rising',CHAPTERS.rate,{date:'1988-01-01',dateEnd:'2014-12-31'})]});

// 8. EVERY DECADE TO 2150, EVERY SCENARIO (the practitioner, 2026-12-15, of Kopp et al. 2014's tide-gauge projections:
// "We should also include our projections"): Chart's middle line and its range, from validation-lab's extract by
// decade (pull request 6). Manila's gauge, medium confidence, with the land's own motion, as the second workflow chose;
// here every scenario and decade it holds. At 2100 under SSP2-4.5 the line passes 1,124 mm, the second workflow's number.
const DECADES='How does Manila’s projected rise grow, decade by decade, in each scenario?';
workflows.push({name:DECADES,steps:[
  ...steps.newWorkflow(),
  ...steps.name(DECADES),
  {note:'The second workflow read one projection: 2100, SSP2-4.5, the median. AR6 projects every decade to 2150, under five scenarios, each with its likely range. This workflow draws them together, as Kopp and others drew theirs for tide gauges: each scenario’s median as a line, shaded across its likely range, the 17th to the 83rd percentile.'},
  {note:'The projections every decade, from the same published files.'},
  ...steps.projections('decades',{file:'ar6-projections-philippine-gauges-by-decade.csv',label:'AR6 projections at the gauges, every decade',source:GET_IT.decades}),
  {note:'Declare what they are, with the same published ruleset as the projections for 2050 and 2100.'},
  ...steps.contract('decadeExtract','decades'),
  {note:'Narrow them to Manila’s gauge, the rise with the land’s own motion, and medium confidence. Low confidence adds ice-sheet processes AR6 could not rule out, for three scenarios only; it is kept in the file, not drawn here.'},
  ...steps.keep('manilaDecades','decadeExtract','site_id','145','Only Manila, South Harbor'),
  ...steps.keep('withLand','manilaDecades','family','with_vlm','Only the rise with the land’s own motion'),
  ...steps.keep('medium','withLand','basis','medium','Only medium confidence'),
  {note:'Draw the rows as Chart’s Middle line and its range. It fills the rest from the table: the years along the bottom, the 0.17, 0.5 and 0.83 quantiles as the low, middle and high, a colour for each scenario.'},
  {add:'chart_output',as:'decadesChart'},{connect:{from:'medium',to:'decadesChart',port:'records'}},{select:'decadesChart'},
  {fill:'chart-label',label:'Label',value:'Manila’s projected rise, every decade, each scenario'},
  {run:true},
  {select:'decadesChart'},
  {click:'#configure-step',label:'Configure…',opens:'Chart'},
  {choose:'chart-figure',label:'Draw',value:'band',shown:'Middle line and its range',dialog:'Chart'},
  {see:'a line for each of the five scenarios, shaded across its likely range',appears:'#chart-config-preview path[aria-roledescription="area mark"]'},
  {fill:'chart-title',label:'Chart title',value:'Projected rise at Manila, South Harbor, every decade to 2150',dialog:'Chart'},
  {fill:'chart-x-axis',label:'Horizontal axis label',value:'Year',dialog:'Chart'},
  {fill:'chart-y-axis',label:'Vertical axis label',value:'Rise above the 1995–2014 average, mm',dialog:'Chart'},
  {fill:'chart-source-note',label:'Source / method note',value:'IPCC AR6 Sea Level Projections (Garner et al. 2021; Fox-Kemper et al. 2021), Manila (PSMSL 145), medium confidence, with vertical land motion. Lines: medians; shading: 17th to 83rd percentiles.',dialog:'Chart'},
  {click:'#config-apply',label:'Apply',dialog:'Chart'},
  {run:true},
  {click:'[data-view="results"]',label:'Results'},
  {see:'the five scenarios’ lines drawn in Results, each shaded across its likely range',appears:'#vega-chart path[aria-roledescription="area mark"]'},
  {note:'At 2100 the SSP2-4.5 line passes 1,124 mm, the second workflow’s number; by 2150 the scenarios are further apart than they are in 2100.'},
  ...chapter('decadesChart','How the rise grows to 2150',CHAPTERS.decades,{date:'2020-01-01',dateEnd:'2150-12-31'})]});

// 9. WHAT THE SATELLITE SEES NEAR THE HOSPITALS (the practitioner, 2026-12-25: "Yes, build the Manila sea-level example with
// B11", then "Yes, add it as workflow 9 and chapter 7"). Sentinel-2's band 11 over the study area, read in its own UTM grid
// (Fieldwork gis-2), the cells below a level kept as open water, and each hospital's 500 m circle counted.
// THE LEVEL, -0.05, READ FROM THE DATA (2026-12-25): the window's values have two peaks, water at -0.10 to -0.08 (about
// 130,000 cells) and land near 0.07, and the fewest cells between them are at -0.04 to -0.03. Otsu's split, 0.009, falls on
// the land's side, pulled by the water's large peak, so the valley is used, not Otsu.
// COUNTING CELLS OF A KIND IS A WIDGET GAP (gis-4): Sample a raster totals values over an area, and a total of
// reflectance means nothing, so the count is read from the cells column it writes beside the total.
const WATER='How much open water does the satellite see within 500 m of each hospital?';
const SAT_SCENE='S2B_51PTS_20250106_0_L2A';
const WATER_NOTES=[
  {section:'Methods',fn:'source',
    text:`**Today’s water: Sentinel-2.** Sentinel-2B’s Level-2A surface reflectance of 6 January 2025, scene ${SAT_SCENE}, tile 51PTS, in UTM zone 51N, from Earth Search by Element 84, on Amazon Web Services’ open data; the catalog puts 4.0% of the tile under cloud. Band 11, shortwave infrared at 1.61 µm, at 20 m cells. Each stored value is multiplied by 0.0001 and has 0.1 taken away, as the file’s catalog record states for processing baseline 05.11. Contains modified Copernicus Sentinel data 2025.`},
  {section:'Methods',fn:'method',
    text:'**Water near each hospital.** Raster input read the window of band 11 over the study area in the file’s own grid, without resampling. Clip raster kept the cells below −0.05, the level between the two peaks of the window’s values, water and land. Geometry buffer drew a circle of 500 m around each hospital, on the ellipsoid. Sample a raster counted, in each circle, the cells whose centre is inside it: those kept as water, and the rest. Apply ruleset gave the share of the circle that is water, and its area at 400 m² a cell.'},
  {section:'Results',fn:'finding',
    text:'On 6 January 2025 the satellite saw open water within 500 m of 44 of the 75 hospitals. For three it was more than a tenth of the circle: Tondo Medical Center, 29.9%; Ospital ng Maynila Medical Center, 14.6%; and Justice Jose Abad Santos General Hospital, 14.0%. For every hospital the counts agree, cell for cell, with a second count made in Python on the window read again with rasterio: circles of 128 sides on the ellipsoid from pyproj, the study area clipped and the cells counted with shapely.'},
  {section:'Discussion',fn:'limitation',
    text:'**One morning, one level.** This is open water on one clear morning of the dry season, not a flood: a hospital with no water near it on 6 January can stand in water after a typhoon. The level, −0.05, is read from this scene’s values, and another level gives other counts. About 30% of the window’s cells read below zero, because the file’s offset of −0.1 is larger than dark water’s stored value; they are kept as read. Deep shadow beside tall buildings is dark in band 11 too, and can be counted as water. Circles at the edge of the study area are cut by it, and count only the cells inside.'}];
workflows.push({name:WATER,steps:[
  ...steps.newWorkflow(),
  ...steps.name(WATER),
  {note:'The other workflows ask where the sea is projected to stand. This one asks where water stands today, as a satellite sees it: Sentinel-2’s band 11 over Manila on a clear morning, 6 January 2025, and the open water within 500 m of each hospital.'},
  ...steps.area('manilaArea'),
  {note:'The satellite: under the topic Flooding and surface water, Sentinel-2’s surface reflectance, Level-2A, on Earth Search, with no account.'},
  {add:'find_satellite_products',as:'product'},{select:'product'},
  {click:'#configure-step',label:'Configure…',opens:'Find satellite products'},
  {fill:'sat-question',label:'Research topic or measurement',value:'Flooding and surface water',dialog:'Find satellite products'},
  {click:'#sat-find',label:'Find data pathways',dialog:'Find satellite products'},
  {click:'[data-sat-choose="sentinel2-reflectance"]',label:'Choose this product',dialog:'Find satellite products'},
  {click:'#config-apply',label:'Apply',dialog:'Find satellite products'},
  {note:`The scene: 6 January 2025 over the study area. One scene covers it, ${SAT_SCENE}, the clearest of January to April 2025. The catalog lists its files; none is downloaded.`},
  {add:'search_satellite_catalog',as:'search'},
  {connect:{from:'product',to:'search',port:'product'}},
  {connect:{from:'manilaArea',to:'search',port:'area'}},
  {select:'search'},
  {click:'#configure-step',label:'Configure…',opens:'Search a satellite catalog'},
  {fill:'cat-from',label:'From',value:'2025-01-06',dialog:'Search a satellite catalog'},
  {fill:'cat-until',label:'Until',value:'2025-01-06',dialog:'Search a satellite catalog'},
  {click:'#cat-search',label:'Search',dialog:'Search a satellite catalog'},
  {see:`the one scene found, ${SAT_SCENE}, listed under Coverage`,appears:'#cat-coverage .satellite-items',dialog:'Search a satellite catalog'},
  {click:'#config-apply',label:'Apply',dialog:'Search a satellite catalog'},
  {note:'Band 11 as one raster over the study area: only that window of the file is read, in the file’s own grid, UTM zone 51N, at its 20 m cells.'},
  {add:'raster_input',as:'b11'},
  {connect:{from:'manilaArea',to:'b11',port:'area'}},
  {connect:{from:'search',to:'b11',port:'files'}},
  {select:'b11'},...labelled('raster-label','Band 11, Sentinel-2B, 6 January 2025'),
  {note:'Open water: the cells below −0.05. The window’s values have two peaks, water near −0.09 and land near 0.07, and −0.05 is the valley between them.'},
  {add:'clip_raster',as:'water'},
  {connect:{from:'manilaArea',to:'water',port:'area'}},
  {connect:{from:'b11',to:'water',port:'raster'}},
  {select:'water'},
  {click:'#configure-step',label:'Configure…',opens:CLIP},
  {click:'label:has(#clip-below-on)',label:'Keep only the cells below a level',dialog:CLIP},
  {fill:'clip-level',label:'The level, in the raster’s own unit',value:'-0.05',dialog:CLIP},
  {click:'#config-apply',label:'Apply',dialog:CLIP},
  ...labelled('clip-raster-label','Open water: band 11 below −0.05'),
  {note:'The hospitals, as in the first workflow, and a circle of 500 m around each, kept separate.'},
  ...steps.hospitals('hospitals','manila','Registry hospitals, Manila'),
  {add:'buffer_point',as:'near'},
  {connect:{from:'hospitals',to:'near',port:'points'}},
  {select:'near'},
  {click:'#configure-step',label:'Configure…',opens:'Geometry buffer'},
  {fill:'bp-distance',label:'Radius in metres',value:'500',dialog:'Geometry buffer'},
  {choose:'bp-yields',label:'Where several areas are drawn',value:'polygons',shown:'Keep each one separate, as a polygon layer',dialog:'Geometry buffer'},
  {click:'#config-apply',label:'Apply',dialog:'Geometry buffer'},
  ...labelled('bp-label','500 m around each hospital'),
  {note:'In each circle, the cells whose centre is inside it: the water cells, in the column cells, and the rest, in cells_no_data. The total it writes is of reflectance, which means nothing summed; the counts are what this workflow reads.'},
  {add:'sample_raster',as:'waterNear'},
  {connect:{from:'near',to:'waterNear',port:'areas'}},
  {connect:{from:'water',to:'waterNear',port:'raster'}},
  {select:'waterNear'},
  {click:'#configure-step',label:'Configure…',opens:SAMPLE},
  {fill:'sample-attribute',label:'Name of the total',value:'b11_sum',dialog:SAMPLE},
  {fill:'sample-unit',label:'What those values measure',value:'band 11 reflectance, summed; not read here',dialog:SAMPLE},
  {click:'#config-apply',label:'Apply',dialog:SAMPLE},
  {fill:'sample-label',label:'Label',value:'Water cells within 500 m of each hospital'},
  {add:'table_output',as:'waterTable'},
  {connect:{from:'waterNear',to:'waterTable',port:'polygons'}},
  {run:true},
  {note:'The share of each circle that is water, and its area: rules, so each number says how it was made.'},
  {add:'apply_ruleset',as:'waterShare'},{select:'waterShare'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {choose:'ruleset-choice',label:'Ruleset',value:'authored',shown:'Write rules for this step',dialog:RULES},
  {click:'#ruleset-config #config-apply',label:'Apply',dialog:RULES},
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  {connect:{from:'waterNear',to:'waterShare',port:'subjects'}},
  {select:'waterShare'},
  {click:'#configure-step',label:'Configure…',opens:RULES},
  {fill:'[aria-label="Unit for cells"]',label:'Unit for cells',value:'cells',dialog:RULES},
  {fill:'[aria-label="Unit for cells_no_data"]',label:'Unit for cells_no_data',value:'cells',dialog:RULES},
  ...computedEvery(0,'cells_in_circle',{column:'cells'},'plus',{column:'cells_no_data'},'cells'),
  ...computedEvery(1,'water_share',{column:'cells'},'dividedBy',{computed:'cells_in_circle'},'proportion'),
  ...computedEvery(2,'water_km2',{column:'cells'},'times',0.0004,'km²'),
  {click:'#rule-editor #config-apply',label:'Apply',dialog:RULES},
  ...labelled('ruleset-label','Share of each circle that is water'),
  {connect:{from:'waterShare',to:'waterTable',port:'polygons'}},
  {run:true},
  {see:'a row for each of the 75 hospitals: its water cells, the cells in its circle, the share that is water and its area; Tondo Medical Center’s share is the largest, 0.299',check:'water_share'},
  {note:'On the map: the water cells, the circles shaded by their share of water, and the hospitals.'},
  {add:'map_output',as:'waterMap'},
  {connect:{from:'manilaArea',to:'waterMap',port:'area'}},
  {connect:{from:'water',to:'waterMap',port:'raster'}},
  {connect:{from:'waterShare',to:'waterMap',port:'polygons'}},
  {connect:{from:'hospitals',to:'waterMap',port:'points'}},
  {select:'waterMap'},
  {fill:'map-label',label:'Label',value:'Open water within 500 m of each hospital, 6 January 2025'},
  {run:true},
  ...chapter('waterMap','What the satellite sees near the hospitals',CHAPTERS.water,{date:'2025-01-06'}),
  {note:'In Notes, the ninth workflow’s part of the write-up: its source, its method, what it found and what it does not say.'},
  ...WATER_NOTES.flatMap(writeNote),
  ...storyMap()]});

writeFileSync(new URL('../manual.json',import.meta.url),JSON.stringify({
  schema:'fieldwork/worked-example-manual/1',example:'urn:fieldwork:example:sea-level-rise-philippines',
  intro:'Each workflow reads the files of this repository: the projections fetched at a fixed commit, the points and the study area chosen from a downloaded copy. Start from an empty canvas: Project, then New project.',
  workflows},null,1)+'\n');
console.log('wrote manual.json:',workflows.map(w=>`${w.name} (${w.steps.length} steps)`).join('; '));
