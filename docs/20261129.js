'use strict';
const CSV='./downloads/relationship-ledger.csv';
const $=id=>document.getElementById(id);
let rows=[],community=null,tab='overview',focus='P2B-T-008',map=null,activeLayers={},mapState={basemap:'topographic',flows:true,senders:true,receivers:true,communities:false,concentration:false,rings:false,fee:false,filter:'all'},mapRows=[];
const palettes={verified:'#9accc6',unverified:'#dcbf93',conflicting:'#e69d91',fee:'#a8a3d6',sender:'#e1b178',receiver:'#91d4d0'};
const tabs=[['overview','Overview'],['geography','Spatial analysis'],['relationships','Relationship ledger'],['methods','Evidence & method']];
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function clean(s){return String(s||'').trim()}
function parseCsv(t){let out=[],row=[],v='',quoted=false;for(let i=0;i<t.length;i++){const c=t[i];if(quoted){if(c==='"'&&t[i+1]==='"'){v+='"';i++}else if(c==='"')quoted=false;else v+=c}else if(c==='"')quoted=true;else if(c===','){row.push(v);v=''}else if(c==='\n'){row.push(v.replace(/\r$/,''));out.push(row);row=[];v=''}else v+=c}if(v||row.length){row.push(v);out.push(row)}const header=out.shift();return out.filter(x=>x.length>2).map(a=>Object.fromEntries(header.map((k,i)=>[k,a[i]||''])))}
const num=v=>(v==null||clean(v)===''?null:Number.isFinite(+v)?+v:null);
const coord=(r,side)=>{const lat=num(r[side+'_Latitude']),lng=num(r[side+'_Longitude']);return lat!==null&&lng!==null&&lat>31&&lat<34&&lng>-119&&lng<-115?[lat,lng]:null};
function isFee(r){return /fee|in-lieu/i.test(r.Record_Type)}
function isOnsite(r){return /on-site obligation/i.test(r.Record_Type)}
function isTransfer(r){return /transfer/i.test(r.Record_Type)}
function evidence(r){const val=clean(r.Evidence_Status).toLowerCase();if(val.includes('conflict')||/alias|duplicate/i.test(r.Relationship_Status))return 'conflicting';if(val==='verified'||val.includes('approved ordinance')||val.includes('sdhc report'))return 'verified';return 'unverified'}
function unique(a){return [...new Set(a)]}
function groupKey(r,role){const id=clean(r[role+'_Project_ID']);const name=clean(r[role+'_Project_Name']).toLowerCase().replace(/[^a-z0-9]/g,'');const address=clean(r[role+'_Address']).toLowerCase().replace(/[^a-z0-9]/g,'');const point=coord(r,role);return (point?point.map(x=>x.toFixed(5)).join(','):'')||id||address||name}
function name(r,role){return clean(r[role+'_Project_Name'])||clean(r[role+'_Address'])||'Not established'}
function unit(r){const n=num(r.Units_Transferred);return n===null?'Not individually established':n.toLocaleString()+' reported units'}
function totals(){const transfer=rows.filter(isTransfer),onsite=rows.filter(isOnsite),fee=rows.filter(isFee);const mapped=transfer.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));const receiver=unique(transfer.filter(r=>coord(r,'Receiver')).map(r=>groupKey(r,'Receiver')));return {transfer,onsite,fee,mapped,receiver}}
function nav(){const e=$('tabs');e.innerHTML=tabs.map(([k,t])=>'<button type="button" role="tab" data-tab="'+k+'" aria-selected="'+(tab===k)+'">'+t+'</button>').join('');e.onclick=x=>{const k=x.target.closest('[data-tab]')?.dataset.tab;if(k){tab=k;render()}}}
function goto(t,id){tab=t;if(id)focus=id;render();window.scrollTo({top:0,behavior:'instant'})}
function render(){if(map){map.off();map.remove();map=null}activeLayers={};nav();history.replaceState(null,'','?tab='+encodeURIComponent(tab)+'&focus='+encodeURIComponent(JSON.stringify({relationshipId:focus})));const m=$('app');if(tab==='geography')m.innerHTML=geographyPage();else if(tab==='relationships')m.innerHTML=ledgerPage();else if(tab==='methods')m.innerHTML=methodsPage();else m.innerHTML=overviewPage();bindCommon();if($('map'))setTimeout(drawMap,20)}
function heading(question,answer,method){return '<div class="section-head"><div><div class="eyebrow">QUESTION → EVIDENCE</div><h2>'+esc(question)+'</h2><p>'+esc(answer)+'</p></div></div>'+(method?'<details><summary>Measure and source definition</summary><p>'+esc(method)+'</p></details>':'')}
function overviewPage(){
 const t=totals(),mappedReceivers=t.receiver.length,latest=unique(rows.map(r=>r.As_of_Date).filter(Boolean)).sort().at(-1)||'not recorded';
 const byReceiver=new Map();
 for(const r of t.transfer){if(!coord(r,'Receiver'))continue;const key=groupKey(r,'Receiver');if(!byReceiver.has(key))byReceiver.set(key,{name:name(r,'Receiver'),records:[],units:0,known:0});const g=byReceiver.get(key);g.records.push(r);const count=num(r.Units_Transferred);if(count!==null&&evidence(r)==='verified'&&!/group/i.test(r.Record_Type)&&!/exclude from off-site transfer total/i.test(r.Audit_Treatment_2026_11_22)){g.units+=count;g.known++}}
 const top=[...byReceiver.values()].sort((a,b)=>b.records.length-a.records.length).slice(0,7);
 const max=Math.max(1,...top.map(x=>x.records.length));
 return '<div class="intro"><div><div class="eyebrow">SAN DIEGO · HOUSING OBLIGATION TRACEABILITY</div><h1>Where affordable housing is <em>permitted</em> is not always where it is <em>provided.</em></h1><p class="lede">A documented project may create an affordability obligation at one address and assign it to another. This research follows the relationship, its legal evidence, and its receiving geography—without confusing approval, allocation and completed housing.</p></div><aside class="scope"><div class="eyebrow">CURRENT RESEARCH UNIVERSE</div><div class="big">'+rows.length+'</div><p>Audited relationship/pathway records · Includes transfers, administrative evidence, on-site controls, and fees; not a count of delivered units.</p><p class="meta" style="margin-top:12px">Audit export: Nov 28, 2026 · Latest row: '+esc(latest)+'</p></aside></div>'+
 '<div class="kpis"><div class="kpi"><label>Transfer-related records</label><strong>'+t.transfer.length+'</strong><small>Includes administrative and report-based pathways; not all legally confirmed.</small></div><div class="kpi"><label>Geocoded sender-to-receiver links</label><strong>'+t.mapped.length+'</strong><small>Both points available in ledger; geometric links do not verify delivery.</small></div><div class="kpi"><label>Distinct mapped receiving locations</label><strong>'+mappedReceivers+'</strong><small>Receivers deduplicated by location, rather than counted once per sender.</small></div><div class="kpi"><label>Fee-related records</label><strong>'+t.fee.length+'</strong><small>Potential pathways plus aggregate account; not receipts attributed to each payer.</small></div></div>'+
 '<section class="section">'+heading('Which receiving sites concentrate documented pathways?','The same receiving site may satisfy obligations linked to multiple origins. Bars count ledger relationships, not apartments.','Source: November 28 audited relationship CSV. One row is one relationship/pathway; receivers with valid coordinate records are grouped by location. No summation of a receiving project’s total apartments.')+
 '<div class="columns"><article class="panel"><h3>Receiving locations · associated transfer-related records</h3><div class="flow-list">'+top.map(g=>'<button class="flow-record" data-target="geography" data-location="'+esc(g.name)+'"><span class="name">'+esc(g.name)+'</span><span class="track"><span class="fill" style="display:block;width:'+(100*g.records.length/max)+'%"></span></span><span class="amount">'+g.records.length+'</span></button>').join('')+'</div><p class="small">Selecting a receiver opens its geography. Multiple pathways at one receiving address remain one map point.</p></article>'+
 '<article class="panel"><h3>The permit-to-delivery test</h3><div class="answer"><b>What can be established?</b> Named sender and receiving relationships, documented restrictions, and some official approvals. <b>What cannot be inferred from that?</b> A verified unit-level allocation, completed construction, or occupancy unless the corresponding evidence exists.</div><div class="record-panel" style="margin-top:22px"><div class="record-summary"><div class="eyebrow">CASE STUDY</div><h3>Park Summit + The Lindley → The Bel</h3><p>Two documented origins converge on a single receiving development. Audit classifications and unit accounting are retained for inspection instead of blended into an unsupported citywide delivery total.</p><button class="secondary-button" data-open="P2B-T-008">Inspect The Lindley ↗</button></div><div class="record-summary"><div class="eyebrow">CASE STUDY</div><h3>The Refuge / Amani</h3><p>Reported aggregate inbound units are not divided among identified candidate senders unless individual allocation records support the split.</p><button class="secondary-button" data-open="P2B-T-005">Inspect receiver group ↗</button></div></div></article></div></section>'+
 '<section class="section">'+heading('Where are the origins and receiving sites geographically separated?','The map plots the coordinates actually present in the ledger and makes missing location coverage visible.','Map joins use ledger latitude/longitude. Straight lines are geodesic location comparisons, not commutes or legal transfer documents.')+mapShell()+'</section>';
}
function mapShell(){return '<div class="map-layout"><aside class="panel map-controls"><h3>Spatial layers</h3><div class="group"><div class="group-title">BASEMAP</div><label class="small">Background<select id="basemap" class="select"><option value="topographic">Topography · relief & streets</option><option value="dark">Dark streets · labels</option><option value="imagery">Satellite imagery</option></select></label></div>'+
 '<div class="group"><div class="group-title">PATHWAY GEOGRAPHY</div>'+toggle('flows','Sender → receiver connections',true)+toggle('senders','Sending sites',true)+toggle('receivers','Receiving sites',true)+toggle('fee','Fee-pathway address points',false)+'</div>'+
 '<div class="group"><div class="group-title">SPATIAL ANALYSIS</div>'+toggle('communities','Community-plan boundaries',false)+toggle('concentration','Receiving-site concentration by community',false)+toggle('rings','1 km / 3 km receiver proximity rings',false)+'</div>'+
 '<div class="group"><div class="group-title">EVIDENCE FILTER</div><select class="select" id="evidencefilter"><option value="all">All transfer evidence</option><option value="verified">Verified / official report</option><option value="unverified">Administrative / candidate</option><option value="conflicting">Conflicting / alias</option></select><p id="map-count" class="note"></p></div>'+
 '<div class="group"><div class="group-title">READ THE MAP</div><p class="note">Small circles = unique receiving sites. Diamonds = sender locations. A shared receiver is drawn once. Zoom changes symbol size moderately without changing underlying geography. Missing coordinates never appear at zero latitude/longitude.</p></div></aside><div><div class="map-wrap"><div id="map" role="img" aria-label="Interactive San Diego housing obligation map with optional spatial overlays"></div><div class="map-caption" id="map-caption">Topographic map at true geographic coordinates. Straight connections are not a travel-time or pedestrian-route analysis.</div></div><div id="geo-detail" class="panel map-analysis"><p class="note">Select a pathway or site to inspect the associated records.</p></div></div></div>'}
function toggle(id,title,checked){return '<label class="toggle"><input type="checkbox" data-layer="'+id+'" '+(checked?'checked':'')+'><span>'+title+'</span></label>'}
function geographyPage(){const t=totals();return '<div class="intro"><div><div class="eyebrow">SPATIAL ANALYSIS · NOVEMBER 2026</div><h1>Follow the origin. <em>Locate the obligation.</em></h1><p class="lede">Explore sending and receiving locations together with community boundaries, receiver concentration, distance rings and documented evidence status. Location coverage is measured, not assumed.</p></div><aside class="scope"><div class="eyebrow">MAPPED TRANSFER CONNECTIONS</div><div class="big">'+t.mapped.length+'</div><p>Of '+t.transfer.length+' transfer-related records. Unmapped records remain available in the ledger.</p></aside></div>'+
 '<section class="section">'+heading('Where do recorded transfer pathways cross communities?','Toggle community boundaries, receiver concentration and distance overlays to compare location patterns; inspect the actual evidence on selection.','GIS overlays show relative research concentration and geometric proximity, not income segregation, causation, accessible routes or demonstrated occupancy.')+mapShell()+'</section>'}
