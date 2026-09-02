import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const baseURL = process.env.BASE_URL ?? 'http://localhost:3001';
const auditRoot = path.resolve(process.env.AUDIT_DIR ?? 'artifacts/stemtrack-playwright');
const desktopScreens = path.join(auditRoot, 'screenshots', 'desktop');
const mobileScreens = path.join(auditRoot, 'screenshots', 'mobile');
const resultsDir = path.join(auditRoot, 'interaction-test-results');
const reportDir = path.join(auditRoot, 'playwright-report');
const executablePath = process.env.PLAYWRIGHT_CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await Promise.all([desktopScreens, mobileScreens, resultsDir, reportDir].map(directory=>mkdir(directory,{recursive:true})));

const testResults = [];
const routeChecks = [];
const inventories = [];
const allDiagnostics = [];

function diagnosticsFor(page){
  const errors=[];
  page.on('console',message=>{if(message.type()==='error')errors.push({type:'console.error',message:message.text(),url:page.url()})});
  page.on('pageerror',error=>errors.push({type:'pageerror',message:error.message,url:page.url()}));
  page.on('requestfailed',request=>{
    const message=request.failure()?.errorText??'request failed';
    if(!message.includes('ERR_ABORTED'))errors.push({type:'requestfailed',message,url:request.url()});
  });
  return errors;
}

async function run(name,fn){
  const started=Date.now();
  try{
    await fn();
    testResults.push({name,status:'passed',durationMs:Date.now()-started});
    process.stdout.write('✓ '+name+'\n');
  }catch(error){
    testResults.push({name,status:'failed',durationMs:Date.now()-started,error:error instanceof Error?error.stack:String(error)});
    process.stderr.write('✗ '+name+'\n'+(error instanceof Error?error.stack:error)+'\n');
  }
}

async function goto(page,pathname){
  const response=await page.goto(new URL(pathname,baseURL).href,{waitUntil:'domcontentloaded'});
  assert(response,'No response for '+pathname);
  assert(response.status()<400,pathname+' returned '+response.status());
  await page.locator('main').waitFor({state:'visible'});
  await page.waitForTimeout(40);
  const body=(await page.locator('main').innerText()).trim();
  assert(body.length>40,pathname+' rendered a blank main region');
  assert(!body.includes('This path is not on the map.'),pathname+' rendered the missing-route state');
  return response;
}

async function expectPath(page,expected){
  const actual=new URL(page.url());
  const target=new URL(expected,baseURL);
  assert.equal(actual.pathname,target.pathname);
  assert.equal(actual.search,target.search);
}

async function clickLink(page,locator,expected){
  await locator.scrollIntoViewIfNeeded();
  await locator.click();
  await page.waitForLoadState('domcontentloaded');
  await expectPath(page,expected);
  await page.locator('main').waitFor({state:'visible'});
}

async function assertNoDiagnostics(errors,label){
  await new Promise(resolve=>setTimeout(resolve,40));
  if(errors.length)allDiagnostics.push(...errors.splice(0));
  assert.equal(allDiagnostics.length,0,label+' emitted application diagnostics: '+JSON.stringify(allDiagnostics.slice(0,3)));
}

async function inventory(page,name,viewport){
  const data=await page.evaluate(()=>({
    links:[...document.querySelectorAll('a[href]')].filter(element=>element.getBoundingClientRect().width>0&&element.getBoundingClientRect().height>0).length,
    buttons:[...document.querySelectorAll('button')].filter(element=>element.getBoundingClientRect().width>0&&element.getBoundingClientRect().height>0).length,
    selects:[...document.querySelectorAll('select')].filter(element=>element.getBoundingClientRect().width>0&&element.getBoundingClientRect().height>0).length,
    inputs:[...document.querySelectorAll('input')].filter(element=>element.getBoundingClientRect().width>0&&element.getBoundingClientRect().height>0).length,
    horizontalOverflow:document.documentElement.scrollWidth>window.innerWidth+1,
  }));
  inventories.push({name,viewport,...data});
  assert.equal(data.horizontalOverflow,false,name+' overflows horizontally at '+viewport);
}

