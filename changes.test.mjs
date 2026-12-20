import test from 'node:test';
import assert from 'node:assert/strict';
import {changes,site} from './service.mjs';

const now=Date.now();
const row=(id,ms=4000)=>({id,name:'Example',checked:new Date(now-86400000).toISOString().slice(0,10),
 expires_at:new Date(now+ms).toISOString(),revision:'a'.repeat(64),evidence_url:site+'/#sources='+id});
const sample=(...reviews)=>({schema_version:1,reviews});
test('separate a new review from a substantive change',()=>{
 const old=sample(row('same'),row('revised'),row('reviewed'),row('gone'),row('expired'));
 const fresh=sample(row('new'),row('same'),{...row('revised'),revision:'b'.repeat(64)},row('reviewed',6000),row('expired',0));
 assert.deepEqual(changes(old,fresh,now),{added:['new'],changed:['revised'],renewed:['reviewed'],unavailable:['gone','expired']});
 assert.deepEqual(changes(old,old,now),{added:[],changed:[],renewed:[],unavailable:[]});
});
test('do not treat a failed refresh as a mass withdrawal',()=>{
 for(const bad of [{},{schema_version:2,reviews:[]},sample(row('x'),row('x')),
  sample({...row('y'),evidence_url:'https://example.invalid/'}),sample({...row('x'),expires_at:'unknown'})]){
  assert.throws(()=>changes(sample(row('ok')),bad,now));
 }
});