function ledgerPage(){return '<div class="intro"><div><div class="eyebrow">AUDITED RELATIONSHIP LEDGER</div><h1>Inspect the record. <em>Not just the total.</em></h1><p class="lede">Each row preserves its recorded origin, receiving site, obligation type, source notes, audit treatment, and unresolved differences.</p></div><aside class="scope"><div class="eyebrow">RECORDS AVAILABLE</div><div class="big">'+rows.length+'</div><p>Current 55-row query-base snapshot, audited December 1. Source rows preserve their own as-of dates.</p></aside></div>'+
 '<div class="toolbar"><input type="search" id="search" aria-label="Search ledger" placeholder="Search projects, addresses, IDs or notes…"><select id="typefilter" aria-label="Pathway type"><option value="all">All record types</option><option value="transfer">Transfers / receiver groups</option><option value="onsite">On-site obligations</option><option value="fee">In-lieu fee pathways</option></select><span id="results" class="small"></span></div><div class="panel wrap"><table class="record-table"><thead><tr><th>ID / pathway</th><th>Sending / origin</th><th>Receiving site</th><th>Units</th><th>Evidence</th><th>Audit / limitation</th></tr></thead><tbody id="records"></tbody></table></div><div id="record-detail" class="panel detail" style="margin-top:18px"></div>'}
function methodsPage(){const t=totals();return '<div class="intro"><div><div class="eyebrow">PROVENANCE · MEASUREMENT · CAUTIONS</div><h1>What is known. <em>What remains unverified.</em></h1><p class="lede">The dashboard is a research index, not a completed-housing production dataset. Its central unit of analysis is the relationship or compliance pathway rather than a single building permit.</p></div></div><div class="columns"><section class="panel"><h3>Data lineage</h3><p>Primary display: <b>Permitted_to_Build_2026-12-01_Current_Master_55.csv</b>, extracted from the November 30 expanded master Query Base and reconciled into the December 1, 2026 research release. Original evidence dates vary by row.</p><p>Transfer-related rows: <b>'+t.transfer.length+'</b>. On-site comparison rows: <b>'+t.onsite.length+'</b>. Fee-related rows: <b>'+t.fee.length+'</b>. Total: <b>'+rows.length+'</b>.</p><a class="download" href="./downloads/relationship-ledger.csv" download>Download all fields ↗</a></section><section class="panel"><h3>Interpretation rules</h3><p>Verified sending-receiving relationships are not proof of individual occupancy. Administrative records and historical approvals remain explicitly differentiated. Parent receiving groups and their child relationships are not added together. Project-level units, restricted units, transferred units, recorded units and completed units cannot be interchanged.</p><p>Where an audit classification conflicts with relationship-specific primary evidence, both are preserved for review rather than silently resolved. A blank unit value stays unknown.</p></section><section class="panel"><h3>Geospatial methodology</h3><p>Map points come from recorded latitude/longitude pairs in the relationship export; sites without usable coordinates are not plotted. Receiving locations are deduplicated by approximate coordinates. Straight segments do not represent walking or driving routes.</p><p>Community overlays are sourced from the existing municipal geography data package. Community and 2026 TCAC/HCD tract layers are context, not a count-based affordability-rate estimate. Sparse receiver counts are not used as a polygon-shading index. Proximity rings are distances on the earth’s surface, not service areas.</p></section><section class="panel"><h3>Evidence still required for stronger claims</h3><p>Underlying executed amendments, permit genealogy, sender-to-restriction legal credit, fee-payer receipts, fund disbursement identifiers, site final inspections, and unit-level occupancy evidence remain distinct from already established sender identities and quantified allocations. Geographic points require parcel/address crosswalks where missing.</p><p>Coverage is not completeness: the ledger contains documented and investigatory pathways and should not be interpreted as every San Diego program action.</p></section></div>'}
function bindCommon(){document.querySelectorAll('[data-open]').forEach(e=>e.onclick=()=>goto('relationships',e.dataset.open));document.querySelectorAll('[data-target]').forEach(e=>e.onclick=()=>{goto(e.dataset.target);const f=e.dataset.location;if(f){setTimeout(()=>{const r=rows.find(x=>name(x,'Receiver')===f);if(r){focus=r.Relationship_ID;showGeoDetail(r)}},300)}});if($('search')){const s=$('search'),t=$('typefilter');const apply=()=>drawLedger(s.value,t.value);s.oninput=apply;t.onchange=apply;apply()}if($('basemap')){for(const [k,v] of Object.entries(mapState)){if(k==='basemap')$('basemap').value=v;else if(k==='filter')$('evidencefilter').value=v;else{const el=document.querySelector('[data-layer="'+k+'"]');if(el)el.checked=v}}}}
function drawLedger(query='',type='all'){const q=clean(query).toLowerCase();const subset=rows.filter(r=>(!q||Object.values(r).some(v=>clean(v).toLowerCase().includes(q)))&&(type==='all'||type==='transfer'&&isTransfer(r)||type==='onsite'&&isOnsite(r)||type==='fee'&&isFee(r)));$('results').textContent=subset.length+' of '+rows.length+' records';$('records').innerHTML=subset.map(r=>'<tr data-id="'+esc(r.Relationship_ID)+'"><td><b class="path">'+esc(r.Relationship_ID)+'</b><div class="small">'+esc(r.Record_Type)+'</div></td><td>'+esc(name(r,'Sender'))+'<div class="small">'+esc(r.Sender_Address||r.Project_Address)+'</div></td><td>'+esc(name(r,'Receiver'))+'<div class="small">'+esc(r.Receiver_Address)+'</div></td><td>'+esc(unit(r))+'</td><td><span class="status '+(evidence(r)==='verified'?'verified':evidence(r)==='conflicting'?'conflict':'')+'">'+esc(r.Evidence_Status||'Unclassified')+'</span></td><td class="small">'+esc(r.Audit_Classification_2026_11_22||r.Relationship_Status)+'</td></tr>').join('');$('records').onclick=e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(id){focus=id;showLedgerDetail(id)}};showLedgerDetail(rows.some(r=>r.Relationship_ID===focus)?focus:subset[0]?.Relationship_ID)}
function sourceLinks(text){return (clean(text).match(/https?:\/\/[^\s|;]+/g)||[]).map(url=>{const href=url.replace(/[),.]+$/,'');return '<a class="source-link" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(href)+'</a>'}).join('')}
function showLedgerDetail(id){const r=rows.find(x=>x.Relationship_ID===id);const e=$('record-detail');if(!r||!e)return;e.innerHTML=detailHtml(r)}
function detailHtml(r){return '<div class="eyebrow">RELATIONSHIP '+esc(r.Relationship_ID)+' · '+esc(r.As_of_Date)+'</div><h2>'+esc(r.Project_Name||name(r,'Sender'))+'</h2><span class="status '+(evidence(r)==='verified'?'verified':evidence(r)==='conflicting'?'conflict':'')+'">'+esc(r.Evidence_Status||'Unclassified')+'</span><div class="pair"><div><span>ORIGIN / SENDING LOCATION</span><b>'+esc(name(r,'Sender'))+'</b><span>'+esc(r.Sender_Address||r.Project_Address)+'</span></div><span class="arrow">→</span><div><span>RECEIVING LOCATION</span><b>'+esc(name(r,'Receiver'))+'</b><span>'+esc(r.Receiver_Address)+'</span></div></div><div class="small">Pathway: '+esc(r.Compliance_Pathway)+' · Units transferred: '+esc(unit(r))+' · Record type: '+esc(r.Record_Type)+'</div><h3>What the record establishes</h3><p>'+esc(r.Evidence_Summary||r.Relationship_Status||'No supporting finding recorded')+'</p><h3>Delivery status</h3><p>'+esc(r.Delivery_Status||'No delivery finding established')+'</p><h3>Audit treatment / conflict</h3><p>'+esc(r.Audit_Treatment_2026_11_22||'No line-audit treatment for this additional row')+'</p><p>'+esc(r.Audit_Classification_2026_11_22||'')+'</p><details><summary>Source notes, evidence references and limitations</summary><p>'+esc(r.Research_Notes)+'</p><p>'+esc(r.Source_Links)+'</p>'+sourceLinks(r.Source_Links)+'</details>'}
function showGeoDetail(r){const e=$('geo-detail');if(e)e.innerHTML=detailHtml(r);if(map){const pts=[coord(r,'Sender'),coord(r,'Receiver')].filter(Boolean);if(pts.length===2)map.fitBounds(pts,{padding:[50,50],maxZoom:14});else if(pts.length)map.setView(pts[0],14)}}
function distance(a,b){const R=6371,rad=x=>x*Math.PI/180,dl=rad(b[0]-a[0]),dn=rad(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function buildings(){const m=new Map();for(const r of rows.filter(isTransfer)){for(const side of ['Sender','Receiver']){const pt=coord(r,side);if(!pt)continue;const key=side+'|'+groupKey(r,side);if(!m.has(key))m.set(key,{point:pt,side,name:name(r,side),records:[]});m.get(key).records.push(r)}}return [...m.values()]}
const tileSources={topographic:{url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',attribution:'Tiles © Esri and contributors',maxZoom:19},dark:{url:'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',attribution:'© OpenStreetMap · © CARTO',maxZoom:19},imagery:{url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',attribution:'Tiles © Esri and contributors',maxZoom:19}};
function polygons(g){if(!g)return[];if(g.type==='Polygon')return [g.coordinates];if(g.type==='MultiPolygon')return g.coordinates;return []}
function insideRing(point,ring){let x=point[1],y=point[0],hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))hit=!hit}return hit}
function insideFeature(pt,feature){return polygons(feature.geometry).some(poly=>poly[0]&&insideRing(pt,poly[0])&&!poly.slice(1).some(hole=>insideRing(pt,hole)))}
function resetLayer(name){if(activeLayers[name]){map.removeLayer(activeLayers[name]);delete activeLayers[name]}}
function featureName(f){return f.properties?.name||f.properties?.NAME||f.properties?.community||'Community area'}
function drawMap(){if(!$('map')||typeof L==='undefined')return;$('basemap').value=mapState.basemap;map=L.map('map',{preferCanvas:true,zoomControl:true,scrollWheelZoom:true}).setView([32.77,-117.15],12);const bounds=[];for(const b of buildings())bounds.push(b.point);if(bounds.length)map.fitBounds(bounds,{padding:[38,38],maxZoom:12,animate:false});let topoLayer;const render=()=>{if(!map)return;const source=tileSources[mapState.basemap]||tileSources.topographic;if(topoLayer)map.removeLayer(topoLayer);topoLayer=L.tileLayer(source.url,{attribution:source.attribution,maxZoom:source.maxZoom}).addTo(map);topoLayer.bringToBack();for(const n of ['flows','senders','receivers','fee','rings','communities','concentration'])resetLayer(n);const filtered=currentMapRows().filter(r=>mapState.filter==='all'||distinctEvidence(r)===mapState.filter);mapRows=filtered;const groups=buildings();const receivers=groups.filter(g=>g.side==='Receiver'&&g.records.some(r=>filtered.includes(r))),senders=groups.filter(g=>g.side==='Sender'&&g.records.some(r=>filtered.includes(r)));const ratio=map.getZoom();const radius=Math.max(3.4,Math.min(8.5,3.4+(ratio-9)*.68));const pointLayer=(records,receiver)=>{const group=L.layerGroup();records.forEach(b=>{const idList=b.records.filter(x=>filtered.includes(x));const col=receiver?palettes.receiver:palettes.sender;const popup='<strong>'+esc(b.name)+'</strong><div>'+esc(b.side)+' · '+idList.length+' associated pathway(s)</div><div class="small">'+idList.map(r=>esc(r.Relationship_ID)).join(' · ')+'</div>';const size=Math.round(2*(radius+1.6));const p=receiver?L.circleMarker(b.point,{radius:radius+1.4,fillColor:col,fillOpacity:.92,color:'#101517',weight:1.3}).addTo(group):L.marker(b.point,{icon:L.divIcon({className:'sender-icon',iconSize:[size,size],iconAnchor:[size/2,size/2],html:'<span class="sender-diamond" style="width:'+Math.round(size*.68)+'px;height:'+Math.round(size*.68)+'px;background:'+col+'"></span>'})}).addTo(group);p.bindTooltip(esc(b.name)+' · '+idList.length+' record(s)');p.bindPopup(popup);p.on('click',()=>{const first=idList[0];if(first){focus=first.Relationship_ID;showGeoDetail(first)}})});return group};
 if(mapState.flows){const lyr=L.layerGroup();filtered.forEach(r=>{const a=coord(r,'Sender'),b=coord(r,'Receiver');if(!a||!b)return;const line=L.polyline([a,b],{color:evidence(r)==='verified'?palettes.verified:evidence(r)==='conflicting'?palettes.conflicting:palettes.unverified,weight:r.Relationship_ID===focus?3:1.7,opacity:r.Relationship_ID===focus?.95:.65,dashArray:evidence(r)==='verified'?null:'5 5'}).addTo(lyr);line.on('click',()=>{focus=r.Relationship_ID;showGeoDetail(r)});line.bindTooltip(esc(r.Relationship_ID)+' · '+esc(name(r,'Sender'))+' → '+esc(name(r,'Receiver'))+' · '+distance(a,b).toFixed(2)+' km straight-line')});activeLayers.flows=lyr.addTo(map)}
 if(mapState.senders)activeLayers.senders=pointLayer(senders,false).addTo(map);
 if(mapState.receivers)activeLayers.receivers=pointLayer(receivers,true).addTo(map);
 if(mapState.fee){const lyr=L.layerGroup();rows.filter(isFee).forEach(r=>{const pt=coord(r,'Sender')||coord(r,'Receiver');if(!pt)return;L.circleMarker(pt,{radius:Math.max(2.5,radius-1.6),color:palettes.fee,fillColor:palettes.fee,fillOpacity:.75,weight:1}).addTo(lyr).on('click',()=>showGeoDetail(r)).bindTooltip(esc(r.Project_Name||name(r,'Sender'))+' · fee pathway, not proof of payment')});activeLayers.fee=lyr.addTo(map)}
 if(mapState.rings){const lyr=L.layerGroup();receivers.forEach(b=>{for(const km of [1,3])L.circle(b.point,{radius:km*1000,color:'#e0c9aa',opacity:km===1?.48:.26,weight:1,fillOpacity:0,dashArray:'5 7',interactive:false}).addTo(lyr)});activeLayers.rings=lyr.addTo(map)}
 if(community){if(mapState.communities){const layer=L.geoJSON(community,{style:{color:'#f0eee2',weight:1,opacity:.42,fillOpacity:.015},onEachFeature:(f,l)=>l.bindTooltip(esc(featureName(f)),{sticky:true})});activeLayers.communities=layer.addTo(map)}if(mapState.concentration){const features=community.features||[];const counts=features.map(f=>receivers.filter(b=>insideFeature(b.point,f)).length);const max=Math.max(1,...counts);activeLayers.concentration=L.geoJSON(community,{style:f=>{const index=features.indexOf(f),count=counts[index];return {color:'#a7b3b4',weight:.7,opacity:.48,fillColor:count?'#63c8c0':'#495257',fillOpacity:count?.12+.46*count/max:.05}},onEachFeature:(f,l)=>{const idx=features.indexOf(f);l.bindTooltip(esc(featureName(f))+' · '+counts[idx]+' unique mapped receiving sites');l.on('click',()=>{})}}).addTo(map);if(activeLayers.flows)activeLayers.flows.bringToFront();if(activeLayers.receivers)activeLayers.receivers.bringToFront();if(activeLayers.senders)activeLayers.senders.bringToFront()}}
 const linked=filtered.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));$('map-count').textContent=linked.length+' connected rows · '+receivers.length+' unique receivers · '+senders.length+' unique senders. '+(filtered.length-linked.length)+' transfer rows lack a complete sender/receiver coordinate pair.';$('map-caption').textContent='Geographic coordinate map · '+linked.length+' mapped connection(s) · map markers change size moderately with zoom. Basemap: '+(mapState.basemap==='topographic'?'Esri World Topographic Map':mapState.basemap==='dark'?'CARTO dark streets':'Esri imagery')+'. Community counts measure research coverage, not population shares.';
 };
 $('basemap').onchange=e=>{mapState.basemap=e.target.value;render()};
 $('evidencefilter').onchange=e=>{mapState.filter=e.target.value;render()};
 document.querySelectorAll('[data-layer]').forEach(e=>e.onchange=x=>{mapState[x.target.dataset.layer]=x.target.checked;render()});let lastZoom=map.getZoom();map.on('zoomend',()=>{if(Math.abs(map.getZoom()-lastZoom)>=1){lastZoom=map.getZoom();render()}});render();if(rows.some(r=>r.Relationship_ID===focus)){const r=rows.find(r=>r.Relationship_ID===focus);$('geo-detail').innerHTML=detailHtml(r)}
}