const browser=await chromium.launch({headless:true,executablePath});
const desktop=await browser.newContext({viewport:{width:1440,height:1000}});
const page=await desktop.newPage();
const desktopErrors=diagnosticsFor(page);

await run('Homepage: every visible CTA and card link navigates to its declared destination',async()=>{
  await goto(page,'/');
  const count=await page.locator('main a[href]').count();
  assert(count>20,'Expected a complete homepage link inventory');
  for(let index=0;index<count;index++){
    await goto(page,'/');
    const target=page.locator('main a[href]').nth(index);
    const href=await target.getAttribute('href');
    assert(href&&href.startsWith('/'),'Unexpected homepage href at index '+index+': '+href);
    await clickLink(page,target,href);
  }
  await assertNoDiagnostics(desktopErrors,'homepage interactions');
});

await run('Homepage: every STEM field carries and applies its own Careers filter',async()=>{
  await goto(page,'/');
  const fields=await page.locator('.home-field-grid a').evaluateAll(elements=>elements.map(element=>({href:element.getAttribute('href'),label:element.querySelector('b')?.textContent?.trim()})));
  assert(fields.length>=9);
  for(const field of fields){
    assert(field.href&&field.label);
    await goto(page,'/');
    await clickLink(page,page.locator('.home-field-grid a[href="'+field.href+'"]'),field.href);
    assert.equal(await page.locator('.field-chips button.selected').textContent(),field.label);
  }
  await assertNoDiagnostics(desktopErrors,'field navigation');
});

await run('Personalisation: representative profile completes, persists, edits and resets',async()=>{
  await goto(page,'/');
  await page.evaluate(()=>localStorage.clear());
  await clickLink(page,page.locator('.hero-actions a').filter({hasText:'Find my path'}),'/personalise');
  const escapeRegex=value=>value.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&');
  const choose=async(...labels)=>{for(const label of labels)await page.getByRole('button',{name:new RegExp('^'+escapeRegex(label))}).click()};
  const next=()=>page.getByRole('button',{name:/Continue/}).click();
  await choose('Undergraduate');await next();
  await choose('Second year');await next();
  await choose('Chemistry');await next();
  await choose('Discover & Research','Advise & Strategise');await next();
  await choose('Energy','Advanced Materials','Consulting');await next();
  await choose('UK','UAE');await next();
  await choose('Internship','Career information');
  await page.getByRole('button',{name:/Build My Track/}).click();
  await page.getByRole('heading',{name:'MY TRACK'}).waitFor();
  assert(await page.locator('.track-module').count()>=5);
  const stored=await page.evaluate(()=>({current:localStorage.getItem('stemtrack-preferences-v1'),legacy:localStorage.getItem('orbital-preferences')}));
  assert(stored.current?.includes('Second year'));
  assert.equal(stored.legacy,null);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:'MY TRACK'}).waitFor();
  await page.getByRole('button',{name:/Edit preferences/}).click();
  assert((await page.getByRole('button',{name:/Undergraduate/}).getAttribute('class'))?.includes('selected'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/Reset/}).click();
  await page.getByRole('heading',{name:'What stage are you at?'}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('stemtrack-preferences-v1')),null);
  await assertNoDiagnostics(desktopErrors,'personalisation');
});

