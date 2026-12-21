// Exercise a fixed, fictional workflow using the public MCP transport.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {site,read,discover,checkReviews} from './service.mjs';

const {endpoint,index}=await discover();
const catalog=await (await read('/.well-known/ai-catalog.json')).json();
const entry=catalog.entries.find(x=>x.type==='application/mcp-server-card+json');
assert(entry);
const card=await (await read(entry.url,{headers:{Accept:entry.type}})).json();
assert.equal(card.remotes[0].url,endpoint);
assert.equal(card.remotes[0].type,'streamable-http');
const manifest=await (await read('/.well-known/agent-skills/index.json')).json();
assert.equal(manifest.$schema,'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
const skill=manifest.skills.find(s=>s.name==='founder-routes'&&s.type==='skill-md');
assert(skill);
const bytes=new Uint8Array(await (await read(skill.url)).arrayBuffer());
assert.equal(skill.digest,'sha256:'+createHash('sha256').update(bytes).digest('hex'));
assert.deepEqual(Buffer.from(bytes),await readFile(new URL('./skills/founder-routes/SKILL.md',import.meta.url)));
const reviews=checkReviews(await (await read(index)).json());
assert(reviews.every(r=>Date.parse(r.expires_at)>Date.now()),'An expired route is still listed');
console.log('Verified discovery, skill bytes and',reviews.length,'current reviews');

let id=0;
async function rpc(method,params={},expectedError=false){
 const version=card.remotes[0].supportedProtocolVersions[0];
 assert.match(version,/^\d{4}-\d\d-\d\d$/);
 const response=await read(endpoint,{method:'POST',headers:{
  'Content-Type':'application/json','Accept':'application/json, text/event-stream',
  'MCP-Protocol-Version':version,'Mcp-Method':method,...(params.name?{'Mcp-Name':params.name}:{})
 },body:JSON.stringify({jsonrpc:'2.0',id:++id,method,params:{...params,_meta:{
  'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientCapabilities':{}}}})});
 const msg=await response.json();
 assert.equal(msg.id,id);
 assert(msg.result&&!msg.error,method+' failed');
 if(expectedError)assert.equal(msg.result.isError,true,'An invalid comparison must fail');
 else assert(!msg.result.isError,method+' returned a tool error');
 return msg.result;
}
const discovery=await rpc('server/discover');
assert.equal(discovery.serverInfo.name,card.name);
assert.equal(discovery.serverInfo.version,card.version);
assert.deepEqual(discovery.supportedVersions,card.remotes[0].supportedProtocolVersions);
const {tools}=await rpc('tools/list');
const allowed=['compare_networks','find_routes','prepare_introduction','search_networks','trace_portfolio'];
assert.deepEqual(tools.map(t=>t.name).sort(),allowed);
assert(tools.every(t=>t.annotations.readOnlyHint&&t.securitySchemes.length===1&&t.securitySchemes[0].type==='noauth'));
const examples=JSON.parse(await readFile(new URL('./examples.json',import.meta.url),'utf8'));
const search=tools.find(t=>t.name==='find_routes').inputSchema.properties;
for(const key of ['round_amount','remaining_amount','check_amount','cash_need'])assert(Object.hasOwn(search,key),key);
assert(tools.find(t=>t.name==='compare_networks').inputSchema.properties.cash_need);
await rpc('tools/call',{name:'compare_networks',arguments:{}},true);
console.log('Incomplete comparison rejected inside the tool response.');
const results=[];
for(const example of examples){
 assert(allowed.includes(example.name));
 results.push((await rpc('tools/call',example)).structuredContent);
}
const [prior,changed,spelling,compared,portfolio,draft,early,seed,joined,packages]=results;
assert.equal(prior.lead_check?.status,'unknown');
for(const result of [prior,changed]){
 for(const item of [...result.items,...result.verify_first]){
  assert(reviews.some(r=>r.id===item.id&&item.expires_at===r.expires_at));
  assert.equal(new URL(item.source).protocol,'https:');
  assert(Date.parse(item.expires_at)>Date.now());
 }
}
assert.equal(spelling.total,0);
assert.equal(spelling.suggestions[0].slug,'seedcamp');
assert.equal(compared.items.length,2);
assert.equal(compared.compare_url,site+'/investors#compare=seedcamp,everywhere-vc');
assert.deepEqual(portfolio.round_evidence,[]);
assert.equal(draft.status,'draft');
assert.equal(draft.review_url,site+'/introductions#side=offer&topic=customer&stage=seed&minutes=5');

const current=id=>reviews.some(r=>r.id===id&&Date.parse(r.expires_at)>Date.now());
const target='grand-ventures';
const pre=examples[6].arguments;
assert.deepEqual(examples[7].arguments,{...pre,stage:'seed'});
for(const [stage,out] of [['pre-seed',early],['seed',seed]]){
 const row=[...out.items,...out.verify_first].find(x=>x.id===target);
 if(!current(target)){
  assert(!row?.allocation&&!out.fit_check_url);
  console.log(stage,'has no current review. Do not calculate from old terms.');
  continue;
 }
 assert.equal(out.fit_check_url,site+'/#check='+target);
 assert.equal(row.check_stage,stage);
 assert.equal(row.allocation.currency,pre.currency);
 assert.equal(row.allocation.available,pre.remaining_amount);
 assert.equal(row.allocation.low,row.check.low);
 assert.equal(row.allocation.high,row.check.high);
 if(row.check.low>pre.remaining_amount){
  assert.equal(row.allocation.over_by,row.check.low-pre.remaining_amount);
  assert(!row.apply);
 }else assert.equal(row.allocation.up_to,Math.min(pre.remaining_amount,row.check.high));
 console.log(stage,row.allocation_note);
}
const pair=joined.first_checks;
if(['hustle-fund','everywhere-ventures'].every(current)){
 assert.equal(pair.remaining,examples[8].arguments.remaining_amount);
 assert.equal(pair.round,examples[8].arguments.round_amount);
 assert.equal(pair.compare_url,site+'/#checks');
 assert.deepEqual(pair.items.map(x=>x.id),['hustle-fund','everywhere-ventures']);
 for(const item of pair.items){
  assert(!item.apply&&item.calculation&&Date.parse(item.expires_at)>Date.now());
  if(item.amount>pair.remaining)assert.equal(item.decision,'verify');
  console.log(item.name,item.calculation);
 }
}else{
 assert(!pair);
 console.log('The pair needs two current reviews.');
}
const expected=['hax-newark','yc-spring-2027','antler-uk-london'];
const {cash_need:need,currency}=examples[9].arguments;
assert.deepEqual(packages.reviewed_routes.map(r=>r.id),expected.filter(current));
for(const r of packages.reviewed_routes){
 const terms=r.initial_cash,x=r.cash_check;
 assert(terms&&x&&Date.parse(r.expires_at)>Date.now());
 assert.equal(new URL(terms.source).protocol,'https:');
 assert.equal(terms.gross,terms.cash+terms.fee+terms.services);
 assert.equal(x.need,need);
 assert.equal(x.currency,currency);
 if(terms.currency===currency){
  assert.equal(x.status,terms.basis);
  assert.equal(x.short_by,Math.max(need-terms.cash,0));
  assert.equal(x.above_need,Math.max(terms.cash-need,0));
 }else{
  assert.equal(x.status,'no_conversion');
  assert(!('short_by' in x)&&!('above_need' in x));
 }
 console.log(r.name,terms.cash,terms.currency,x.status);
}
assert.equal(packages.cash_check_url,expected.every(current)?site+'/#check='+expected.join(','):undefined);
console.log('Five public tools verified. The lead scenario changed',changed.lead_effect?.changes.length||0,'routes.');
console.log('Evidence',prior.sources_url||'No current shortlist');
console.log('Draft',draft.review_url);