/* Editorial question-to-answer homepage: every visual uses the audited relationship grain. */
function analysisDetails(description){return '<details class="viz-method"><summary>Source, denominator & interpretation</summary><p>'+esc(description)+'</p></details>'}
function auditedClasses(){const counts=new Map();for(const r of rows){const name=clean(r.Audit_Classification_2026_11_22)||'Not classified in the November 22 audit';counts.set(name,(counts.get(name)||0)+1)}return [...counts.entries()].sort((a,b)=>b[1]-a[1])}
function mappedDistances(){
 return totals().mapped.map(r=>({r,km:distance(coord(r,'Sender'),coord(r,'Receiver'))})).sort((a,b)=>b.km-a.km)
}
function recipientGroups(){
 const group=new Map();
 for(const r of totals().transfer){const pt=coord(r,'Receiver');if(!pt)continue;const key=groupKey(r,'Receiver');if(!group.has(key))group.set(key,{key,project:name(r,'Receiver'),pt,rows:[]});group.get(key).rows.push(r)}
 return [...group.values()].sort((a,b)=>b.rows.length-a.rows.length||a.project.localeCompare(b.project))
}
function analysisHome(){
 const transfer=totals().transfer,mapped=totals().mapped, pct=transfer.length?Math.round(100*mapped.length/transfer.length):0,
 recipients=recipientGroups(), classes=auditedClasses(), dist=mappedDistances(), med=dist.length?(dist[Math.floor((dist.length-1)/2)].km+dist[Math.floor(dist.length/2)].km)/2:null,
 longest=dist.length?dist[0]:null, ranked=recipients.slice(0,7), ymax=Math.max(1,...ranked.map(x=>x.rows.length));
 const auditMax=Math.max(1,...classes.map(x=>x[1]));
 const geoCopy=transfer.length-mapped.length;
 const mainTitle='Can we follow affordable-housing obligations from the originating project to the receiving site?';
 const coverageAnswer=mapped.length+' of '+transfer.length+' transfer-related records ('+pct+'%) have usable coordinates at both ends.';
 const lead='<section class="editorial-hero"><div class="editorial-copy"><div class="micro-label"><span class="rule-mark"></span> THE PERMIT → DELIVERY QUESTION · SAN DIEGO</div><h1>'+mainTitle+'</h1><p class="editorial-answer"><b>The immediate answer:</b> '+coverageAnswer+' Geographic traceability is only one part of accountability: a mapped connection does not establish completed homes or occupancy.</p><div class="hero-actions"><button class="primary-link" data-target="geography">Explore geographic evidence <span>↗</span></button><button class="quiet-link" data-target="relationships">Inspect the audited records <span>↗</span></button></div></div><div class="evidence-gauge" aria-label="'+mapped.length+' of '+transfer.length+' transfer-related records geographically mapped"><div class="gauge-label">LOCATION TRACEABILITY</div><svg viewBox="0 0 220 220" role="img" aria-label="'+pct+' percent mapped"><circle cx="110" cy="110" r="85" fill="none" stroke="#363e43" stroke-width="12"/><circle cx="110" cy="110" r="85" fill="none" stroke="#c2e0dd" stroke-width="12" stroke-linecap="round" transform="rotate(-90 110 110)" stroke-dasharray="'+(2*Math.PI*85*pct/100)+' '+(2*Math.PI*85)+'"/><text x="110" y="107" fill="#f7f7f5" font-size="61" font-weight="750" text-anchor="middle" letter-spacing="-5">'+pct+'%</text><text x="110" y="133" fill="#abb5b9" font-size="11" font-weight="700" text-anchor="middle">'+mapped.length+' / '+transfer.length+' records</text></svg><p>Records with a valid origin <em>and</em> receiving coordinate</p></div></section>';
 const summary='<section class="evidence-strip"><div><span>RELATIONSHIP / PATHWAY ROWS</span><strong>'+rows.length+'</strong><small>Full audited export</small></div><div><span>TRANSFER-RELATED</span><strong>'+transfer.length+'</strong><small>Includes administrative and report-based evidence</small></div><div><span>MAP COORDINATES INCOMPLETE</span><strong>'+geoCopy+'</strong><small>Transfer-related rows; not evidence of noncompliance</small></div><div><span>RECEIVING LOCATIONS MAPPED</span><strong>'+recipients.length+'</strong><small>Unique coordinate locations</small></div></section>';
 const receiverCard='<article class="viz-card viz-feature"><div class="viz-topline"><span>01 / DESTINATION CONCENTRATION</span><span>TRANSFER-RELATED RECORDS</span></div><h2>Which receiving sites appear repeatedly?</h2><p class="viz-answer"><strong>'+esc(ranked[0]?.project||'None mapped')+'</strong> has the most receiver-linked records with coordinates in this extract ('+(ranked[0]?.rows.length||0)+'). Multiple origins can converge at one receiving location.</p><div class="receiver-chart" role="group" aria-label="Number of transfer-related rows per mapped receiving site">'+ranked.map((g,i)=>'<button class="receiver-chart-row" type="button" data-viz-location="'+esc(g.project)+'"><span class="site-rank">'+String(i+1).padStart(2,'0')+'</span><span class="site-name">'+esc(g.project)+'</span><span class="site-measure"><span class="site-track"><span class="site-fill" style="width:'+(100*g.rows.length/ymax)+'%"></span></span><b>'+g.rows.length+'</b></span></button>').join('')+'</div><p class="viz-footnote">Unit: relationship records—not apartments. Click a location to view its linked geography.</p>'+analysisDetails('Source: November 28 audited export. Includes transfer-related rows with receiver coordinates. Grouping is by receiver coordinate, not project name, to avoid counting a shared receiver more than once. The totals are not transferable-unit totals or verified completed apartments.')+'</article>';
 const auditCard='<article class="viz-card"><div class="viz-topline"><span>02 / AUDIT COMPOSITION</span><span>'+rows.length+' ROWS</span></div><h2>What does the evidence ledger actually contain?</h2><p class="viz-answer"><strong>'+classes[0][1]+' of '+rows.length+'</strong> rows fall under <strong>'+esc(classes[0][0])+'</strong>. The audit separates classifications instead of treating all rows as verified housing transfers.</p><div class="audit-chart" role="group" aria-label="Audit classifications for all '+rows.length+' records">'+classes.map(([n,count],i)=>'<button class="audit-chart-row" data-viz-audit="'+esc(n)+'" type="button"><span class="audit-name">'+esc(n)+'</span><span class="audit-line"><span style="width:'+(100*count/auditMax)+'%;background:'+(i===0?'#dcbda1':i===1?'#c2e0dd':i===2?'#aab3d0':'#829298')+'"></span></span><b>'+count+'</b></button>').join('')+'</div><p class="viz-footnote">Chart uses the November 22 line-audit category as recorded. It does not replace the underlying legal evidence status.</p>'+analysisDetails('Denominator: all '+rows.length+' rows in the November 28 audited relationship CSV. Category comes from Audit_Classification_2026_11_22. Three additional rows have no November 22 category; these appear as “Not classified.” On-site compliance is an audit classification and may coexist with records originally described as transfers.')+'</article>';
 const medianStr=med===null?'Unavailable':med.toFixed(1)+' km';
 const distanceCard='<article class="viz-card"><div class="viz-topline"><span>03 / SPATIAL SEPARATION</span><span>STRAIGHT-LINE DISTANCE</span></div><h2>How far do mapped obligations move?</h2><p class="viz-answer">The median sender-to-receiver separation is <strong>'+medianStr+'</strong> across '+dist.length+' geocoded transfer-related records. '+(longest?'The longest mapped pair is <strong>'+longest.km.toFixed(1)+' km</strong>.':'')+'</p><div class="distance-plot" role="group" aria-label="Straight-line distance in kilometers for mapped sender-receiver relationships">'+dist.map(({r,km})=>'<button class="distance-row" type="button" data-viz-record="'+esc(r.Relationship_ID)+'"><span class="distance-name">'+esc(r.Sender_Project_Name||r.Relationship_ID)+' <span>→ '+esc(r.Receiver_Project_Name)+'</span></span><span class="distance-axis"><span class="distance-stem" style="width:'+(100*km/(longest?.km||1))+'%"></span><span class="distance-pin" style="left:'+(100*km/(longest?.km||1))+'%"></span></span><b>'+km.toFixed(1)+'</b></button>').join('')+'</div><p class="viz-footnote">Kilometers; direct geodesic distance, not driving distance. Select a point to read its record.</p>'+analysisDetails('Source: sender and receiver latitude/longitude in the audited November 28 export. Haversine distances are measured between the two point coordinates. Only rows with valid coordinates for both ends are included. No conclusion about restricted-unit completion or displacement follows from distance alone.')+'</article>';
 const study='<article class="viz-card case-note"><div class="viz-topline"><span>04 / CASE EVIDENCE</span><span>READ THE RECORD</span></div><h2>What happens when several origins converge?</h2><p class="viz-answer">The Bel and The Refuge show why destination counts alone are insufficient. A receiving project may have multiple associated senders, while the legally attributable units and evidence strength must still be evaluated relationship by relationship.</p><div class="case-pair"><button data-open="P2B-T-008"><span>THE BEL</span><b>The Lindley → The Bel</b><small>Review the 35-unit relationship, its source and audit record.</small><i>Inspect record ↗</i></button><button data-open="P2B-T-005"><span>THE REFUGE / AMANI</span><b>Multiple origins → one receiver</b><small>Review the 41-unit aggregate and the individual attribution limits.</small><i>Inspect record ↗</i></button></div>'+analysisDetails('These case studies are selected because the audit exposes multi-origin receiving-site questions. The 41-unit Refuge/Amani aggregate must not be added to its individual child sender records. A recorded agreement, permit evidence, operating status and occupancy remain distinct kinds of proof.')+'</article>';
 const mapSection='<section class="spatial-section"><div class="spatial-header"><div><span class="micro-label">05 / GEOGRAPHY</span><h2>Where do the identified pathways land?</h2><p>The map answers the location question. Turn on community boundaries, receiver concentration, or proximity rings; select any site to inspect its evidence.</p></div><button class="quiet-link" data-target="geography">Full spatial analysis ↗</button></div>'+mapShell()+'</section>';
 return lead+summary+'<section class="editorial-charts"><div class="chart-grid">'+receiverCard+auditCard+distanceCard+study+'</div></section>'+mapSection+'<div class="site-disclaimer">RESEARCH BASIS · AUDITED MASTER EXPORT NOVEMBER 28, 2026. Coordinates, legal evidence, restriction, completion and occupancy are separate measurements. A missing coordinate is not a missing obligation; a documented relationship is not automatically a delivered unit.</div>';
}
const priorBindCommon=bindCommon;
bindCommon=function(){
 priorBindCommon();
 document.querySelectorAll('[data-viz-record]').forEach(b=>b.onclick=()=>goto('relationships',b.dataset.vizRecord));
 document.querySelectorAll('[data-viz-location]').forEach(b=>b.onclick=()=>{
   const site=b.dataset.vizLocation;const r=rows.find(x=>isTransfer(x)&&name(x,'Receiver')===site);
   if(r)goto('geography',r.Relationship_ID);else goto('geography');
 });
 document.querySelectorAll('[data-viz-audit]').forEach(b=>b.onclick=()=>{
   goto('relationships');
   const search=$('search');if(search){search.value=b.dataset.vizAudit==='Not classified in the November 22 audit'?'':b.dataset.vizAudit;drawLedger(search.value,'all')}
 });
};
overviewPage=analysisHome;