await run('Personalisation: legacy Orbital preferences migrate to STEMTRACK storage',async()=>{
  await goto(page,'/');
  await page.evaluate(()=>{
    localStorage.removeItem('stemtrack-preferences-v1');
    localStorage.setItem('orbital-preferences',JSON.stringify([['Undergraduate'],['Chemistry'],['Research & Development'],['Energy'],['UK'],['Internship']]));
  });
  await goto(page,'/my-track');
  await page.getByRole('heading',{name:'MY TRACK'}).waitFor();
  const storage=await page.evaluate(()=>({current:localStorage.getItem('stemtrack-preferences-v1'),legacy:localStorage.getItem('orbital-preferences')}));
  assert(storage.current?.includes('Discover & Research'));
  assert.equal(storage.legacy,null);
  await assertNoDiagnostics(desktopErrors,'preference migration');
});

await run('Opportunities: search, every filter, chips, clear, sorting, cards and Back work',async()=>{
  await goto(page,'/opportunities');
  const initial=await page.locator('.opportunity-card').count();
  const search=page.getByPlaceholder('Search title, company, field or keyword');
  await search.fill('Energy');
  assert(await page.locator('.opportunity-card').count()<initial);
  await search.fill('');
  const selects=page.locator('.opportunity-filters').first().locator('select');
  for(let index=0;index<await selects.count();index++){
    const select=selects.nth(index);
    const option=await select.locator('option').nth(1).getAttribute('value');
    assert(option);
    await select.selectOption(option);
    assert((new URL(page.url()).search).length>1);
    await page.locator('.opportunity-results .active-filter-list button').first().click();
    assert.equal(await select.inputValue(),'');
  }
  const sort=page.locator('.opportunity-toolbar select');
  const relevant=await page.locator('.opportunity-card a').evaluateAll(elements=>elements.map(element=>element.getAttribute('href')));
  await sort.selectOption('deadline');
  const deadline=await page.locator('.opportunity-card a').evaluateAll(elements=>elements.map(element=>element.getAttribute('href')));
  assert.notDeepEqual(deadline,relevant);
  await sort.selectOption('recent');
  assert.equal(new URL(page.url()).searchParams.get('sort'),'recent');
  const detailHref=await page.locator('.opportunity-card a').first().getAttribute('href');
  assert(detailHref);
  await clickLink(page,page.locator('.opportunity-card a').first(),detailHref);
  assert((await page.locator('.demo-flag').first().textContent())?.includes('DEMO'));
  await clickLink(page,page.getByRole('link',{name:/Back to opportunities/}),'/opportunities');
  await assertNoDiagnostics(desktopErrors,'opportunity interactions');
});

await run('Careers: every work style and STEM selector changes results; a career opens',async()=>{
  await goto(page,'/careers');
  const workButtons=page.locator('.workstyle-grid button');
  for(let index=0;index<await workButtons.count();index++){
    const button=workButtons.nth(index);
    await button.click();
    assert((await button.getAttribute('class'))?.includes('selected'));
    assert(await page.locator('.career-grid .career-card').count()>0);
    await button.click();
  }
  const fieldButtons=page.locator('.field-chips button');
  for(let index=0;index<await fieldButtons.count();index++){
    const button=fieldButtons.nth(index);
    await button.click();
    assert((await button.getAttribute('class'))?.includes('selected'));
    assert(await page.locator('.career-grid .career-card').count()>0);
    await button.click();
  }
  await workButtons.first().click();
  const href=await page.locator('.career-grid .career-card a').first().getAttribute('href');
  assert(href);
  await clickLink(page,page.locator('.career-grid .career-card a').first(),href);
  assert(await page.locator('.career-pathway').isVisible());
  await assertNoDiagnostics(desktopErrors,'career interactions');
});

