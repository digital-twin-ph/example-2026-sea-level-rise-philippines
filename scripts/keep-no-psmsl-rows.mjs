// PSMSL states no licence that allows a copy here (checked 2026-12-11: it asks only to be cited), so the published
// project keeps none of the tide-gauge records' rows: each Tabular data step that read PSMSL files keeps its settings and
// the files' names, bytes and digest, and the run says which files to choose again. An export from Fieldwork keeps the
// rows it read, so this runs on every export before it is committed:
//   node scripts/keep-no-psmsl-rows.mjs fieldwork-project.json.gz
// It fails if any PSMSL row is left. Written 2026-12-12, after an export that skipped this step was pushed (eafb0b7).
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';

const path=process.argv[2]??'fieldwork-project.json.gz';
const bundle=JSON.parse(gunzipSync(readFileSync(path)));
const psmsl=source=>/\.rlrdata\b/.test(source?.filename??'');
const dropped=new Set();let steps=0;
for(const entry of bundle.workflows){
  for(const node of entry.document.nodes){
    if(node.type!=='table_input'||!psmsl(node.params.source??node.params.data?.source))continue;
    const p=node.params,held=p.dataRef?bundle.payloads?.[p.dataRef]:p.data;
    if(!held)throw new Error(`${node.id}: no table to strip`);
    if(p.dataRef)dropped.add(p.dataRef);
    delete p.dataRef;
    p.data={...held,rows:[],rowCount:0,missingValueCount:0};
    steps++;
  }
}
for(const key of dropped)delete bundle.payloads[key];
// What is left must hold no PSMSL row, in a step or a payload.
const text=JSON.stringify(bundle);
for(const entry of bundle.workflows)for(const node of entry.document.nodes)
  if(node.type==='table_input'&&psmsl(node.params.source??node.params.data?.source)&&node.params.data.rows.length)
    throw new Error(`${node.id} still holds rows`);
for(const [key,value] of Object.entries(bundle.payloads??{}))
  if(psmsl(value?.source)&&value.rows?.length)throw new Error(`payload ${key} still holds PSMSL rows`);
if(/"psmsl_id":"\d+","year":"\d{4}"/.test(text))throw new Error('a PSMSL row is still in the project');
writeFileSync(path,gzipSync(JSON.stringify(bundle)));
console.log(`${steps} steps keep no PSMSL rows; ${dropped.size} payload${dropped.size===1?'':'s'} removed`);