/* Source-of-truth research synthesis: November 29 master (65 sheets, 54 relationship rows).
   The November 28 57-row export is retained strictly as a historical drill-down,
   never substituted for the current master. */
const MASTER_20261130={
 sheets:74,relationships:55,
 bel:{restricted:79,own:8,incoming:71,manager:1,senders:[
 {name:'Park Summit',units:24,id:'P2B-T-001',quality:'Recorded allocation'},
 {name:'The Lindley',units:35,id:'P2B-T-008',quality:'Recorded allocation'},
 {name:'Denizen · 3840 Sixth',units:4,id:'P2B-T-007',quality:'Administrative reconciliation'},
 {name:'2426 Fourth',units:1,id:'',quality:'Administrative reconciliation'},
 {name:'Mission Village · 3241',units:3,id:'',quality:'Administrative reconciliation'},
 {name:'Mission Village · 3222',units:2,id:'',quality:'Administrative reconciliation'},
 {name:'Mission Village · 2696',units:2,id:'',quality:'Administrative reconciliation'}]},
 refuge:{total:41,senders:[
 {name:'3930 Cleveland / Kanso',units:21,id:'P2B-T-1009',quality:'Documented administrative link'},
 {name:'Flora + Fauna',units:14,id:'P2B-T-012',quality:'High-confidence inference'},
 {name:'Apollo',units:6,id:'P2B-T-011',quality:'Very-high-confidence inference'}]}
};
function masterChartInfo(title,answer,method){return '<div class="master-chart-title"><div class="micro-label">RESEARCH QUESTION</div><h2>'+esc(title)+'</h2><p>'+answer+'</p></div>'}
function belDiagram(){
 const b=MASTER_20261130.bel,heights=b.senders.map(x=>x.units*3.75),sum=b.senders.reduce((a,x)=>a+x.units,0),
 y0=20,scale=4.2;
 let y=y0;
 const links=b.senders.map((x,i)=>{
  const h=Math.max(5,x.units*scale);
  const y1=y+h/2;
  const dy=38+(i*34)-y1;
  const path='<path d="M 332 '+y1+' C 493 '+y1+', 509 '+(y1+dy)+', 664 '+(y1+dy)+'" stroke="'+(i<2?'#b6dcd4':'#d3c5ab')+'" stroke-width="'+Math.max(2,x.units*3.15)+'" stroke-opacity=".46" fill="none"/>';
  y+=h+14;
  return path;
 }).join('');
 return '<div class="bel-visual"><div class="bel-senders">'+b.senders.map(x=>'<div class="bel-sender"><span>'+esc(x.name)+'</span><b>'+x.units+'</b></div>').join('')+'</div><div class="bel-canvas"><svg viewBox="0 0 740 480" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bflow" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#a6d7d0"/><stop offset="1" stop-color="#b6a892"/></linearGradient></defs><path d="M 15 36 L 740 36" stroke="#556165" stroke-dasharray="2 9" opacity=".6"/>'+links+'</svg><div class="bel-receiver"><span>THE BEL</span><strong>71</strong><small>incoming restricted units</small></div></div></div><div class="bel-bottom"><span>8 units · The Bel’s own CCHS obligation</span><span>71 transferred-in + 8 own = <b>79 restricted</b></span><span>1 manager unit, unrestricted</span></div>';
}
function refugeDiagram(){
 const senders=MASTER_20261130.refuge.senders;
 return '<div class="refuge-diagram"><div class="refuge-senders">'+senders.map((x,i)=>'<button type="button" class="refuge-sender" data-current-sender="'+esc(x.name)+'"><span class="refuge-number">0'+(i+1)+'</span><span class="refuge-name">'+esc(x.name)+'<small>'+esc(x.quality)+'</small></span><strong>'+x.units+' <small>units</small></strong></button>').join('')+'</div><div class="refuge-links" aria-hidden="true"><svg viewBox="0 0 180 300" preserveAspectRatio="none"><path d="M 0 47 C 88 47, 91 150, 180 150" /><path d="M 0 150 C 88 150, 91 150, 180 150"/><path d="M 0 252 C 88 252, 91 150, 180 150"/></svg></div><div class="refuge-receiver"><span>THE REFUGE / AMANI</span><strong>41</strong><small>reported incoming units</small><span class="residual">Unallocated arithmetic residual <b>0</b></span></div></div>';
}
function masterHomepage(){
 const bel=MASTER_20261130.bel, refuge=MASTER_20261130.refuge;
 return '<section class="research-cover"><div class="research-kicker">PERMITTED TO BUILD <span>—</span> SAN DIEGO HOUSING ACCOUNTABILITY</div><div class="research-cover-grid"><div><h1>Where do the affordable homes <em>actually land?</em></h1><p>The obligation starts at one project. The receiving units may be somewhere else. This research follows the money, the legal records, and the geography without confusing a permitted unit with a completed home.</p><div class="research-buttons"><button class="primary-link" data-target="geography">Explore the geography ↗</button><button class="quiet-link" data-target="relationships">Open historical row-level evidence ↗</button></div></div><div class="cover-figure"><span>MASTER RECONCILIATION · 30 NOV 2026</span><strong>55</strong><span>current query-base / relationship rows</span><div><b>74</b><small>master workbook sheets, including evidence, financial and recorder records</small></div></div></div></section>'+
 '<section class="master-section"><div class="section-index">01 / THE BEL</div>'+masterChartInfo('Where did The Bel’s 79 restricted apartments come from?','<strong>All 79 are accounted for:</strong> 71 incoming units attributed to seven origin projects, plus eight of The Bel’s own. The allocation residual is zero; the remaining question concerns sender-specific legal confirmation and occupancy.','')+'<div class="master-viz">'+belDiagram()+'</div><div class="chart-explanation"><div><b>Answer</b><p>Seven sending projects account for the 71 incoming units. Park Summit (24) and The Lindley (35) account for 59 of them. The remaining 12 come from Denizen, 2426 Fourth, and three Mission Village addresses.</p></div><div><b>What this does not establish</b><p>The arithmetic is reconciled. The executed sender-specific instruments and actual occupied-unit allocation require separate verification. The receiver’s grand opening does not prove every assigned unit was occupied.</p></div></div><details class="source-foot"><summary>How the 79 units were reconciled · source and method</summary><p>November 30 expanded master, Findings Register F-03 and Relationship Ledger. 24 + 35 + 4 + 1 + 3 + 2 + 2 = 71 incoming; 71 + 8 own = 79 restricted. The unrestricted manager apartment is excluded. The 2026 SDHC grand-opening report corroborates 79 restricted apartments and one manager unit; sender-level credit is not established by that announcement.</p></details></section>'+
 '<section class="master-section"><div class="section-index">02 / THE REFUGE</div>'+masterChartInfo('Which three developments account for the 41 units sent to The Refuge?','<strong>The analytic allocation is complete:</strong> 21 Cleveland/Kanso, 14 Flora + Fauna and six Apollo. Their evidentiary confidence differs. Rowyn is retained only as a superseded historical candidate.','')+'<div class="master-viz">'+refugeDiagram()+'</div><div class="chart-explanation"><div><b>Answer</b><p>The 21 Cleveland units are included in the 41-unit total, not added to it. The other 20 are attributed analytically to Flora + Fauna and Apollo.</p></div><div><b>Evidence boundary</b><p>Cleveland is an administratively documented connection. Flora + Fauna and Apollo remain high-confidence research identifications pending direct receiver-naming executed documents.</p></div></div><details class="source-foot"><summary>How the 41 units were reconciled · source and method</summary><p>November 29 master Findings Register F-01 and F-02; Relationship Ledger P2B-T-005, P2B-T-1009, P2B-T-011 and P2B-T-012; Recorder Evidence 2026-11-29. 21 + 14 + 6 = 41, with no residual. P2B-T-013 (Rowyn) is explicitly superseded as a current sender inference.</p></details></section>'+
 '<section class="master-section master-question-grid"><div><div class="section-index">03 / DELIVERY EVIDENCE</div><h2>Does identifying an allocation prove housing was delivered?</h2><p class="master-standfirst"><strong>No.</strong> An assigned obligation, executed covenant, completed building, and occupied restricted unit are distinct outcomes. A receiving project’s opening demonstrates something different from the legal fulfillment of each sender’s specific allocation.</p><div class="delivery-rail"><div><span>01</span><b>Origin & obligation</b><small>Permit or program record</small></div><div><span>02</span><b>Receiving allocation</b><small>Administrative or executed agreement</small></div><div><span>03</span><b>Building completion</b><small>Opening / certificate evidence</small></div><div><span>04</span><b>Unit occupancy</b><small>Unit-level schedule and verification</small></div></div></div><div class="master-verification"><div class="micro-label">EVIDENCE STATUS IS NOT A PRODUCTION RATE</div><h3>Accounting can be closed while legal or delivery verification remains open.</h3><p>The Bel’s 79-unit composition is arithmetically reconciled and the building opened in June 2026. Individual sender-to-unit legal credit and occupancy are not established by the opening alone.</p><p>The Refuge’s 41-unit sender arithmetic is also reconciled, but the governing instrument evidence differs by sender.</p></div></section>'+
 '<section class="master-section"><div class="section-index">04 / SPATIAL COMPARISON</div><h2>How does the geography change when affordability moves?</h2><p class="master-standfirst">Examine the origin and receiving coordinates, community-plan boundaries, proximity rings, and receiver concentration together. The map draws geographic relationships—not travel routes, transfers proved by proximity, or verified occupancy.</p>'+mapShell()+'</section>'+
 '<div class="master-version-note"><b>Data lineage:</b> The front-page allocations and primary query totals come from the 74-sheet <i>Permitted_to_Build_MASTER_IBA643_PRIORITY_ENTITY_EXPANDED_2026-11-30.xlsx</i>. The map, ledger and downloadable CSV now share the synchronized December 1, 2026 current 55-row query base. The historical November 28 export is separately archived. The public map can plot a full connection only for coordinate-complete pairs; known sender allocations remain available in the source list.</div>';
}
overviewPage=masterHomepage;
const masterBind=bindCommon;
bindCommon=function(){
 masterBind();
 document.querySelectorAll('[data-current-sender]').forEach(x=>x.onclick=()=>{const id=x.dataset.currentSender.includes('Cleveland')?'P2B-T-1009':x.dataset.currentSender.includes('Flora')?'P2B-T-012':'P2B-T-011';goto('relationships',id)});
};


/* December 1 corrective geography: no-key basemaps, stable filter state,
   source-differentiated status and tract-scale 2026 opportunity context. */
