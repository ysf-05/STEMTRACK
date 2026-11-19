import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { companies } from '../data/companies.ts';

const baseURL = process.env.BASE_URL ?? 'http://localhost:3001';
const auditRoot = path.resolve(process.env.AUDIT_DIR ?? 'artifacts/stemtrack-playwright');
const desktopFullScreens = path.join(auditRoot, 'screenshots', 'desktop');
const desktopViewportScreens = path.join(auditRoot, 'screenshots', 'desktop-viewport');
const mobileScreens = path.join(auditRoot, 'screenshots', 'mobile');
const responsiveScreens = path.join(auditRoot, 'screenshots', 'responsive');
const resultsDir = path.join(auditRoot, 'interaction-test-results');
const reportDir = path.join(auditRoot, 'playwright-report');
const executablePath = process.env.PLAYWRIGHT_CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await Promise.all([desktopFullScreens, desktopViewportScreens, mobileScreens, responsiveScreens, resultsDir, reportDir].map(directory=>mkdir(directory,{recursive:true})));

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
  await page.waitForTimeout(150);
  const body=(await page.locator('main').innerText()).trim();
  assert(body.length>40,pathname+' rendered a blank main region');
  assert(!body.includes('This path is not on the map.'),pathname+' rendered the missing-route state');
  return response;
}

async function gotoNotFound(page,pathname){
  const response=await page.goto(new URL(pathname,baseURL).href,{waitUntil:'domcontentloaded'});
  assert(response,'No response for '+pathname);
  assert.equal(response.status(),404,pathname+' should return HTTP 404');
  await page.getByRole('heading',{name:'This path is not on the map.'}).waitFor();
  assert(await page.getByRole('link',{name:/Return to Discover/}).isVisible());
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
  await page.waitForTimeout(150);
}

async function assertNoDiagnostics(errors,label){
  await new Promise(resolve=>setTimeout(resolve,40));
  const current=errors.splice(0);
  if(current.length)allDiagnostics.push(...current);
  assert.equal(current.length,0,label+' emitted application diagnostics: '+JSON.stringify(current.slice(0,3)));
}

