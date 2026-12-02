'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 fs.mkdirSync('test-results', {recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1440,height:960},deviceScaleFactor:1});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e.message)));
 const base='http://127.0.0.1:4173/';
 const tests=[];
 const check=(label,cb)=>tests.push({label,callback:cb});
 check('homepage loads and displays current master findings',async()=>{
  await page.goto(base+'?tab=overview',{waitUntil:'domcontentloaded'});
  await page.locator('body[data-ready="true"]').waitFor({timeout:45000});
  assert.match(await page.locator('#app').innerText(),/All seven sending developments|71 incoming units/);
  assert.match(await page.locator('#app').innerText(),/The Refuge/);
  assert.match(await page.locator('#app').innerText(),/77|41/);
  assert.match(await page.locator('#app').innerText(),/55/);
  await page.screenshot({path:'test-results/main-desktop.png',fullPage:true});
 });
 check('map renders five current fully-joined relationships and 12 cards',async()=>{
  await page.locator('#map.leaflet-container').waitFor({timeout:20000});
  await page.locator('.pathway-record[data-current-path]').first().waitFor({timeout:12000});
  assert.equal(await page.locator('.pathway-record[data-current-path]').count(),12);
  assert.match(await page.locator('.map-coverage').innerText(),/5\s+of\s+12/i);
  assert.match(await page.locator('#map-count').innerText(),/coverage 5 of 12/i);
  assert.equal(await page.locator('[data-current-path="P2B-T-1010"]').count(),1);
  await page.screenshot({path:'test-results/map-desktop.png',fullPage:false});
 });
 check('map style and evidence filter counts remain in sync',async()=>{
  await page.locator('#basemap').selectOption('dark');
  assert.match(await page.locator('#map-caption').innerText(),/Dark tonal topographic map/);
  assert(!/API KEY REQUIRED/i.test(await page.locator('#app').innerText()));
  await page.locator('#evidencefilter').selectOption('verified');
  assert.match(await page.locator('#map-count').innerText(),/selected/i);
  assert.match(await page.locator('#map-caption').innerText(),/Dark tonal topographic map/);
  await page.locator('#evidencefilter').selectOption('all');
  assert.match(await page.locator('#map-count').innerText(),/Primary coverage: 5 of 12/);
  await page.locator('#basemap').selectOption('imagery');
  assert.match(await page.locator('#map-caption').innerText(),/Esri World Imagery/);
  await page.locator('#basemap').selectOption('topographic');
  assert.match(await page.locator('#map-caption').innerText(),/Esri World Topographic Map/);
 });
 check('documented relationships remain visible without full GIS joins',async()=>{
  await page.locator('[data-current-path="P2B-T-1010"]').click();
  const detail=await page.locator('#geo-detail').innerText();
  assert.match(detail,/Hobart/);
  assert.match(detail,/City Council Resolution R-313815|permit R-313815/);
  assert.match(detail,/separate/i);
  await page.locator('[data-current-path="P2B-T-003"]').click();
  assert.match(await page.locator('#geo-detail').innerText(),/1267/);
 });
 check('evidence badges separate relationship and delivery',async()=>{
  await page.getByRole('tab',{name:'Relationship ledger'}).click();
  await page.locator('#records').waitFor();
  await page.locator('#search').fill('P2B-T-008');
  assert.match(await page.locator('#records').innerText(),/Relationship: Verified/);
  assert.match(await page.locator('#records').innerText(),/Delivery:/);
  assert.match(await page.locator('#app').innerText(),/55|Current synchronized/i);
 });
 check('methods expose baseline and audit limits',async()=>{
  await page.getByRole('tab',{name:'Evidence & method'}).click();
  assert.match(await page.locator('#app').innerText(),/74-sheet|82|55/i);
  assert.match(await page.locator('#app').innerText(),/55/);
 });
 check('mobile presentation remains usable',async()=>{
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('tab',{name:'Overview'}).click();
  await page.locator('#map.leaflet-container').waitFor();
  await page.screenshot({path:'test-results/main-mobile.png',fullPage:true});
  const overscroll=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  assert(overscroll<=12,'Unexpected horizontal overflow: '+overscroll);
 });
 for(const t of tests){
  try{await t.callback(); console.log('PASS '+t.label)}
  catch(e){console.error('FAIL '+t.label+' '+e.stack);await page.screenshot({path:'test-results/failure.png',fullPage:true});throw e}
 }
 assert.deepEqual(errors,[],'Browser exceptions: '+errors.join('; '));
 await browser.close();console.log('PASS no unhandled browser errors; screenshots in test-results/');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
