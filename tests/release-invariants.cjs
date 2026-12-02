'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');
function parse(t){let out=[],r=[],v='',quoted=false;for(let i=0;i<t.length;i++){const c=t[i];if(quoted){if(c==='"'&&t[i+1]==='"'){v+='"';i++}else if(c==='"')quoted=false;else v+=c}else if(c==='"')quoted=true;else if(c===','){r.push(v);v=''}else if(c==='\n'){r.push(v.replace(/\r$/,''));out.push(r);r=[];v=''}else v+=c}if(r.length||v){r.push(v);out.push(r)}const h=out.shift();return out.filter(x=>x.length>3).map(a=>Object.fromEntries(h.map((k,i)=>[k,a[i]||''])));}
const records=parse(fs.readFileSync('docs/downloads/relationship-ledger.csv','utf8'));
assert.equal(records.length,55,'Current Query Base must have 55 rows');
const m=new Map(records.map(r=>[r.Relationship_ID,r]));assert.equal(m.size,55);
const primary=records.filter(r=>r.Primary_Transfer==='Yes');assert.equal(primary.length,12);
const bel={'P2B-T-001':24,'P2B-T-008':35,'P2B-T-007':4,'P2B-T-1005':1,'P2B-T-1006':3,'P2B-T-1007':2,'P2B-T-1008':2};
let incoming=0;for(const [id,n] of Object.entries(bel)){const r=m.get(id);assert(r,'Missing Bel sender '+id);assert.equal(Number(r.Units),n,id+' quantity');assert.match(r.Receiver_Project,/Bel/i,id+' receiver');incoming+=n}assert.equal(incoming,71);assert.equal(incoming+8,79);
assert.notEqual(m.get('P2B-T-013')?.Primary_Transfer,'Yes','Superseded Rowyn cannot be primary');
assert.notEqual(m.get('P2B-T-002')?.Primary_Transfer,'Yes','Same-project alias cannot be counted as primary');
const pair=r=>!!(Number(r.Origin_Latitude)&&Number(r.Origin_Longitude)&&Number(r.Receiver_Latitude)&&Number(r.Receiver_Longitude));
assert.equal(primary.filter(pair).length,5,'Geographic join denominator changed; audit before updating');
const js=fs.readFileSync('docs/20261129.js','utf8');new Function(js);
assert(js.includes('BEL_ALL_SENDERS'),'Missing Bel seven-sender control');
assert(!js.includes('59 off-site Density Bonus units ('),'Do not reintroduce superseded two-sender narrative');
console.log('PASS 55 records, 12 primary, seven Bel senders/71 units, total 79, five fully mapped primary pairs and JS syntax.');
