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
async function rpc(method,params={}){
 const version=card.remotes[0].supportedProtocolVersions[0];
 assert.match(version,/^\d{4}-\d\d-\d\d$/);
 const response=await read(endpoint,{method:'POST',headers:{
  'Content-Type':'application/json','Accept':'application/json, text/event-stream',
  'MCP-Protocol-Version':version,'Mcp-Method':method,...(params.name?{'Mcp-Name':params.name}:{})
 },body:JSON.stringify({jsonrpc:'2.0',id:++id,method,params:{...params,_meta:{
  'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientCapabilities':{}}}})});
 const msg=await response.json();
 assert.equal(msg.id,id);
 assert(msg.result&&!msg.result.isError,method+' failed');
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
const results=[];
for(const example of examples){
 assert(allowed.includes(example.name));
 results.push((await rpc('tools/call',example)).structuredContent);
}
const [prior,changed,spelling,compared,portfolio,draft]=results;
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
console.log('Five public tools verified. The lead scenario changed',changed.lead_effect?.changes.length||0,'routes.');
console.log('Evidence',prior.sources_url||'No current shortlist');
console.log('Draft',draft.review_url);