await run('Companies: search, all browse controls, ordering and company navigation work',async()=>{
  await goto(page,'/companies');
  const initial=await page.locator('.company-directory .company-card').count();
  const search=page.getByPlaceholder('Search company, sector or function');
  await search.fill('Microsoft');
  assert.equal(await page.locator('.company-directory .company-card').count(),1);
  await page.locator('.active-filter-list button').filter({hasText:'Microsoft'}).click();
  assert.equal(await page.locator('.company-directory .company-card').count(),initial);
  const groups=page.locator('.browse-companies>div');
  for(let groupIndex=0;groupIndex<await groups.count();groupIndex++){
    const buttons=groups.nth(groupIndex).locator('button');
    for(let index=0;index<await buttons.count();index++){
      const button=buttons.nth(index);
      await button.click();
      assert((await button.getAttribute('class'))?.includes('selected'));
      assert(await page.locator('.company-directory .company-card').count()<=initial);
      await button.click();
    }
  }
  await page.locator('.company-directory__bar select').selectOption('az');
  const names=await page.locator('.company-directory .company-card h3').allTextContents();
  assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b)));
  const href=await page.locator('.company-directory .company-card a').first().getAttribute('href');
  assert(href);
  await clickLink(page,page.locator('.company-directory .company-card a').first(),href);
  assert(await page.getByRole('link',{name:/Back to companies/}).isVisible());
  await assertNoDiagnostics(desktopErrors,'company interactions');
});

await run('Insights: featured and secondary article controls open the correct stories',async()=>{
  await goto(page,'/insights');
  const hrefs=await page.locator('main a[href^="/insights/"]').evaluateAll(elements=>[...new Set(elements.map(element=>element.getAttribute('href')).filter(Boolean))]);
  assert(hrefs.length>=8);
  for(const href of hrefs){
    await goto(page,'/insights');
    await clickLink(page,page.locator('main a[href="'+href+'"]').first(),href);
    assert(await page.getByRole('link',{name:/Back to Insights/}).isVisible());
  }
  await assertNoDiagnostics(desktopErrors,'insight interactions');
});

await run('Global search: grouping, five result types, close, Escape and focus return work',async()=>{
  const cases=[['Careers','chemistry'],['Companies','semiconductor'],['Industries','energy'],['Insights','chemistry'],['Opportunities','energy']];
  for(const [kind,query] of cases){
    await goto(page,'/');
    const trigger=page.locator('header').getByRole('button',{name:'Open global search'});
    await trigger.click();
    const dialog=page.getByRole('dialog');
    await dialog.getByPlaceholder('Try Chemistry, UAE or semiconductors').fill(query);
    const group=dialog.locator('.search-groups section').filter({has:page.locator('p.eyebrow').filter({hasText:new RegExp('^'+kind+'$')})});
    await group.waitFor();
    const href=await group.locator('a').first().getAttribute('href');
    assert(href);
    await clickLink(page,group.locator('a').first(),href);
  }
  await goto(page,'/');
  const trigger=page.locator('header').getByRole('button',{name:'Open global search'});
  await trigger.focus();await trigger.click();
  const dialog=page.getByRole('dialog');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Open global search');
  await trigger.click();
  await page.getByRole('button',{name:'Close'}).click();
  await dialog.waitFor({state:'hidden'});
  await assertNoDiagnostics(desktopErrors,'global search');
});

await run('Primary navigation: every destination renders and browser Back returns',async()=>{
  await goto(page,'/');
  const nav=await page.locator('header nav[aria-label="Primary navigation"] a').evaluateAll(elements=>elements.map(element=>({label:element.textContent?.trim(),href:element.getAttribute('href')})));
  assert(nav.some(item=>item.label==='My Track'));
  for(const item of nav){
    assert(item.href);
    await goto(page,'/');
    await clickLink(page,page.locator('header nav[aria-label="Primary navigation"] a[href="'+item.href+'"]'),item.href);
  }
  const backPage=await desktop.newPage();
  await goto(backPage,'/');
  await Promise.all([
    backPage.waitForURL('**/opportunities'),
    backPage.locator('header nav[aria-label="Primary navigation"] a[href="/opportunities"]').click(),
  ]);
  await backPage.waitForLoadState('networkidle');
  await backPage.goBack({waitUntil:'networkidle'});
  await expectPath(backPage,'/');
  await backPage.close();
  await assertNoDiagnostics(desktopErrors,'primary navigation');
});