const OPP_2026_URL='https://services6.arcgis.com/yCArG7wGXGyWLqav/arcgis/rest/services/TCAC_Opportunity_Areas_2026/FeatureServer/2/query';
let opportunityGeo=null,oppLoadPromise=null,baseLayer=null,geoRender=null,geoMode='core',geoSelection=null;
const TIER_COLORS={'Highest Resource':'#d0d8ec','High Resource':'#a5b5d3','Moderate Resource':'#798eae','Low Resource':'#536783','High Segregation & Poverty':'#394960','Missing/Insufficient Data':'#424b57'};
function opportunityTier(f){return String(f?.properties?.oppcat??f?.properties?.OPPCAT??'Missing/Insufficient Data')}
function loadOpportunity(){
 if(opportunityGeo)return Promise.resolve(opportunityGeo);
 if(oppLoadPromise)return oppLoadPromise;
 const box={xmin:-117.41,ymin:32.58,xmax:-116.85,ymax:33.12,spatialReference:{wkid:4326}};
 const u=new URL(OPP_2026_URL);u.searchParams.set('where',"county_name='San Diego'");u.searchParams.set('geometry',JSON.stringify(box));u.searchParams.set('geometryType','esriGeometryEnvelope');u.searchParams.set('spatialRel','esriSpatialRelIntersects');u.searchParams.set('outFields','oppcat,county_name');u.searchParams.set('outSR','4326');u.searchParams.set('returnGeometry','true');u.searchParams.set('geometryPrecision','5');u.searchParams.set('maxRecordCountFactor','3');u.searchParams.set('f','geojson');
 oppLoadPromise=fetch(u.toString()).then(async r=>{if(!r.ok)throw Error('Opportunity GIS service '+r.status);const d=await r.json();if(!d.features||!d.features.length)throw Error('Opportunity GIS service returned no tract polygons');opportunityGeo=d;return d}).catch(e=>{oppLoadPromise=null;throw e});return oppLoadPromise;
}
function mapCoverage(){
 const t=totals().transfer,linked=t.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));
 let missingSender=0,missingReceiver=0,missingBoth=0;
 for(const r of t){const a=!!coord(r,'Sender'),b=!!coord(r,'Receiver');if(a&&b)continue;if(!a&&!b)missingBoth++;else if(!a)missingSender++;else missingReceiver++}
 return {total:t.length,mapped:linked.length,missingSender,missingReceiver,missingBoth};
}
function coveragePanel(){
 const c=mapCoverage(),pct=c.total?Math.round(c.mapped/c.total*100):0;
 return '<section class="map-coverage"><div class="map-cover-numbers"><div class="eyebrow">MAP COVERAGE · HISTORICAL NOV 28 EXPORT</div><strong>'+c.mapped+' <span>of '+c.total+'</span></strong><div class="coverage-meter"><span style="width:'+pct+'%"></span></div><p>'+pct+'% of transfer-related rows have a coordinate at each end. Incomplete GIS coverage is not evidence of noncompliance.</p></div><details class="coverage-why"><summary>Why are '+(c.total-c.mapped)+' connections unmapped?</summary><div>Sender coordinate absent: <b>'+c.missingSender+'</b></div><div>Receiver coordinate absent: <b>'+c.missingReceiver+'</b></div><div>Both coordinates absent: <b>'+c.missingBoth+'</b></div><p>These are coordinate-completeness categories. Missing latitude/longitude does not, by itself, prove an unmatched street address.</p><button type="button" class="secondary-button" id="unmapped-ledger">Inspect incomplete connections</button></details></section>'
}
const oldMapShell=mapShell;
mapShell=function(){
 let s=oldMapShell();
 s=s.replace('<option value="dark">Dark streets · labels</option>','<option value="dark">Dark · tonal topography (no key)</option>');
 s=s.replace('data-layer="concentration"','data-layer="opportunity"').replace('Receiving-site concentration by community','2026 TCAC/HCD tract opportunity');
 s=s.replace('<div class="group"><div class="group-title">EVIDENCE FILTER</div>',
 '<div class="group"><div class="group-title">MAP EXTENT</div><button type="button" id="cluster-view" class="secondary-button">Uptown / North Park</button> <button type="button" id="all-view" class="secondary-button">All mapped locations</button></div><div class="group"><div class="group-title">EVIDENCE FILTER</div>');
 s=s.replace('<p id="map-count" class="note"></p>','<p id="map-count" class="note" aria-live="polite"></p><p id="opportunity-state" class="note"></p><a class="source-link" href="https://www.treasurer.ca.gov/ctcac/opportunity/2026/" target="_blank" rel="noopener noreferrer">2026 TCAC/HCD official methodology and data ↗</a>');
 s=s.replace('<div class="group"><div class="group-title">READ THE MAP</div>', '<div class="group"><div class="group-title">READ THE MAP</div>');
 s=s.replace('Zoom changes symbol size moderately without changing underlying geography.','Symbols scale with zoom without recentering or resetting the map.');
 s=s.replace('<div class="map-layout">',coveragePanel()+'<div class="map-layout">');
 s=s.replace('<div id="map" role="img"','<div id="map"');
 s=s.replace('<div class="map-caption" id="map-caption">','<div id="map-legend" class="map-legend"><span>◆ Sending</span><span>● Receiving</span><span class="solid">━━ Relationship documented</span><span class="dashed">┄ Candidate / uncertain</span></div><div class="map-caption" id="map-caption">');
 return s;
};
function distinctEvidence(r){
 if(r.Relationship_ID==='P2B-T-008'||r.Relationship_ID==='P2B-T-001')return 'verified';
 return evidence(r);
}
function deliveryBadge(r){
 const s=(r.Delivery_Status||'').toLowerCase();
 if(/sender-specific|transfer-specific|not verified|not established|not independently|unknown|unverified|pending|not documented|not confirmed/i.test(s)||!s)return 'Unverified';
 if(/occupied|operating/i.test(s))return 'Site reported operating; sender units unverified';
 if(/completed|opened/i.test(s))return 'Site completed; allocation unverified';
 return 'Not independently verified';
}
function dualBadges(r){
 const rel=distinctEvidence(r),name=rel==='verified'?'Verified':rel==='conflicting'?'Conflicting':'Administrative / candidate';
 return '<div class="dual-status"><span class="status '+(rel==='verified'?'verified':rel==='conflicting'?'conflict':'')+'">Relationship: '+name+'</span><span class="status delivery-unverified">Delivery: '+esc(deliveryBadge(r))+'</span></div>';
}
const legacyDetail=detailHtml;
detailHtml=function(r){
 let s=legacyDetail(r);
 s=s.replace(/<span class="status [^"]*">[^<]*<\/span>/,dualBadges(r));
 s=s.replace('<h3>Audit treatment / conflict</h3>','<h3>Historical audit classification / potential discrepancy</h3>');
 s=s.replace('</details>','</details><p class="audit-note">Historical classification fields may describe an earlier source coding (including “On-site compliance” in a transfer row). These are not a current reassignment of the sending/receiving relationship. “Li receiver-linked” refers to an earlier receiver-linkage review label, not a separate legal pathway.</p>');
 if(r.Relationship_ID==='P2B-T-008')s+='<p class="audit-note"><strong>Reconciled finding:</strong> The Lindley’s 35 units are included in The Bel’s 71 incoming units. The 59 total attributed to The Lindley and Park Summit equals 35 + 24; those are not competing totals. Other project-count differences remain distinct from this allocation.</p>';
 return s;
};
const oldLedgerPage=ledgerPage;
ledgerPage=function(){
 let s=oldLedgerPage();
 s=s.replace('Current 55-row query-base snapshot, audited December 1.','Historical 57-row November 28 snapshot; the November 30 master holds 55 current query-base rows.');
 s=s.replace('<th>Evidence</th>','<th>Relationship / delivery evidence</th>');
 s=s.replace('<th>Audit / limitation</th>','<th>Historical audit category / limitation</th>');
 s=s.replace('</div><div class="panel wrap">','</div><div class="ledger-lineage">55 = Nov 30 master Query Base relationship/pathway rows · 57 = historical Nov 28 public export rows · 74 = sheets in Nov 30 master. These are different measures, not interchangeable totals.</div><div class="panel wrap">');
 return s;
};
const oldDrawLedger=drawLedger;
drawLedger=function(q='',type='all'){
 oldDrawLedger(q,type);
 document.querySelectorAll('#records tr[data-id]').forEach(tr=>{
  const r=rows.find(x=>x.Relationship_ID===tr.dataset.id),cells=tr.querySelectorAll('td');
  if(!r||cells.length<6)return;
  cells[4].innerHTML=dualBadges(r);
  const audit=clean(r.Audit_Classification_2026_11_22);
  cells[5].innerHTML='<span class="small">'+esc(audit==='Li receiver-linked relationship'?'Receiver-linked audit classification (historical)':audit||'No earlier audit category')+'</span>';
 });
};
function mapSource(){
 return {
  topographic:{url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',attribution:'Tiles © Esri / contributors',label:'Esri World Topographic Map'},
  dark:{url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',attribution:'Tiles © Esri / contributors',label:'Dark tonal topographic map (Esri raster)'},
  imagery:{url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',attribution:'Tiles © Esri / contributors',label:'Esri World Imagery'}
 }[mapState.basemap]||mapSourceFallback();
}
function mapSourceFallback(){return {url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',attribution:'Tiles © Esri / contributors',label:'Esri World Topographic Map'}}
function pointContext(pt){
 if(!opportunityGeo)return null;
 const f=opportunityGeo.features.find(f=>insideFeature(pt,f));
 return f?opportunityTier(f):null;
}
function mapStatusLine(filter){
 const c=mapCoverage();const subset=totals().transfer.filter(r=>filter==='all'||distinctEvidence(r)===filter);
 const mapped=subset.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));
 return {subset,mapped,label:mapped.length+' of '+subset.length+' selected transfer-related records mapped · '+(subset.length-mapped.length)+' missing one or both coordinate pairs'};
}
function drawMap(){
 if(!$('map')||typeof L==='undefined')return;
 const tiles=mapSource(), filteredClasses=['flows','senders','receivers','fee','rings','communities','opportunity'];
 map=L.map('map',{preferCanvas:true,scrollWheelZoom:true,zoomControl:true,zoomSnap:1,zoomDelta:1}).setView([32.749,-117.157],13);
 const tile=L.tileLayer(tiles.url,{attribution:tiles.attribution,maxZoom:19,keepBuffer:3,updateWhenIdle:true,crossOrigin:true}).addTo(map);map.getPane('tilePane').classList.toggle('map-dark-tiles',mapState.basemap==='dark');
 let siteLayer=L.layerGroup().addTo(map), arcLayer=L.layerGroup().addTo(map), contextLayer=L.layerGroup().addTo(map), ringLayer=L.layerGroup().addTo(map);
 const draw=()=>{
  if(!map)return;
  siteLayer.clearLayers();arcLayer.clearLayers();contextLayer.clearLayers();ringLayer.clearLayers();
  const selected=mapStatusLine(mapState.filter),found=selected.mapped,g=buildings();
  const zoom=map.getZoom(),radius=Math.max(3,Math.min(7,3+(zoom-10)*.55));
  const selectedIds=new Set(selected.subset.map(r=>r.Relationship_ID));const member=b=>b.records.filter(x=>selectedIds.has(x.Relationship_ID));
  const senders=g.filter(b=>b.side==='Sender'&&member(b).length);
  const receivers=g.filter(b=>b.side==='Receiver'&&member(b).length);
  const colorFor=r=>{if(mapState.opportunity&&opportunityGeo){const a=pointContext(coord(r,'Sender')),b=pointContext(coord(r,'Receiver'));const rank={'Low Resource':1,'Moderate Resource':2,'High Resource':3,'Highest Resource':4};if(rank[a]&&rank[b])return rank[b]>rank[a]?'#6edbb8':rank[b]<rank[a]?'#ee9c8d':'#d2d2ce'}const e=distinctEvidence(r);return e==='verified'?'#9fd8cf':e==='conflicting'?'#eea79d':'#e3b67c'};
  if(mapState.flows)for(const r of found){
    const a=coord(r,'Sender'),b=coord(r,'Receiver'),unitCount=num(r.Units_Transferred);
    let weight=unitCount===null?1.6:Math.min(6,1.6+Math.sqrt(Math.max(0,unitCount))*.52);
    const style={color:colorFor(r),weight,opacity:.8,dashArray:distinctEvidence(r)==='verified'?null:'6 6'};
    const line=L.polyline([a,b],style).addTo(arcLayer);
    line.bindTooltip(esc(r.Relationship_ID)+' · '+esc(researchLabel(r))+' · '+esc(r.Evidence_Status));
    line.on('click',()=>{focus=r.Relationship_ID;showGeoDetail(r)});
    const tangent=[b[0]-a[0],(b[1]-a[1])*Math.cos(b[0]*Math.PI/180)];
    const length=Math.hypot(...tangent)||1,angle=Math.atan2(tangent[1],tangent[0])*180/Math.PI;
    // Screen bearing is computed from projected map pixels, preserving visual direction under zoom.
    const pa=map.latLngToLayerPoint(a),pb=map.latLngToLayerPoint(b),rad=Math.atan2(pb.y-pa.y,pb.x-pa.x);
    const end=L.latLng(pb.y===pa.y?b:map.layerPointToLatLng([pa.x+(pb.x-pa.x)*.88,pa.y+(pb.y-pa.y)*.88]));
    const isMapPt=Array.isArray(end)?end:L.latLng(end);
    const p=map.layerPointToLatLng([pa.x+(pb.x-pa.x)*.87,pa.y+(pb.y-pa.y)*.87]);
    const dir=rad*180/Math.PI+90;
    L.marker(p,{interactive:false,icon:L.divIcon({className:'flow-arrow',html:'<span style="transform:rotate('+dir+'deg);color:'+colorFor(r)+'">▲</span>',iconSize:[12,12],iconAnchor:[6,6]})}).addTo(arcLayer);
  }
  const showSite=(b,receiver)=>{
   const n=member(b).length,c=receiver?'#93d6ce':'#e2b279';
   const mark=receiver?L.circleMarker(b.point,{radius:radius+1,weight:1.5,fillColor:c,color:'#182023',fillOpacity:.95}):L.marker(b.point,{icon:L.divIcon({className:'sender-icon',iconSize:[radius*3,radius*3],iconAnchor:[radius*1.5,radius*1.5],html:'<span class="sender-diamond" style="width:'+(radius*1.6)+'px;height:'+(radius*1.6)+'px;background:'+c+'"></span>'})});
   mark.addTo(siteLayer).bindTooltip(esc(b.name)+' · '+n+' associated record(s)').on('click',()=>{
     const set=member(b),r=set[0];if(!r)return;
     $('geo-detail').innerHTML='<div class="eyebrow">'+(receiver?'RECEIVING SITE':'ORIGIN SITE')+' · '+n+' ASSOCIATED RELATIONSHIP(S)</div><h2>'+esc(b.name)+'</h2>'+
      '<p class="note">All links to this location, deduplicated as one site:</p><div class="site-pathways">'+set.map(x=>'<button type="button" data-site-record="'+esc(x.Relationship_ID)+'">'+esc(x.Relationship_ID)+' · '+esc(name(x,receiver?'Sender':'Receiver'))+' · '+esc(unit(x))+'</button>').join('')+'</div>'+dualBadges(r);
     document.querySelectorAll('[data-site-record]').forEach(el=>el.onclick=()=>{const row=rows.find(x=>x.Relationship_ID===el.dataset.siteRecord);if(row)showGeoDetail(row)});
   });
  };
  if(mapState.receivers)receivers.forEach(b=>showSite(b,true));
  if(mapState.senders)senders.forEach(b=>showSite(b,false));
  if(mapState.fee)rows.filter(isFee).forEach(r=>{const p=coord(r,'Sender')||coord(r,'Receiver');if(p)L.circleMarker(p,{radius:3,weight:1,color:'#aaa1dc',fillOpacity:.6}).addTo(siteLayer).on('click',()=>showGeoDetail(r))});
  if(mapState.rings)receivers.forEach(b=>[1,3].forEach(km=>L.circle(b.point,{radius:1000*km,color:'#d5c19e',dashArray:'4 7',weight:1,fillOpacity:0,interactive:false}).addTo(ringLayer)));
  if(mapState.communities&&community)L.geoJSON(community,{style:{color:'#e2e4e0',weight:1,fillOpacity:.012,opacity:.45},onEachFeature:(f,l)=>l.bindTooltip(esc(featureName(f)))}).addTo(contextLayer);
  if(mapState.opportunity&&opportunityGeo){
    L.geoJSON(opportunityGeo,{style:f=>({color:'#bec6d3',weight:.4,opacity:.45,fillColor:TIER_COLORS[opportunityTier(f)]||'#424b57',fillOpacity:.43}),onEachFeature:(f,l)=>l.bindTooltip(esc(opportunityTier(f))+' · 2026 TCAC/HCD opportunity category')}).addTo(contextLayer);
    contextLayer.eachLayer(l=>l.bringToBack?.());siteLayer.eachLayer(l=>l.bringToFront?.());arcLayer.eachLayer(l=>l.bringToFront?.());
    const categorized=found.map(r=>({r,a:pointContext(coord(r,'Sender')),b:pointContext(coord(r,'Receiver'))})).filter(o=>o.a&&o.b);
    const directions=categorized.map(o=>o.a+' → '+o.b);
    $('opportunity-state').textContent=categorized.length+' mapped pairs have both 2026 tract categories. Opportunity is context, not delivery. '+(categorized.length?'Examples: '+directions.slice(0,2).join('; '):'');
  }else $('opportunity-state').textContent=mapState.opportunity?'Loading tract context…':'';
  $('map-count').textContent=selected.label;
  $('map-caption').textContent=mapSource().label+' · '+found.length+' current & analytically inferred connections shown · '+receivers.length+' unique receiving sites · straight lines are not routes; counts reflect current filter.';
 };
 let isDrawing=false;
 const safeDraw=()=>{if(!isDrawing){isDrawing=true;try{draw()}finally{isDrawing=false}}};
 map.on('zoomend',safeDraw);
 $('basemap').value=mapState.basemap;$('evidencefilter').value=mapState.filter;
 $('basemap').onchange=e=>{
  mapState.basemap=e.target.value;map.getPane('tilePane').classList.toggle('map-dark-tiles',mapState.basemap==='dark');const source=mapSource();tile.setUrl(source.url);tile.options.attribution=source.attribution;const attr=map.attributionControl;attr.removeAttribution(attr._attributions?Object.keys(attr._attributions)[0]:'');attr.addAttribution(source.attribution);safeDraw();
 };
 $('evidencefilter').onchange=e=>{mapState.filter=e.target.value;safeDraw()};
 document.querySelectorAll('[data-layer]').forEach(el=>{
  if(el.dataset.layer==='concentration'){el.closest('label').remove();return}
  if(el.dataset.layer==='opportunity')el.checked=!!mapState.opportunity;
  else el.checked=!!mapState[el.dataset.layer];
  el.onchange=async e=>{
    mapState[e.target.dataset.layer]=e.target.checked;
    if(e.target.dataset.layer==='opportunity'&&e.target.checked){
      $('opportunity-state').textContent='Loading 2026 census-tract opportunity polygons…';
      try{await loadOpportunity()}catch(ex){mapState.opportunity=false;e.target.checked=false;$('opportunity-state').textContent='Tract service unavailable: '+ex.message+'. No tier values were inferred.'}
    }
    safeDraw();
  };
 });
 $('cluster-view').onclick=()=>map.setView([32.745,-117.158],13,{animate:false});
 $('all-view').onclick=()=>{const pts=mapStatusLine(mapState.filter).mapped.flatMap(r=>[coord(r,'Sender'),coord(r,'Receiver')]);if(pts.length)map.fitBounds(pts,{padding:[45,45],maxZoom:13,animate:false})};
 const unmapped=$('unmapped-ledger');if(unmapped)unmapped.onclick=()=>{ledgerOnlyUnmapped=true;goto('relationships');const q=$('search');if(q){q.value='';drawLedger('','transfer')}};
 tile.on('tileerror',()=>{const note=$('map-caption');if(note&&!note.textContent.includes('tile'))note.textContent+=' · Basemap tile unavailable; other layers remain independently selectable.'});
 safeDraw();
 const chosen=currentMapRows().find(r=>r.Relationship_ID===focus);if(chosen)$('geo-detail').innerHTML=detailHtml(chosen);
}
const oldBelDiagram=belDiagram;
belDiagram=function(){
 const b=MASTER_20261130.bel,total=b.own+b.incoming;
 return '<div class="bel-reconciled"><div class="bel-total"><strong>79</strong><span>restricted apartments reconciled</span></div><div class="stacked-bel" role="img" aria-label="The Bel 79 restricted apartments: 24 Park Summit, 35 Lindley, 4 Denizen, 1 at 2426 Fourth, 3 and 2 and 2 from Mission Village sites, and 8 own units">'+b.senders.map((r,i)=>'<span class="bel-segment bel-'+i+'" style="flex:'+r.units+'" title="'+esc(r.name)+': '+r.units+' units">'+(r.units>=4?r.units:'')+'</span>').join('')+'<span class="bel-segment bel-own" style="flex:'+b.own+'">'+b.own+'</span></div><div class="bel-stacked-key">'+b.senders.map((r,i)=>'<div><span class="bel-key-dot bel-'+i+'"></span><span>'+esc(r.name)+'</span><strong>'+r.units+'</strong></div>').join('')+'<div><span class="bel-key-dot bel-own"></span><span>The Bel · own obligation</span><strong>8</strong></div></div><div class="bel-total-rail"><b>71 incoming</b><b>8 own</b><b>0 arithmetic residual</b><span>Manager unit separate</span></div></div>';
};


const MASTER_QUERY_20261130={
  queryRows:55,primaryRelationships:12,units:173,classifiedUnits:91,
  higher:57,same:24,lower:10,unclassifiedUnits:82,
  source:'Query Base 2026-11-30; 74-sheet expanded research master'
};
function sourceQuestion(){
 const d=MASTER_QUERY_20261130;
 return '<section class="master-section opportunity-story"><div class="section-index">04 / OPPORTUNITY CHANGE</div><h2>Do documented off-site units move toward higher-opportunity areas?</h2><p class="master-standfirst"><strong>In the current comparable subset, yes for 57 units.</strong> Of 173 quantified current primary relationship units, 91 have comparable origin and receiver resource classifications: 57 are associated with an improvement, 24 stay within the same category, and 10 indicate a reduction. The remaining 82 are not classified comparably and must not be treated as unchanged.</p><div class="opp-numbers"><div><span>PRIMARY QUANTIFIED UNITS</span><strong>173</strong><small>12 current primary relationship rows; includes 2 rows without quantified units</small></div><div><span>COMPARABLE OPPORTUNITY CLASSIFICATION</span><strong>91</strong><small>52.6% of the 173 units</small></div><div><span>WITHOUT A COMPARABLE OPPORTUNITY PAIR</span><strong>82</strong><small>Do not infer direction</small></div></div><div class="opp-bars" role="img" aria-label="Of 91 comparable units 57 improve in resource classification, 24 stay the same, and 10 decline"><div style="flex:57" class="opp-positive"><b>57</b><span>Higher tier</span></div><div style="flex:24" class="opp-neutral"><b>24</b><span>Same tier</span></div><div style="flex:10" class="opp-negative"><b>10</b><span>Lower tier</span></div></div><p class="note">This describes classified allocated units, not completed or occupied housing. The November 30 workbook carries a research opportunity crosswalk; the new interactive 2026 TCAC/HCD tract layer is provided separately and must not be presumed to validate every historical classification.</p><details class="source-foot"><summary>Definitions, classifications and limitations</summary><p>Latest available 74-sheet integrated master, Query Base 2026-11-30 and executive analysis of November 30: 173 quantified units in current primary transfer query (12 relationship rows); 91 units comparable on the existing opportunity crosswalk. Improvement: 22 Quince → Ladera and 35 Lindley → The Bel. Same tier: 24 Park Summit → The Bel. Decline: 10 Twain → ShoreLINE. The other 82 allocated units lack comparable pairs in that analysis. Classification vintage, geocoding joins and sender parcel identity require row-level validation against the adopted 2026 CTCAC/HCD map before these figures can be called a finalized 2026 classification.</p></details></section>'
}
const masterHomeBeforeOpportunity=masterHomepage;
masterHomepage=function(){
 let html=masterHomeBeforeOpportunity();
 const anchor='<section class="master-section"><div class="section-index">04 / SPATIAL COMPARISON</div>';
 html=html.replace(anchor,sourceQuestion()+anchor.replace('04 / SPATIAL','05 / SPATIAL'));
 return html;
};
const masterMethodsPrior=methodsPage;
methodsPage=function(){
 return '<section class="ledger-lineage"><strong>Current master:</strong> 74-sheet expanded workbook dated November 30, 2026, with 55 Query Base rows, 12 current primary relationships and 173 quantified primary units. <strong>Current public ledger:</strong> 55 synchronized rows dated December 1; the earlier 57-row export is archived, not the live source. The 55 rows include 12 primary current relationships and contextual compliance/fee rows. Opportunity classifications shown in the homepage derive from the November 30 query base; tract overlay uses the adopted 2026 data and may have different GIS joins.</section>'+masterMethodsPrior();
};
let ledgerOnlyUnmapped=false;
const drillLedger=drawLedger;
drawLedger=function(q='',type='all'){
 drillLedger(q,type);
 const filter=$('evidence-drill'),recv=$('receiver-drill'),unmapped=$('unmapped-drill');
 let shown=0;
 document.querySelectorAll('#records tr[data-id]').forEach(tr=>{
  const r=rows.find(x=>x.Relationship_ID===tr.dataset.id);
  if(!r)return;
  const hide=(filter&&filter.value!=='all'&&distinctEvidence(r)!==filter.value)||(recv&&recv.value!=='all'&&name(r,'Receiver')!==recv.value)||
  ((unmapped?.checked||ledgerOnlyUnmapped)&&(!isTransfer(r)||coord(r,'Sender')&&coord(r,'Receiver')));
  tr.hidden=!!hide;
  if(!hide)shown++;
 });
 const res=$('results');if(res)res.textContent=shown+' shown of '+rows.length+' historical records';
};
const priorLedgerPageEnhanced=ledgerPage;
ledgerPage=function(){
 let html=priorLedgerPageEnhanced();
 html=html.replace('<span id="results" class="small"></span>',
 '<select id="evidence-drill" aria-label="Relationship evidence filter"><option value="all">All relationship evidence</option><option value="verified">Verified</option><option value="unverified">Administrative / candidate</option><option value="conflicting">Conflicting</option></select><select id="receiver-drill" aria-label="Receiving site filter"><option value="all">All receiving sites</option>'+[...new Set(rows.filter(isTransfer).map(r=>name(r,'Receiver')))].sort().map(n=>'<option>'+esc(n)+'</option>').join('')+'</select><label class="ledger-check"><input type="checkbox" id="unmapped-drill" '+(ledgerOnlyUnmapped?'checked':'')+'> Missing map coordinate(s)</label><span id="results" class="small"></span>');
 return html;
};
overviewPage=masterHomepage;
const bindForLedger=bindCommon;
bindCommon=function(){
 bindForLedger();
 for(const id of ['evidence-drill','receiver-drill','unmapped-drill']){
  const el=$(id);
  if(el)el.onchange=()=>{if(id==='unmapped-drill')ledgerOnlyUnmapped=el.checked;drawLedger($('search')?.value||'',$('typefilter')?.value||'all')};
 }
};


/* Current November 30 primary query and December 1 geography correction.
   Do not confuse the historical 57-row CSV with the controlling 55-row query base. */
const CURRENT_PRIMARY_20261130=[
['P2B-T-001','Park Summit','The Bel',24,32.7406387,-117.159756,32.7490441,-117.1571245,'Verified'],
['P2B-T-004','Twain Avenue sender','ShoreLINE',10,32.7422706,-117.180823,32.7809443,-117.0976246,'Verified'],
['P2B-T-003','Digital-Columbia & A TMW','1267 Eleventh Avenue',15,32.71845848,-117.16765135,32.71858348,-117.15440258,'Verified'],
['P2B-T-006','Quince Apartments','Ladera',22,32.7385668,-117.1618923,32.916377,-117.1117945,'Verified'],
['P2B-T-008','The Lindley','The Bel',35,32.7193573,-117.1671165,32.7490441,-117.1571245,'Verified'],
['P2B-T-009','9040 Friars Road','Ladera',10,null,null,32.916377,-117.1117945,'Documented administrative link'],
['P2B-T-010','4016 Third','Ladera',13,null,null,32.916377,-117.1117945,'Documented administrative link'],
['P2B-T-1009','3930 Cleveland Avenue','The Refuge',21,null,null,32.74588099,-117.12982846,'Verified — direct DSD administrative link'],
['P2B-T-1010','6253 Montezuma','6204 and 6206 Hobart Street',2,null,null,null,null,'Confirmed City permit R-313815: receiving addresses named; completion separate'],
['P2B-T-1011','Terrasini','Terrasini',21,null,null,null,null,'Documented administrative relationship'],
['P2B-T-1012','3505 Fifth Avenue','3990 Cleveland Avenue',null,null,null,null,null,'Documented administrative relationship; units not yet quantified'],
['P2B-T-1016','1200 Front Street','715 15th Street',null,null,null,null,null,'Documented administrative note; units not yet quantified']
];
const CURRENT_INFERRED_20261130=[
 ['P2B-T-011','Apollo','The Refuge / Amani',32.7357064,-117.1610850,32.745881,-117.1298285,'Inferred — very high confidence',6],
 ['P2B-T-012','Flora + Fauna','The Refuge / Amani',32.7280461,-117.1608094,32.745881,-117.1298285,'Inferred — high confidence',14]
];
function currentPrimaryMapRows(){
 return CURRENT_PRIMARY_20261130.map(d=>{
 const old=rows.find(r=>r.Relationship_ID===d[0])||{};
 return {...old,Relationship_ID:d[0],Record_Type:'Transfer relationship · current primary query',Sender_Project_Name:d[1],Receiver_Project_Name:d[2],Units_Transferred:d[3]==null?'':String(d[3]),Sender_Latitude:d[4]??'',Sender_Longitude:d[5]??'',Receiver_Latitude:d[6]??'',Receiver_Longitude:d[7]??'',Evidence_Status:d[8],Relationship_Status:'Current primary documented relationship per November 30 Query Base; inspect source details and any unresolved legal schedule.',Evidence_Summary:'Current November 30 Query Base: '+d[1]+' → '+d[2]+'; '+(d[3]==null?'individual unit quantity not established':d[3]+' quantified units')+'. Evidence: '+d[8]+'. Historical detailed records may preserve superseded classifications.',Current_Primary_Query:true};
 });
}
function currentMapRows(){
 return [...currentPrimaryMapRows(),...CURRENT_INFERRED_20261130.map(d=>{
 const old=rows.find(r=>r.Relationship_ID===d[0])||{};
 return {...old,Relationship_ID:d[0],Record_Type:'Research-inferred sender · not current primary query',Sender_Project_Name:d[1],Receiver_Project_Name:d[2],Sender_Latitude:d[3],Sender_Longitude:d[4],Receiver_Latitude:d[5],Receiver_Longitude:d[6],Evidence_Status:d[7],Units_Transferred:'',Analytical_Unit_Attribution:d[8],Current_Primary_Query:false};
 })];
}
function researchLabel(r){return r.Analytical_Unit_Attribution!=null?r.Analytical_Unit_Attribution+' analytically attributed units; executed credit unverified':unit(r)}
const oldGeoBuildings=buildings;
buildings=function(){
 const m=new Map();
 for(const r of currentMapRows())for(const side of ['Sender','Receiver']){
 const pt=coord(r,side);if(!pt)continue;
 const key=side+'|'+groupKey(r,side);if(!m.has(key))m.set(key,{point:pt,side,name:name(r,side),records:[]});m.get(key).records.push(r)
 }
 return [...m.values()];
};
mapCoverage=function(){
 const t=currentPrimaryMapRows(),linked=t.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));
 let missingSender=0,missingReceiver=0,missingBoth=0;
 for(const r of t){const a=!!coord(r,'Sender'),b=!!coord(r,'Receiver');if(a&&b)continue;if(!a&&!b)missingBoth++;else if(!a)missingSender++;else missingReceiver++}
 return {total:t.length,mapped:linked.length,missingSender,missingReceiver,missingBoth}
};
mapStatusLine=function(filter){
 const subset=currentMapRows().filter(r=>filter==='all'||distinctEvidence(r)===filter);
 const mapped=subset.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));
 return {subset,mapped,label:mapped.length+' of '+subset.length+' selected current primary + research-inferred links mapped. Primary coverage: '+mapCoverage().mapped+' of '+mapCoverage().total+'. '+(subset.length-mapped.length)+' selected rows lack one/both coordinates.'};
};
const oldCoveragePanel=coveragePanel;
coveragePanel=function(){
 const s=oldCoveragePanel();
 return s.replace('HISTORICAL NOV 28 EXPORT','NOV 30 CURRENT PRIMARY QUERY').replace('transfer-related rows have a coordinate at each end','primary transfer relationships have a coordinate at each end').replace('</section>','<p class="coverage-context">Additional mapped research inferences: Apollo (6) and Flora + Fauna (14). Rowyn is superseded and is not drawn. Cleveland/Kanso 21 is accounted for but lacks a verified coordinate pair in the current master.</p></section>');
};
const previousMapShellCurrent=mapShell;
mapShell=function(){
 return previousMapShellCurrent().replace('the existing municipal geography','the municipal geography').replace('All transfer evidence','Current primary + research senders');
};
const trackData=[
 {name:'The Bel',total:79,incoming:71,own:8,stage:'Completed / opened June 2026',occupied:'Exact sender-linked occupancy not established',confidence:'Seven origins reconciled arithmetically'},
 {name:'The Refuge / Amani',total:77,incoming:41,own:3,stage:'Opening / CO not independently verified',occupied:'No sender-level occupied-unit count established',confidence:'21 documented administrative + 14 / 6 inferred'},
 {name:'Ladera',total:89,incoming:45,own:null,stage:'No completion proof from administrative links',occupied:'Not verified',confidence:'22 Quince + 10 Friars + 13 Third reported; legal schedule pending'},
 {name:'ShoreLINE',total:124,incoming:10,own:null,stage:'Completed / operating reported',occupied:'Individual sender unit occupancy not established',confidence:'Twain administrative relationship'}
];
function deliveryTracker(){
 return '<section class="master-section"><div class="section-index">04 / RECEIVING-SITE FULFILLMENT</div><h2>Do credited obligations correspond to completed, occupied housing?</h2><p class="master-standfirst"><strong>Not necessarily.</strong> The quantified receiving inventory and the verified delivery stage are different denominators. A “not verified” occupancy finding does not mean zero residents.</p><div class="receiver-tracker">'+trackData.map(x=>'<article><div class="tracker-heading"><h3>'+esc(x.name)+'</h3><span class="status delivery-unverified">'+esc(x.stage)+'</span></div><div class="tracker-metrics"><div><strong>'+x.total+'</strong><span>Restricted apartments at receiver</span></div><div><strong>'+x.incoming+'</strong><span>Referenced / attributed incoming units</span></div></div><div class="tracker-bars"><span style="width:'+Math.min(100,100*x.incoming/x.total)+'%"></span></div><p>'+esc(x.confidence)+'</p><p class="tracker-occupancy"><b>Occupancy verification:</b> '+esc(x.occupied)+'</p></article>').join('')+'</div><details class="source-foot"><summary>Receiver totals and limits</summary><p>November 30 expanded master, Receiver Concentration and Fulfillment Status. The Bel 79 restricted / 71 incoming / 8 own (manager separate). The Refuge 77 restricted / 41 incoming / 3 own (remaining restricted capacity is not automatically another sender). Ladera 89 restricted / 45 administratively referenced incoming. ShoreLINE 124 restricted / 10 referenced Twain units. The bars show referenced incoming divided by restricted site inventory; the ratio is not an occupancy or delivery percentage.</p></details></section>'
}
const masterHomeWithCurrentGeo=masterHomepage;
masterHomepage=function(){
 const s=masterHomeWithCurrentGeo();
 const anchor='<section class="master-section"><div class="section-index">05 / SPATIAL COMPARISON</div>';
 return s.replace(anchor,deliveryTracker()+anchor.replace('05 / SPATIAL','06 / SPATIAL'));
};
overviewPage=masterHomepage;


