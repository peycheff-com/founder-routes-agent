// Only call the published service. Follow links on that origin without redirects,
// cookies, existing app sessions or credentials.
import assert from 'node:assert/strict';

export const site='https://founders.peycheff.com';
export async function read(path, init={}){
 const url=new URL(path,site);
 assert.equal(url.origin,site);
 assert(!url.username&&!url.password&&!url.search&&!url.hash);
 const r=await fetch(url,{...init,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)});
 assert.equal(r.status,200,url.pathname+' returned '+r.status);
 return r;
}
export async function discover(){
 const home=await read('/',{method:'HEAD'});
 const path=home.headers.get('link')?.match(/<([^>]+)>;\s*rel="api-catalog"/)?.[1];
 assert(path,'Missing API catalog link on the homepage');
 const catalog=await (await read(path)).json();
 const resources=catalog.linkset.flatMap(row=>row.item||[]);
 const endpoint=resources.find(x=>x.href===site+'/agents/mcp');
 const index=resources.find(x=>x.href===site+'/agents/reviews.json');
 assert(endpoint&&index,'Public services missing from catalog');
 return {endpoint:endpoint.href,index:index.href};
}
export function checkReviews(value){
 assert.equal(value.schema_version,1);
 assert(Array.isArray(value.reviews));
 const seen=new Set();
 for(const row of value.reviews){
  assert.match(row.id,/^[a-z0-9-]+$/);
  assert(!seen.has(row.id),'Duplicate route');
  seen.add(row.id);
  assert.match(row.revision,/^[0-9a-f]{64}$/);
  assert.equal(row.evidence_url,site+'/#sources='+row.id);
  assert(Number.isFinite(Date.parse(row.expires_at))&&Date.parse(row.checked)<Date.parse(row.expires_at));
 }
 return value.reviews;
}
export function changes(before,after,now){
 const old=new Map(checkReviews(before).map(r=>[r.id,r]));
 const current=checkReviews(after).filter(row=>Date.parse(row.expires_at)>now);
 const result={added:[],changed:[],renewed:[],unavailable:[]};
 for(const r of current){
  const was=old.get(r.id);
  if(!was)result.added.push(r.id);
  else if(was.revision!==r.revision)result.changed.push(r.id);
  else if(was.expires_at!==r.expires_at||was.checked!==r.checked)result.renewed.push(r.id);
  old.delete(r.id);
 }
 result.unavailable.push(...old.keys());
 return result;
}