const mobile=await browser.newContext({viewport:{width:390,height:844}});
const mobilePage=await mobile.newPage();
const mobileErrors=diagnosticsFor(mobilePage);
await run('Mobile navigation: opens, Escape closes, route click closes and navigates',async()=>{
  await goto(mobilePage,'/');
  const trigger=mobilePage.getByRole('button',{name:'Open navigation'});
  await trigger.click();
  const menuHeading=mobilePage.getByRole('heading',{name:'Explore STEMTRACK'});
  await menuHeading.waitFor();
  await mobilePage.keyboard.press('Escape');
  await menuHeading.waitFor({state:'hidden'});
  await trigger.click();
  await clickLink(mobilePage,mobilePage.locator('.mobile-nav a[href="/opportunities"]'),'/opportunities');
  await mobilePage.locator('.mobile-nav').waitFor({state:'hidden'});
  await assertNoDiagnostics(mobileErrors,'mobile navigation');
});

await run('Mobile opportunities filter drawer opens, changes results and closes',async()=>{
  await goto(mobilePage,'/opportunities');
  await mobilePage.getByRole('button',{name:/Filters/}).click();
  const dialog=mobilePage.getByRole('dialog',{name:'Opportunity filters'});
  await dialog.waitFor();
  await dialog.getByLabel('Industry').selectOption({index:1});
  assert(new URL(mobilePage.url()).searchParams.has('industry'));
  await dialog.getByRole('button',{name:/Show \d+ opportunities/}).click();
  assert.equal(await dialog.count(),0);
  await assertNoDiagnostics(mobileErrors,'mobile filters');
});

await run('Internal link crawler: every reachable URL renders without errors or unsafe hrefs',async()=>{
  const crawlPage=await desktop.newPage();
  const crawlErrors=diagnosticsFor(crawlPage);
  const queue=['/'],seen=new Set();
  while(queue.length){
    const target=queue.shift();
    if(!target||seen.has(target))continue;
    seen.add(target);
    const response=await goto(crawlPage,target);
    const title=(await crawlPage.locator('h1').first().textContent())?.trim()??'';
    routeChecks.push({route:target,status:response.status(),title});
    const hrefs=await crawlPage.locator('a').evaluateAll(elements=>elements.map(element=>element.getAttribute('href')));
    for(const href of hrefs){
      assert(href!==null&&href.trim()!=='','Empty href on '+target);
      assert(href!=='#'&&!href.startsWith('javascript:'),'Unsafe href '+href+' on '+target);
      const url=new URL(href,baseURL);
      if(url.origin===new URL(baseURL).origin){
        const normalized=url.pathname+url.search;
        if(!seen.has(normalized)&&!queue.includes(normalized))queue.push(normalized);
      }
    }
    await assertNoDiagnostics(crawlErrors,'route '+target);
  }
  assert(seen.size>=130,'Expected at least 130 reachable URLs, checked '+seen.size);
  await crawlPage.close();
});

async function captureSet(targetPage,directory,viewport,items){
  for(const [name,route,setup] of items){
    if(setup)await setup(targetPage);else await goto(targetPage,route);
    await inventory(targetPage,name,viewport);
    await targetPage.screenshot({path:path.join(directory,name+'.png'),fullPage:false});
  }
}