const priorReconciliationEvidence=distinctEvidence;
distinctEvidence=function(r){
 if(r.Current_Primary_Query){
  const v=clean(r.Evidence_Status).toLowerCase();
  if(v.startsWith('verified')||v.startsWith('confirmed'))return 'verified';
  if(v.includes('conflict'))return 'conflicting';
  return 'unverified';
 }
 if(r.Analytical_Unit_Attribution!=null)return 'unverified';
 return priorReconciliationEvidence(r);
};


/* Dec 1 evidence-first publication rules: locations are not claims about occupancy. */
const CITATION_NOTES_20261201={
 'P2B-T-003':{source:'https://geo.sandag.org/server/rest/services/Hosted/Address_Points/FeatureServer/0',detail:'Matched the ledger address 1267 Eleventh Avenue to the same project’s recorded GIS alias, 1267 11th Avenue (source GIS point).'},
 'P2B-T-1010':{source:'https://docs.sandiego.gov/council_reso_ordinance/rao2021/r-313815.pdf',detail:'City Council Resolution R-313815 adopted December 7, 2021 specifies two off-site units from 6253–6273 Montezuma Road at 6204 and 6206 Hobart Street, receiving Project 642574 / building permit 2318052. Later occupancy and final instrument inspection are separate.'},
 'P2B-T-1012':{source:'https://website-prod.treasurer.ca.gov/sites/default/files/ctcac/CA-26-454_SR.pdf',detail:'Current receiving project: Promenade Apartments, 3990 Cleveland Avenue, 95 total units including 94 restricted and one manager unit. May 12, 2026 CTCAC staff report projected November 2026–November 2028 construction. The tax-credit report corroborates receiving-site development identity; it does not independently name 3505 Fifth as a legal sender.'},
 'P2B-T-001':{source:'https://sdhc.org/news-release/the-bel-grand-opening/',detail:'Park Summit: 24 units among seven documented sending developments contributing 71 incoming units to The Bel; the 2026 site opening corroborates 79 restricted homes at the receiver.'},
 'P2B-T-008':{source:'https://sdhc.org/news-release/the-bel-grand-opening/',detail:'The Lindley: 35 units among seven documented sending developments contributing 71 incoming units to The Bel; the 2026 site opening is separate from occupancy of each assigned unit.'}
};
const auditMapDetails=detailHtml;
detailHtml=function(r){
 let out=auditMapDetails(r);
 const cite=CITATION_NOTES_20261201[r.Relationship_ID];
 if(cite)out+='<div class="source-spotlight"><b>Current source-grounded finding</b><p>'+esc(cite.detail)+'</p><a target="_blank" rel="noopener noreferrer" href="'+esc(cite.source)+'">Read primary geographic or agency record ↗</a></div>';
 if(r.Current_Primary_Query)out=out.replace('Delivery: Unverified','Delivery: Verify sender-specific fulfillment separately');
 return out;
};
const beforeMapShellEvidence=mapShell;
mapShell=function(){
 const s=beforeMapShellEvidence();
 return s.replace('<div class="map-layout">','<div class="map-layout">').replace('</div></div></div>','</div></div></div>');
};
const previousMapDrawEvidence=drawMap;
drawMap=function(){
 previousMapDrawEvidence();
 if(!$('map'))return;
 const holder=$('map').closest('.map-wrap');
 const parent=holder?.parentElement;
 if(!parent)return;
 let panel=parent.querySelector('#source-pathway-panel');
 if(!panel){
   panel=document.createElement('section');panel.id='source-pathway-panel';panel.className='source-pathway-panel';parent.appendChild(panel);
 }
 const q=currentPrimaryMapRows(),mapped=q.filter(r=>coord(r,'Sender')&&coord(r,'Receiver')).length;
 panel.innerHTML='<div class="section-index">SOURCE-NAMED PATHWAYS · NOT LIMITED TO COMPLETE GIS PAIRS</div><h3>What do the records say, including addresses still being matched?</h3><p class="note">All '+q.length+' primary links are included below. '+mapped+' have both mapped points; the remainder retain their named addresses and allocated quantities. A missing coordinate never cancels a source-established connection.</p>'+
 '<div class="pathway-list">'+q.map(r=>{
 const enough=!!coord(r,'Sender')&&!!coord(r,'Receiver');
 const state=enough?'Both points joined':coord(r,'Sender')||coord(r,'Receiver')?'One endpoint joined':'Addresses documented · GIS join pending';
 const confidence=distinctEvidence(r)==='verified'?'Source-supported':'Administrative / source-supported';
 return '<button type="button" class="pathway-record" data-current-path="'+esc(r.Relationship_ID)+'"><div class="pathway-head"><b>'+esc(r.Relationship_ID)+'</b><span class="status '+(enough?'verified':'')+'">'+esc(state)+'</span></div><div>'+esc(name(r,'Sender'))+' <span class="arrow-inline">→</span> '+esc(name(r,'Receiver'))+'</div><small>'+esc(unit(r))+' · '+esc(confidence)+'</small></button>';
 }).join('')+'</div>';
 parent.querySelectorAll('[data-current-path]').forEach(b=>b.onclick=()=>{
 const r=currentPrimaryMapRows().find(x=>x.Relationship_ID===b.dataset.currentPath);
 if(r){focus=r.Relationship_ID;showGeoDetail(r)}
 });
};
const oldBelHeadline=masterHomepage;
masterHomepage=function(){
 let html=oldBelHeadline();
 html=html.replace('71 incoming units attributed to seven origin projects, plus eight of The Bel’s own. The allocation residual is zero; the remaining question concerns sender-specific legal confirmation and occupancy.',
 'All seven sending developments are documented in the reconciled research ledger: 71 incoming units, plus eight restricted units of The Bel’s own, equals 79 restricted. The sender accounting residual is zero. Occupancy is a separate evidence field.');
 html=html.replace('Seven sending projects account for the 71 incoming units. Park Summit (24) and The Lindley (35) account for 59 of them. The remaining 12 come from Denizen, 2426 Fourth, and three Mission Village addresses.',
 'The documented seven-sender allocation is 24 Park Summit + 35 The Lindley + 4 Denizen + 1 at 2426 Fourth Avenue + 3 at Mission Village 3241 + 2 at Mission Village 3222 + 2 at Mission Village 2696 = 71 incoming units. All seven senders are identified; no sender allocation remains unexplained.');
 html=html.replace('November 30 expanded master, Findings Register F-03 and Relationship Ledger.',
 'November 22–30 reconciled master, Relationship Ledger, Findings Register, City/SDHC source trail. SDHC HCR23-058 independently supports Park Summit and The Lindley; the full seven-sender reconciliation draws on the combined City/SDHC administrative record. Distinguish individual source provenance from identification or allocation certainty.');
 html=html.replace('The Bel 79 restricted / 71 incoming / 8 own','The Bel 79 restricted / 71 incoming from seven documented sending developments / 8 own');
 html=html.replace('The Bel 79 restricted','The Bel 79 restricted');
 return html;
};
overviewPage=masterHomepage;