function discardExpected404Navigation(errors){
  const invalidPaths=new Set(['/this-page-does-not-exist','/careers/not-a-real-career','/companies/not-a-real-company','/industries/not-a-real-industry','/insights/not-a-real-story']);
  for(let index=errors.length-1;index>=0;index--){
    const item=errors[index];
    if(item.type==='console.error'&&item.message.includes('status of 404')&&invalidPaths.has(new URL(item.url).pathname))errors.splice(index,1);
  }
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

await run('Production launch: homepage opportunities, canonical SEO and contact channel are correct',async()=>{
  const launchPage=await desktop.newPage();
  const launchErrors=diagnosticsFor(launchPage);
  try{
    await goto(launchPage,'/');
    const employers=await launchPage.locator('.home-opportunities .company-line').allTextContents();
    assert.equal(employers.length,3);
    assert.equal(new Set(employers).size,3);
    assert.equal(await launchPage.locator('link[rel="canonical"]').getAttribute('href'),'https://stemtrack.org');
    assert((await launchPage.locator('meta[name="robots"]').getAttribute('content'))?.toLowerCase().startsWith('index'));
    const structuredData=JSON.parse(await launchPage.locator('script[type="application/ld+json"]').textContent());
    assert.equal(structuredData['@graph'][1].url,'https://stemtrack.org/');
    await goto(launchPage,'/contact');
    const contact=launchPage.locator('a[href="mailto:contact@stemtrack.org"]');
    assert.equal(await contact.textContent(),'Email us at contact@stemtrack.org');
    assert(await contact.isVisible());
    assert.equal(await launchPage.locator('.contact-callout .eyebrow').textContent(),'Get in touch');
    const robotsResponse=await launchPage.request.get(new URL('/robots.txt',baseURL).href);
    assert(robotsResponse.ok());
    assert((await robotsResponse.text()).includes('Sitemap: https://stemtrack.org/sitemap.xml'));
    await assertNoDiagnostics(launchErrors,'production launch surfaces');
  }finally{
    await launchPage.close();
  }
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

await run('Branding: header, footer and employer surfaces render no generated monograms',async()=>{
  await goto(page,'/');
  assert.equal(await page.locator('.brand').first().textContent(),'STEMTRACK');
  assert.equal(await page.locator('.brand i').count(),0);
  await goto(page,'/companies');
  assert.equal(await page.locator('.company-monogram').count(),0);
  await goto(page,'/companies/microsoft');
  assert.equal(await page.locator('.company-monogram').count(),0);
  await assertNoDiagnostics(desktopErrors,'branding');
});

await run('Personalisation: representative profile completes, persists, edits and resets',async()=>{
  await goto(page,'/');
  await page.evaluate(()=>localStorage.clear());
  await clickLink(page,page.locator('.hero-actions a').filter({hasText:'Find my path'}),'/personalise');
  const escapeRegex=value=>value.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&');
  const choose=async(...labels)=>{for(const label of labels)await page.getByRole('button',{name:new RegExp('^'+escapeRegex(label))}).click()};
  const next=()=>page.getByRole('button',{name:/Continue/}).click();
  assert.equal(await page.getByRole('button',{name:/PhD \/ Doctoral/}).count(),0);
  assert(await page.getByRole('button',{name:/Master’s \/ Postgraduate/}).isVisible());
  await choose('Undergraduate');await next();
  assert.equal(await page.getByRole('button',{name:/Second year/}).count(),0);
  await choose('Intermediate year');await next();
  await choose('Chemistry');await next();
  await choose('Discover & Research','Advise & Strategise');await next();
  await choose('Energy','Advanced Materials','Consulting');await next();
  await choose('UK','UAE');await next();
  assert.equal(await page.getByRole('button',{name:/Career information/}).count(),0);
  assert.equal(await page.getByRole('button',{name:/Graduate role/}).count(),0);
  await choose('Internship','Research placement');
  await page.getByRole('button',{name:/Build My Track/}).click();
  await page.locator('.my-track-dashboard-hero').waitFor();
  assert(await page.locator('.track-module').count()>=5);
  assert((await page.locator('.my-track-dashboard-hero').innerText()).includes('Recommendations are shaped by your profile'));
  assert.equal(await page.locator('.track-module').filter({hasText:'FOR YOU · OPPORTUNITIES'}).locator('.opportunity-card').count(),2);
  assert.equal(await page.locator('.track-module').filter({hasText:'FOR YOU · CAREERS'}).locator('.track-preview-card').count(),3);
  assert.equal(await page.locator('.track-module').filter({hasText:'FOR YOU · EMPLOYERS'}).locator('.track-preview-card').count(),3);
  assert.equal(await page.locator('.track-module').filter({hasText:'FOR YOU · INDUSTRIES'}).locator('.track-preview-card').count(),2);
  assert.equal(await page.locator('.track-module').filter({hasText:'FOR YOU · INSIGHTS'}).locator('.track-preview-card').count(),2);
  assert((await page.locator('.track-module').filter({hasText:'FOR YOU · CAREERS'}).getByRole('link',{name:'View more'}).getAttribute('href'))?.includes('field=Chemistry'));
  const stored=await page.evaluate(()=>({current:localStorage.getItem('stemtrack-preferences-v1'),legacy:localStorage.getItem('orbital-preferences')}));
  assert(stored.current?.includes('Intermediate year'));
  assert(!stored.current?.includes('Career information'));
  assert.equal(stored.legacy,null);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.my-track-dashboard-hero').waitFor();
  await page.getByRole('button',{name:/Edit profile/}).click();
  assert((await page.getByRole('button',{name:/Undergraduate/}).getAttribute('class'))?.includes('selected'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/Reset profile/}).click();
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
  await page.locator('.my-track-dashboard-hero').waitFor();
  const storage=await page.evaluate(()=>({current:localStorage.getItem('stemtrack-preferences-v1'),legacy:localStorage.getItem('orbital-preferences')}));
  assert(storage.current?.includes('Discover & Research'));
  assert.equal(storage.legacy,null);
  await assertNoDiagnostics(desktopErrors,'preference migration');
});

await run('Saved items: careers, companies and Insights persist in My Track and can be removed',async()=>{
  await goto(page,'/');
  await page.evaluate(()=>localStorage.clear());
  await goto(page,'/careers/materials-scientist');
  await page.getByRole('button',{name:/Save Materials Scientist/}).click();
  await page.getByText('Saved to My Track',{exact:true}).waitFor();
  await goto(page,'/companies/microsoft');
  await page.getByRole('button',{name:/Save Microsoft/}).click();
  await page.getByText('Saved to My Track',{exact:true}).waitFor();
  await goto(page,'/insights/test-a-stem-career-direction-before-committing');
  await page.getByRole('button',{name:/Save How to test a STEM career direction/}).click();
  await page.getByText('Saved to My Track',{exact:true}).waitFor();
  await goto(page,'/my-track');
  await page.locator('.saved-preview-card').first().waitFor();
  assert.equal(await page.locator('.saved-preview-card').count(),3);
  const stored=await page.evaluate(()=>localStorage.getItem('stemtrack-saved-v1'));
  assert(stored?.includes('materials-scientist')&&stored.includes('microsoft')&&stored.includes('career-experiments'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/Remove Materials Scientist/}).click();
  assert.equal(await page.getByRole('button',{name:/Remove Materials Scientist/}).count(),0);
  assert(!(await page.evaluate(()=>localStorage.getItem('stemtrack-saved-v1')))?.includes('materials-scientist'));
  await assertNoDiagnostics(desktopErrors,'saved items');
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
  assert((await page.locator('.record-flag').first().textContent())?.toLowerCase().includes('verified'));
  await clickLink(page,page.getByRole('link',{name:/Back to opportunities/}),'/opportunities');
  await assertNoDiagnostics(desktopErrors,'opportunity interactions');
});

await run('Careers: field-first controls, live results, saved preferences and URL priority work',async()=>{
  await goto(page,'/');
  await page.evaluate(()=>localStorage.clear());
  await goto(page,'/careers');
  const controls=await page.locator('.career-explorer [data-control]').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-control')));
  assert.deepEqual(controls,['field','work']);
  const neutralNames=await page.locator('.career-explorer__results .career-card h3').allTextContents();
  assert.equal(neutralNames.length,8);
  assert((await page.locator('.career-result-summary').innerText()).includes('15 career directions'));
  await page.getByRole('button',{name:'Show more career directions'}).click();
  assert.equal(await page.locator('.career-explorer__results .career-card h3').count(),15);
  await page.getByRole('button',{name:'Show fewer directions'}).click();
  const fieldButtons=page.locator('.field-chips button');
  for(let index=0;index<await fieldButtons.count();index++){
    const button=fieldButtons.nth(index),before=await page.locator('.career-result-summary').textContent();
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.notEqual(await page.locator('.career-result-summary').textContent(),before);
    assert(await page.locator('.career-explorer__results .career-card').count()>0);
    await button.click();
  }
  const workButtons=page.locator('.workstyle-compact button');
  for(let index=0;index<await workButtons.count();index++){
    const button=workButtons.nth(index),before=await page.locator('.career-explorer__results .career-card h3').allTextContents();
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.notDeepEqual(await page.locator('.career-explorer__results .career-card h3').allTextContents(),before);
    await button.click();
  }
  await page.evaluate(()=>localStorage.setItem('stemtrack-preferences-v1',JSON.stringify({stage:['Undergraduate'],undergraduateYears:['Intermediate year'],fields:['Physics'],work:['Analyse & Model'],industries:['Semiconductors'],locations:['UK'],opportunityTypes:['Internship']})));
  await goto(page,'/careers');
  assert.equal((await page.locator('.field-chips button[aria-pressed="true"]').textContent())?.trim(),'Physics');
  assert(await page.locator('.personalised-note').isVisible());
  await goto(page,'/careers?field=Biology');
  assert.equal((await page.locator('.field-chips button[aria-pressed="true"]').textContent())?.trim(),'Biology');
  assert.equal(await page.getByText('Deep-Tech Investor',{exact:true}).count(),0);
  const href=await page.locator('.career-explorer__results .career-card a').first().getAttribute('href');
  assert(href);
  await clickLink(page,page.locator('.career-explorer__results .career-card a').first(),href);
  assert(await page.locator('.career-pathway').isVisible());
  await assertNoDiagnostics(desktopErrors,'career interactions');
});

await run('Careers: Chemistry stays visible on direct matches and progressive state resets',async()=>{
  await goto(page,'/');
  await page.evaluate(()=>localStorage.clear());
  await goto(page,'/careers?field=Chemistry&work=Discover%20%26%20Research');
  const direct=page.locator('.career-card').filter({has:page.getByText('Direct match',{exact:true})});
  assert(await direct.count()>0);
  for(const card of await direct.all())assert((await card.locator('.career-card__backgrounds').innerText()).includes('Chemistry'));
  assert.equal(await page.locator('.crossover-grid a').count(),3);
  if(await page.getByRole('button',{name:'Show more career directions'}).count()){
    await page.getByRole('button',{name:'Show more career directions'}).click();
    await page.locator('.workstyle-compact button').filter({hasText:'Build & Engineer'}).click();
    assert.equal(await page.getByRole('button',{name:'Show fewer directions'}).count(),0);
  }
  await assertNoDiagnostics(desktopErrors,'career trust and disclosure');
});

await run('Detail actions and subsector cards keep separate, non-overlapping regions',async()=>{
  for(const route of ['/careers/materials-scientist','/companies/johnson-matthey']){
    await goto(page,route);
    const overlap=await page.evaluate(()=>{const tags=document.querySelector('.detail-hero-tags')?.getBoundingClientRect();const action=document.querySelector('.detail-hero-actions')?.getBoundingClientRect();return Boolean(tags&&action&&tags.right>action.left&&tags.bottom>action.top&&tags.top<action.bottom)});
    assert.equal(overlap,false,route+' detail tags overlap Save');
  }
  for(const route of ['/industries/semiconductors','/industries/biotechnology']){
    await goto(page,route);
    const cards=page.locator('.subsector-card');
    assert(await cards.count()>=4);
    const structures=await cards.evaluateAll(elements=>elements.map(element=>({number:!!element.querySelector('.subsector-card__number'),title:!!element.querySelector('h3'),description:!!element.querySelector(':scope > p'),examples:element.querySelectorAll('.subsector-card__examples li').length,borders:getComputedStyle(element).borderStyle})));
    assert(structures.every(item=>item.number&&item.title&&item.description&&item.examples>=3&&item.borders==='solid'));
  }
  await assertNoDiagnostics(desktopErrors,'detail actions and subsectors');
});

await run('Companies: one directory supports search, integrated filters, chips, ordering and navigation',async()=>{
  await goto(page,'/companies');
  const initial=await page.locator('.company-directory .company-card').count();
  assert.equal(initial,21);
  assert((await page.locator('.company-directory__meta').textContent())?.includes(`of ${companies.length}`));
  const ids=await page.locator('.company-card').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-company-id')));
  assert.equal(new Set(ids).size,ids.length,'Employer records must not be duplicated');
  assert.equal(await page.locator('.company-monogram').count(),0);
  const featuredIds=await page.locator('.company-card--featured').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-company-id')));
  assert.equal(featuredIds.length,8);
  await page.getByRole('button',{name:'Show more employers'}).click();
  assert.equal(await page.locator('.company-directory .company-card').count(),42);
  const search=page.getByPlaceholder('Search company, sector or function');
  await search.fill('Microsoft');
  assert.equal(await page.locator('.company-directory .company-card').count(),1);
  await page.locator('.active-filter-list button').filter({hasText:'Microsoft'}).click();
  assert.equal(await page.locator('.company-directory .company-card').count(),initial);
  const selects=page.locator('.company-filter-selects select');
  for(let index=0;index<await selects.count();index++){
    const select=selects.nth(index);
    await select.selectOption({index:1});
    const option=await select.inputValue();
    assert(option);
    assert(await page.locator('.company-directory .company-card').count()<=initial);
    assert(await page.locator('.active-filter-list button').filter({hasText:option}).isVisible());
    await page.locator('.active-filter-list button').filter({hasText:option}).click();
    assert.equal(await select.inputValue(),'');
  }
  await page.getByLabel('Order companies').selectOption('az');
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
  assert(hrefs.length>=9);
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
  for(const query of ['investment banking','quant trading','asset management','weapons']){
    await trigger.click();
    await page.getByPlaceholder('Try Chemistry, UAE or semiconductors').fill(query);
    await page.getByText('No results. Try a broader subject, industry or location.').waitFor();
    await page.keyboard.press('Escape');
  }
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

await run('Article typography uses deliberate computed spacing on desktop',async()=>{
  await goto(page,'/insights/test-a-stem-career-direction-before-committing');
  const rhythm=await page.locator('.article-body').evaluate(element=>{
    const sections=[...element.querySelectorAll('section')];
    const section=sections.find(candidate=>candidate.querySelectorAll('p').length>1&&candidate.querySelector('blockquote'))??sections.find(candidate=>candidate.querySelectorAll('p').length>1)??sections[0];
    const heading=section?.querySelector('h2');
    const paragraphs=section?.querySelectorAll('p');
    const quote=section?.querySelector('blockquote');
    return {
      width:element.getBoundingClientRect().width,
      headingBottom:heading?parseFloat(getComputedStyle(heading).marginBottom):0,
      firstMargin:paragraphs?.[0]?parseFloat(getComputedStyle(paragraphs[0]).marginTop):-1,
      paragraphGap:paragraphs?.[1]?parseFloat(getComputedStyle(paragraphs[1]).marginTop):0,
      quoteGap:quote?parseFloat(getComputedStyle(quote).marginTop):0,
      sectionGap:sections[1]?parseFloat(getComputedStyle(sections[1]).marginTop):0,
    };
  });
  assert(rhythm.width<=721);
  assert(rhythm.headingBottom>=20);
  assert.equal(rhythm.firstMargin,0);
  assert(rhythm.paragraphGap>=18);
  assert(rhythm.quoteGap>=28);
  assert(rhythm.sectionGap>=60);
  await assertNoDiagnostics(desktopErrors,'article typography');
});

await run('SEO metadata is unique, canonical and verified opportunity details are indexable',async()=>{
  const cases=[
    ['/', 'STEMTRACK | STEM Careers, Internships & Opportunities', true],
    ['/opportunities', 'STEM Opportunities | STEMTRACK', true],
    ['/careers', 'STEM Career Paths | STEMTRACK', true],
    ['/companies', 'STEM Employers & Companies | STEMTRACK', true],
    ['/industries', 'STEM Industries | STEMTRACK', true],
    ['/insights', 'STEM Career Insights | STEMTRACK', true],
    ['/about', 'About STEMTRACK', true],
    ['/careers/materials-scientist', 'Materials Scientist | STEMTRACK', true],
    ['/careers/semiconductor-process-engineer', 'Semiconductor Process Engineer | STEMTRACK', true],
    ['/companies/asml', 'ASML Careers & Opportunities | STEMTRACK', true],
    ['/industries/semiconductors', 'Semiconductors | STEMTRACK', true],
    ['/insights/test-a-stem-career-direction-before-committing', 'How to test a STEM career direction before committing | STEMTRACK', true],
    ['/opportunities/medtronic-engineering-intern-summer-2027-7ea72fdd', 'Engineering Intern – Medtronic | STEMTRACK', true],
  ];
  const titles=new Set();
  const descriptions=new Set();
  for(const [route,expectedTitle,indexable] of cases){
    await goto(page,route);
    assert.equal(await page.title(),expectedTitle,route+' title');
    titles.add(await page.title());
    const description=await page.locator('meta[name="description"]').getAttribute('content');
    assert(description&&description.length>=50,route+' description');
    descriptions.add(description);
    const canonical=await page.locator('link[rel="canonical"]').getAttribute('href');
    const canonicalPath=canonical?new URL(canonical).pathname:null;
    assert.equal(canonicalPath,route,route+' canonical');
    const robots=await page.locator('meta[name="robots"]').getAttribute('content');
    if(!indexable)assert(robots?.toLowerCase().includes('noindex'),route+' must be noindex');
    else assert(!robots?.toLowerCase().includes('noindex'),route+' must remain indexable');
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),expectedTitle,route+' Open Graph title');
    assert.equal(await page.locator('meta[name="twitter:title"]').getAttribute('content'),expectedTitle,route+' Twitter title');
  }
  assert.equal(titles.size,cases.length);
  assert.equal(descriptions.size,cases.length);
  await goto(page,'/');
  const faviconHref=await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href');
  assert(faviconHref,'SVG favicon link');
  const faviconResponse=await page.request.get(new URL(faviconHref,baseURL).href);
  assert(faviconResponse.ok());
  assert((await faviconResponse.text()).includes('#12231D'));
  await goto(page,'/careers/materials-scientist');
  assert.equal(await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href'),faviconHref);
  await goto(page,'/careers?field=Chemistry');
  assert((await page.locator('link[rel="canonical"]').getAttribute('href'))?.endsWith('/careers'));
  await assertNoDiagnostics(desktopErrors,'SEO metadata');
});

await run('Unknown and invalid entity URLs return the polished 404 experience',async()=>{
  for(const route of ['/this-page-does-not-exist','/careers/not-a-real-career','/companies/not-a-real-company','/industries/not-a-real-industry','/insights/not-a-real-story']){
    await gotoNotFound(page,route);
  }
  desktopErrors.splice(0);
  await page.getByRole('link',{name:/Return to Discover/}).click();
  await expectPath(page,'/');
  await assertNoDiagnostics(desktopErrors,'404 routes');
});

const mobile=await browser.newContext({viewport:{width:390,height:844}});
const mobilePage=await mobile.newPage();
const mobileErrors=diagnosticsFor(mobilePage);
await run('Mobile navigation: opens, Escape closes, route click closes and navigates',async()=>{
  await goto(mobilePage,'/');
  await mobilePage.waitForLoadState('networkidle');
  const trigger=mobilePage.getByRole('button',{name:'Open navigation'});
  await trigger.click();
  const menu=mobilePage.locator('.mobile-nav');
  await menu.waitFor();
  assert((await menu.innerText()).includes('Explore STEMTRACK'));
  await mobilePage.keyboard.press('Escape');
  await menu.waitFor({state:'hidden'});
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
  await mobilePage.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  assert.equal(await dialog.count(),0);
  assert.equal(await mobilePage.getByRole('button',{name:/Filters/}).evaluate(element=>element===document.activeElement),true);
  await mobilePage.getByRole('button',{name:/Filters/}).click();
  await mobilePage.getByRole('dialog',{name:'Opportunity filters'}).getByRole('button',{name:/Show \d+ opportunities/}).click();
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

async function captureSet(targetPage,directories,viewport,items){
  for(const [name,route,setup] of items){
    if(setup)await setup(targetPage);else await goto(targetPage,route);
    await targetPage.evaluate(()=>window.scrollTo(0,0));
    await targetPage.waitForTimeout(50);
    await inventory(targetPage,name,viewport);
    const overlayCapture=name==='navigation'||name==='opportunity-filter-drawer';
    if(name==='navigation')await targetPage.locator('.mobile-nav').screenshot({path:path.join(directories.full,name+'.png')});
    else await targetPage.screenshot({path:path.join(directories.full,name+'.png'),fullPage:!overlayCapture});
    if(directories.viewport)await targetPage.screenshot({path:path.join(directories.viewport,name+'.png'),fullPage:false});
  }
}

const savedPreferences={stage:['Undergraduate'],undergraduateYears:['Intermediate year'],fields:['Biology'],work:['Discover & Research','Advise & Strategise'],industries:['Biotechnology','Healthcare / MedTech'],locations:['UK','Europe'],opportunityTypes:['Internship','Research placement']};
const setTrackState=async targetPage=>{await goto(targetPage,'/');await targetPage.evaluate(({preferences,saved})=>{localStorage.setItem('stemtrack-preferences-v1',JSON.stringify(preferences));localStorage.setItem('stemtrack-saved-v1',JSON.stringify(saved))},{preferences:savedPreferences,saved:{version:1,careerIds:['biotech-researcher'],companyIds:['microsoft'],insightIds:['career-experiments']}})};
const personalisationStep=async(target,step)=>{
  await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/personalise');
  if(step==='education')return;
  await target.getByRole('button',{name:/^Undergraduate/}).click();await target.getByRole('button',{name:/Continue/}).click();
  if(step==='undergraduate-year')return;
  await target.getByRole('button',{name:/^Intermediate year/}).click();await target.getByRole('button',{name:/Continue/}).click();
  await target.getByRole('button',{name:/^Biology/}).click();await target.getByRole('button',{name:/Continue/}).click();
  if(step==='work')return;
  await target.getByRole('button',{name:/^Discover & Research/}).click();await target.getByRole('button',{name:/Continue/}).click();
  await target.getByRole('button',{name:/^Biotechnology/}).click();await target.getByRole('button',{name:/Continue/}).click();
  await target.getByRole('button',{name:/^UK/}).click();await target.getByRole('button',{name:/Continue/}).click();
  assert.equal(await target.locator('.personalisation-flow').getAttribute('data-step'),'opportunityTypes');
};
await run('Desktop visual regression set captures every required product surface',async()=>{
  await captureSet(page,{full:desktopFullScreens,viewport:desktopViewportScreens},'1440x1000',[
    ['home','/',async target=>{await target.evaluate(()=>localStorage.clear());await goto(target,'/')}],
    ['careers-neutral','/careers',async target=>{await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/careers')}],
    ['careers-chemistry-work','/careers?field=Chemistry&work=Discover%20%26%20Research',async target=>{await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/careers?field=Chemistry&work=Discover%20%26%20Research')}],
    ['opportunities','/opportunities'],
    ['companies','/companies'],
    ['industries','/industries'],
    ['industry-detail','/industries/semiconductors'],
    ['company-detail','/companies/johnson-matthey'],
    ['insights','/insights'],
    ['insight-article','/insights/test-a-stem-career-direction-before-committing'],
    ['career-detail','/careers/materials-scientist'],
    ['my-track-empty','/my-track',async target=>{await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/my-track')}],
    ['my-track-populated','/my-track',async target=>{await setTrackState(target);await goto(target,'/my-track')}],
    ['personalisation','/personalise',target=>personalisationStep(target,'work')],
    ['about','/about'],
    ['methodology','/methodology'],
    ['privacy','/privacy'],
    ['contact','/contact'],
    ['global-search','/',async target=>{await goto(target,'/');await target.locator('header').getByRole('button',{name:'Open global search'}).click();await target.getByPlaceholder('Try Chemistry, UAE or semiconductors').fill('semiconductor')}],
    ['404','/this-page-does-not-exist',target=>gotoNotFound(target,'/this-page-does-not-exist')],
  ]);
  discardExpected404Navigation(desktopErrors);
  await assertNoDiagnostics(desktopErrors,'desktop screenshot sweep');
});

await run('Mobile visual regression set captures every required product surface',async()=>{
  await captureSet(mobilePage,{full:mobileScreens},'390x844',[
    ['home','/',async target=>{await goto(target,'/');await target.evaluate(()=>localStorage.clear());await goto(target,'/')}],
    ['opportunities','/opportunities'],
    ['careers-selected','/careers?field=Chemistry&work=Discover%20%26%20Research'],
    ['industry-detail','/industries/semiconductors'],
    ['company-detail','/companies/johnson-matthey'],
    ['insight-article','/insights/test-a-stem-career-direction-before-committing'],
    ['my-track-populated','/my-track',async target=>{await setTrackState(target);await goto(target,'/my-track')}],
    ['personalisation','/personalise',target=>personalisationStep(target,'work')],
    ['contact','/contact'],
    ['navigation','/',async target=>{await goto(target,'/');await target.getByRole('button',{name:'Open navigation'}).click();await target.locator('.mobile-nav').waitFor()}],
    ['opportunity-filter-drawer','/opportunities',async target=>{await goto(target,'/opportunities');await target.getByRole('button',{name:/Filters/}).click()}],
    ['404','/this-page-does-not-exist',target=>gotoNotFound(target,'/this-page-does-not-exist')],
  ]);
  discardExpected404Navigation(mobileErrors);
  await assertNoDiagnostics(mobileErrors,'mobile screenshot sweep');
});

await run('Responsive layouts remain usable at every required production viewport',async()=>{
  for(const viewport of [{width:1280,height:800},{width:1024,height:900},{width:768,height:1024},{width:430,height:932},{width:360,height:800}]){
    const context=await browser.newContext({viewport});
    const responsivePage=await context.newPage();
    const responsiveErrors=diagnosticsFor(responsivePage);
    for(const [name,route] of [['home','/'],['careers','/careers?field=Chemistry&work=Discover%20%26%20Research'],['company-detail','/companies/johnson-matthey'],['career-detail','/careers/materials-scientist'],['industry','/industries/semiconductors'],['opportunity-detail','/opportunities/asml-physics-optics-photonics-internship-investigation-of-optical-systems-f80041bb'],['my-track','/my-track']]){
      await goto(responsivePage,route);
      await responsivePage.evaluate(()=>window.scrollTo(0,0));
      await responsivePage.waitForTimeout(50);
      await inventory(responsivePage,`${name}-${viewport.width}`,`${viewport.width}x${viewport.height}`);
      await responsivePage.screenshot({path:path.join(responsiveScreens,`${viewport.width}x${viewport.height}-${name}.png`),fullPage:false});
    }
    await assertNoDiagnostics(responsiveErrors,`responsive ${viewport.width}`);
    await context.close();
  }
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
