import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { opportunitiesV2 } from '../data/opportunities.ts';

const staticURL=process.env.STATIC_URL ?? 'http://localhost:8804';
const databaseURL=process.env.DATABASE_SITE_URL ?? 'http://localhost:8805';
const local=process.env.LOCAL_DATABASE_TEST_DOUBLE==='1';
const out='artifacts/supabase-parity'; await mkdir(out,{recursive:true});
const details=[
  opportunitiesV2.find(r=>r.id==='opp-7ea72fdd3ddc0297'),
  opportunitiesV2.find(r=>r.companyId==='siemens-energy'&&r.locationDisplayText?.includes('Dammam')) ?? opportunitiesV2.find(r=>r.companyId==='siemens-energy'&&r.title.includes('Graduate')),
  opportunitiesV2.find(r=>r.companyId==='asml'),opportunitiesV2.find(r=>r.companyId==='airbus'),
];
assert(details.every(Boolean));
const routes=['/opportunities',...details.map(r=>'/opportunities/'+r.slug),
  ...['asml','medtronic','siemens-energy','airbus','microsoft'].map(s=>'/companies/'+s),
  ...['materials-scientist','battery-scientist','semiconductor-process-engineer','data-scientist','technology-consultant'].map(s=>'/careers/'+s),
  ...['advanced-materials','semiconductors','healthcare-medtech','technology'].map(s=>'/industries/'+s)];
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const errors=[],matrix=[];
try {
  // Disable JS: content and metadata MUST be delivered in HTML, not filled by a client fetch.
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  for (const route of routes) {
    const snapshots=[];
    for(const base of [staticURL,databaseURL]) {
      const response=await page.goto(base+route); assert.equal(response.status(),200,route);
      const text=await page.locator('main').innerText(); assert(text.length>80);
      const cards=await page.locator('.opportunity-card').allTextContents();
      const title=await page.title(); const description=await page.locator('meta[name="description"]').getAttribute('content');
      const canonical=await page.locator('link[rel="canonical"]').getAttribute('href');
      snapshots.push({text,cards,title,description,canonical});
    }
    assert.deepEqual(snapshots[0],snapshots[1],route);
    matrix.push({route,staticCount:snapshots[0].cards.length,databaseCount:snapshots[1].cards.length,staticContent:snapshots[0].text,databaseContent:snapshots[1].text,result:'PASS',javascriptDisabled:true});
    console.log('PASS HTML/content/metadata parity '+route);
  }
  const sm1=await (await page.request.get(staticURL+'/sitemap.xml')).text();
  const sm2=await (await page.request.get(databaseURL+'/sitemap.xml')).text();
  assert.equal(sm1,sm2);
  const interactive=await browser.newContext(); const live=await interactive.newPage();
  live.on('pageerror',e=>errors.push(String(e))); live.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  for(const width of [1440,390]) {
    await live.setViewportSize({width,height:900});
    for(const route of ['/opportunities','/companies/siemens-energy','/companies/asml','/careers/materials-scientist']) {
      await live.goto(databaseURL+route,{waitUntil:'networkidle'});
      assert(await live.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
      await live.screenshot({path:`${out}/${width}-${route.replaceAll('/','_')}.png`,fullPage:true});
      for(const card of await live.locator('.opportunity-card').all()) {
        assert((await card.locator('h3').innerText()).trim().length>0);
      }
    }
  }
  if(local) {
    const detail='/opportunities/'+opportunitiesV2[0].slug;
    const before = (await (await page.request.get('http://127.0.0.1:55431/health')).json()).publicReads;
    await page.request.get(databaseURL+detail);
    const after = (await (await page.request.get('http://127.0.0.1:55431/health')).json()).publicReads;
    assert.equal(after-before,1,'One database snapshot shared by metadata, route checks and page rendering');
    await page.request.post('http://127.0.0.1:55431/_test/edit');
    await page.goto(databaseURL+detail);
    assert((await page.locator('main').innerText()).includes('Local database freshness probe.'));
    await page.request.post('http://127.0.0.1:55431/_test/withdraw');
    assert.equal((await page.goto(databaseURL+detail)).status(),404);
    assert(!(await (await page.request.get(databaseURL+'/sitemap.xml')).text()).includes(detail));
    await page.request.post('http://127.0.0.1:55431/_test/restore');
    assert.equal((await page.goto(databaseURL+detail)).status(),200);
    console.log('PASS database edits/withdrawals appear in HTML and sitemap without rebuild');
    await page.request.post('http://127.0.0.1:55431/_test/fail');
    const unavailable = await page.request.get(databaseURL+detail);
    assert.equal(unavailable.status(),503);
    assert.equal(unavailable.headers()['retry-after'],'60');
    assert((await unavailable.text()).includes('temporarily unavailable'));
    await page.request.post('http://127.0.0.1:55431/_test/restore');
    const restored = await page.request.get(databaseURL+detail);
    assert.equal(restored.status(),200);
    assert(restored.headers()['cache-control'].includes('no-store'));
    console.log('PASS explicit 503/retry response on database outage and recovery');
  }
  assert.deepEqual(errors,[]);
  await writeFile(out+'/matrix.json',JSON.stringify({backend:local?'PGlite + local Data API test double; hosted Supabase not tested':'Supabase',matrix,sitemapParity:'PASS',consoleErrors:errors},null,2));
} finally {await browser.close();}