/* CONTROLLING RECONCILIATION — Bel: seven known sending developments, 71 incoming.
   Distinct source documents have varying scope; do not demote senders to unknown. */
const BEL_ALL_SENDERS=[
 {id:'P2B-T-001',sender:'Park Summit',count:24},
 {id:'P2B-T-008',sender:'The Lindley',count:35},
 {id:'P2B-T-007',sender:'Denizen',count:4},
 {id:'P2B-T-1005',sender:'2426 Fourth Avenue',count:1},
 {id:'P2B-T-1006',sender:'Mission Village · 3241',count:3},
 {id:'P2B-T-1007',sender:'Mission Village · 3222',count:2},
 {id:'P2B-T-1008',sender:'Mission Village · 2696',count:2}
];
function allBelSenderSummary(){
 const total=BEL_ALL_SENDERS.reduce((n,x)=>n+x.count,0);
 return '<section class="source-pathway-panel"><div class="section-index">DOCUMENTED RECEIVER RECONCILIATION · THE BEL</div><h3>Seven sending developments. '+total+' incoming restricted units. No unidentified sender.</h3><p>These are established sender and unit allocations from the reconciled City/SDHC research ledger. Records with missing coordinates appear below as named, documented connections rather than disappearing from the map.</p><div class="pathway-list">'+BEL_ALL_SENDERS.map(x=>'<div class="pathway-record bel-known"><div class="pathway-head"><b>'+esc(x.id)+'</b><span class="status verified">Sender identified</span></div><div>'+esc(x.sender)+' <span class="arrow-inline">→</span> The Bel</div><small>'+x.count+' allocated units · source scope available in master</small></div>').join('')+'</div><p class="audit-note">71 incoming + 8 own = 79 restricted; arithmetic residual 0. Do not conflate a missing executed instrument with an unidentified sender or an unfulfilled obligation. Building occupancy remains its own measurement.</p></section>';
}
const belMapSourceList=drawMap;
drawMap=function(){
 belMapSourceList();
 const target=document.getElementById('source-pathway-panel');
 if(target&&!document.getElementById('bel-all-senders')){
   const box=document.createElement('div');box.id='bel-all-senders';box.innerHTML=allBelSenderSummary();
   target.parentNode.insertBefore(box,target);
 }
};
const belResearchMethods=methodsPage;
methodsPage=function(){
 let h=belResearchMethods();
 return '<section class="ledger-lineage"><b>Controlling The Bel reconciliation:</b> all seven senders identified; 24 Park Summit + 35 Lindley + 4 Denizen + 1 at 2426 Fourth + 3 at Mission Village 3241 + 2 at Mission Village 3222 + 2 at Mission Village 2696 = 71 incoming. Add eight receiver-owned restricted units = 79 restricted units. The older two-sender-only interpretation is superseded and must not be presented as the current total.</section>'+h;
};


