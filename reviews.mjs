// A single read. Save the first result locally or compare against a prior file.
import {readFile} from 'node:fs/promises';
import {read,discover,checkReviews,changes} from './service.mjs';
const {index}=await discover();
const after=await (await read(index)).json();
const now=Date.now();
after.reviews=checkReviews(after).filter(r=>Date.parse(r.expires_at)>now);
const previous=process.argv[2];
const result=previous?changes(JSON.parse(await readFile(previous,'utf8')),after,now):after;
console.log(JSON.stringify(result,null,2));