const savedPreferences={stage:['Undergraduate'],undergraduateYears:['Second year'],fields:['Chemistry'],work:['Discover & Research','Advise & Strategise'],industries:['Energy','Advanced Materials','Consulting'],locations:['UK','UAE'],opportunityTypes:['Internship','Career information']};
const setPreferences=async targetPage=>{await goto(targetPage,'/');await targetPage.evaluate(value=>localStorage.setItem('stemtrack-preferences-v1',JSON.stringify(value)),savedPreferences)};
await run('Desktop visual regression set captures every required product surface',async()=>{
  await setPreferences(page);
  await captureSet(page,desktopScreens,'desktop',[
    ['home','/'],['opportunities','/opportunities'],['careers','/careers'],['industries','/industries'],['companies','/companies'],['insights','/insights'],
    ['personalisation','/personalise',async target=>{await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/personalise')}],
    ['personalisation-results','/personalise',async target=>{await setPreferences(target);await goto(target,'/personalise')}],
    ['my-track','/my-track',async target=>{await setPreferences(target);await goto(target,'/my-track')}],
    ['career-detail','/careers/materials-scientist'],['company-detail','/companies/microsoft'],['industry-detail','/industries/energy'],
    ['opportunity-detail','/opportunities/materials-r-and-d-industrial-placement'],['insight-detail','/insights/what-can-you-do-with-a-chemistry-degree'],
    ['global-search','/',async target=>{await goto(target,'/');await target.locator('header').getByRole('button',{name:'Open global search'}).click();await target.getByPlaceholder('Try Chemistry, UAE or semiconductors').fill('energy')}],
  ]);
  await assertNoDiagnostics(desktopErrors,'desktop screenshot sweep');
});

await run('Mobile visual regression set captures every required product surface',async()=>{
  await setPreferences(mobilePage);
  await captureSet(mobilePage,mobileScreens,'mobile',[
    ['home','/'],['opportunities','/opportunities'],['careers','/careers'],['industries','/industries'],['companies','/companies'],['insights','/insights'],
    ['personalisation','/personalise',async target=>{await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/personalise')}],
    ['my-track','/my-track',async target=>{await setPreferences(target);await goto(target,'/my-track')}],
    ['mobile-navigation-open','/',async target=>{await goto(target,'/');await target.getByRole('button',{name:'Open navigation'}).click();await target.getByRole('heading',{name:'Explore STEMTRACK'}).waitFor()}],
  ]);
  await assertNoDiagnostics(mobileErrors,'mobile screenshot sweep');
});

await desktop.close();
await mobile.close();
await browser.close();

const summary={baseURL,generatedAt:new Date().toISOString(),passed:testResults.filter(result=>result.status==='passed').length,failed:testResults.filter(result=>result.status==='failed').length,routesChecked:routeChecks.length,diagnostics:allDiagnostics,tests:testResults,interactionInventories:inventories};
await writeFile(path.join(resultsDir,'results.json'),JSON.stringify(summary,null,2));
await writeFile(path.join(resultsDir,'routes.json'),JSON.stringify(routeChecks,null,2));
await writeFile(path.join(resultsDir,'interaction-inventory.json'),JSON.stringify(inventories,null,2));
const rows=testResults.map(result=>'<tr><td>'+(result.status==='passed'?'✅':'❌')+'</td><td>'+result.name+'</td><td>'+result.durationMs+' ms</td><td><pre>'+(result.error??'')+'</pre></td></tr>').join('');
const html='<!doctype html><meta charset="utf-8"><title>STEMTRACK Playwright audit</title><style>body{font:14px Arial;margin:40px;color:#12231d}table{border-collapse:collapse;width:100%}td,th{padding:10px;border:1px solid #dfe3dc;text-align:left;vertical-align:top}pre{white-space:pre-wrap}</style><h1>STEMTRACK Playwright audit</h1><p>'+summary.passed+' passed · '+summary.failed+' failed · '+summary.routesChecked+' routes checked</p><table><thead><tr><th>Status</th><th>Journey</th><th>Duration</th><th>Error</th></tr></thead><tbody>'+rows+'</tbody></table>';
await writeFile(path.join(reportDir,'index.html'),html);

if(summary.failed>0){
  process.stderr.write('\n'+summary.failed+' Playwright audit test(s) failed.\n');
  process.exitCode=1;
}else{
  process.stdout.write('\nAll '+summary.passed+' Playwright audit tests passed; '+summary.routesChecked+' routes checked.\n');
}