/* PUBLIC RELEASE DATA BINDING 2026-12-01:
   Publication grain = 55 original Query Base rows; 12 current primary transfers.
   Deliberately retain non-primary/context records but never add them into transfer totals.
   Seven Bel source-identifications stay present. */
function currentPublicRecord(q){
 return {
  ...q,Relationship_ID:q.Relationship_ID,
  Project_Name:q.Origin_Project,Project_Address:q.Origin_Address,
  Sender_Project_Name:q.Origin_Project,Sender_Address:q.Origin_Address,
  Receiver_Project_Name:q.Receiver_Project,Receiver_Address:q.Receiver_Address,
  Sender_Latitude:q.Origin_Latitude,Sender_Longitude:q.Origin_Longitude,
  Receiver_Latitude:q.Receiver_Latitude,Receiver_Longitude:q.Receiver_Longitude,
  Sender_APN:q.Recorded_Sender_APN,Receiver_APN:q.Recorded_Receiver_APN,
  Units_Transferred:q.Units, Evidence_Summary:q.Document_Reference,
  Delivery_Status:q.Receiver_Build_Status,
  Audit_Classification_2026_11_22:q.Analytical_Class,
  Audit_Treatment_2026_11_22:q.Relationship_Status,
  As_of_Date:q.Latest_As_Of,Research_Notes:q.Analytical_Note,
  Analytical_Unit_Attribution:q.Relationship_ID==='P2B-T-011'?6:q.Relationship_ID==='P2B-T-012'?14:null,
  Current_Primary_Query:q.Primary_Transfer==='Yes'
 };
}
currentPrimaryMapRows=function(){
 return rows.filter(r=>r.Primary_Transfer==='Yes');
};
currentMapRows=function(){
 const excluded=new Set(['P2B-T-002','P2B-T-005','P2B-T-013','P2B-T-1014']);
 return rows.filter(r=>{
  if(excluded.has(r.Relationship_ID))return false;
  if(!r.Sender_Project_Name||!r.Receiver_Project_Name||r.Record_Type?.startsWith('On-site')||r.Record_Type?.startsWith('Fee')||r.Relationship_ID?.startsWith('FEE-'))return false;
  return /transfer|sender|receiver|relationship/i.test(r.Record_Type||'')&&r.Pathway!=='On-site';
 });
};
const publicMapStatus=mapStatusLine;
mapStatusLine=function(filter){
 const subset=currentMapRows().filter(r=>filter==='all'||distinctEvidence(r)===filter);
 const mapped=subset.filter(r=>coord(r,'Sender')&&coord(r,'Receiver'));
 const primary=currentPrimaryMapRows(),full=primary.filter(r=>coord(r,'Sender')&&coord(r,'Receiver')).length;
 return {subset,mapped,label:mapped.length+' of '+subset.length+' active named relationships shown as complete map links. Current-primary geographic coverage '+full+' of '+primary.length+'. All other relationships remain inspectable even without coordinates.'};
};
const originalPublicLedger=ledgerPage;
ledgerPage=function(){
 let s=originalPublicLedger();
 s=s.replace(/Historical 57-row November 28 snapshot[^<]*/g,'Current synchronized 55-row December 1 research export; includes 12 current primary transfer rows.');
 s=s.replace(/57 = historical[^<]*/g,'55 = current reconciled query-base records · 12 current primary relationships · 82 = workbook sheets in the December 1 release. These are distinct measurement grains.');
 s=s.replace(/57-row historical[^<]*/g,'55-row current reconciled export');
 return s;
};
const oldPublicMethods=methodsPage;
methodsPage=function(){
 let s=oldPublicMethods();
 s=s.replace(/57 = historical[^<]*/g,'55 = current public query-base records');
 s=s.replace('Primary display: <b>Permitted_to_Build_2026-11-28_Audited_Relationships.csv</b>, extracted from the November 30 expanded master Query Base and reconciled into the December 1, 2026 research release. Original evidence dates vary by row.','Primary display: <b>Permitted_to_Build_CURRENT_MASTER_55_Published_2026-12-01.csv</b>, extracted from the complete November 30 Query Base and audited December 1, 2026. All 55 rows have their original IDs, context, coordinates, source notes and current audit statuses. The 2026-11-28 export is separately archived.');
 return s;
};

(async function init(){try{const response=await fetch(CSV,{cache:'no-store'});if(!response.ok)throw Error('Audited ledger CSV could not load');rows=parseCsv(await response.text()).map(currentPublicRecord);if(!rows.length)throw Error('No ledger rows parsed');let p=new URLSearchParams(location.search);tab=tabs.some(t=>t[0]===p.get('tab'))?p.get('tab'):'overview';try{const f=JSON.parse(p.get('focus')||'{}');if(rows.some(x=>x.Relationship_ID===f.relationshipId))focus=f.relationshipId}catch{}try{const r=await fetch('./communities.json.gz');if(r.ok&&typeof DecompressionStream!=='undefined')community=JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text())}catch(e){console.warn('Community overlay unavailable:',e)}render();document.body.dataset.ready='true'}catch(e){$('app').innerHTML='<div class="panel error"><h2>Unable to load ledger</h2><p>'+esc(e.message)+'</p></div>'}})();
