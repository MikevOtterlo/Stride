// Real deployed STRIDE smoke test. Optional authenticated test only with
// dedicated, empty test accounts supplied as GitHub Actions secrets.
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const URL='https://mikevotterlo.github.io/Stride/';
const expectedTitle=require('node:fs').readFileSync('index.html','utf8').match(/<title>([^<]+)<\/title>/i)[1];
async function verifyMobilePwa(browser){
  const context=await browser.newContext(devices['iPhone 13']);
  try{
    const page=await context.newPage();
    await page.goto(new (require('node:url').URL)('manifest.json',URL).href);
    await page.evaluate(async()=>{
      await caches.open('stride-online-smoke-old-release');
      await caches.open('stride-smoke-unrelated');
      localStorage.setItem('stride-smoke-preserve','present');
    });
    await waitReady(page);
    const release=await page.locator('meta[name=stride-release]').getAttribute('content');
    assert.match(release,/^[0-9a-f]{40}$/,'Missing live release ID');
    const worker=await fetch(new (require('node:url').URL)('sw.js',URL),{cache:'no-store',signal:AbortSignal.timeout(15000)});
    assert.ok(worker.ok,'Live service worker could not be loaded');
    assert.ok((await worker.text()).includes("const RELEASE = '"+release+"'"),'Worker and page release IDs differ');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert.deepEqual(await page.evaluate(()=>({
      width:innerWidth, fits:document.documentElement.scrollWidth<=innerWidth,
      data:localStorage.getItem('stride-smoke-preserve'),
    })),{width:devices['iPhone 13'].viewport.width,fits:true,data:'present'});
    const names=await page.evaluate(()=>caches.keys());
    assert.ok(names.includes('stride-online-'+release),'Missing release cache');
    assert.ok(names.includes('stride-smoke-unrelated'),'Unrelated cache was removed');
    assert.ok(!names.includes('stride-online-smoke-old-release'),'Old STRIDE cache survived activation');
    for(const mode of ['Compact','Uitgebreid']){
      const button=page.getByRole('button',{name:mode,exact:true});
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
    }
    await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.title(),expectedTitle);
    assert.equal(await page.locator('[data-tab=plan]').isVisible(),true);
    console.log('PASS: live mobile layout, release worker, old-cache cleanup, local storage and offline reload.');
  }finally{await context.close()}
}
async function verifyPublicBackend(){
  const response=await fetch(new (require('node:url').URL)('account.js',URL),{cache:'no-store',signal:AbortSignal.timeout(15000)});
  assert.ok(response.ok,'Live account code could not be loaded');
  const code=await response.text();
  const endpoint=code.match(/https:\/\/[a-z0-9]+\.supabase\.co/)?.[0];
  const key=code.match(/sb_publishable_[a-zA-Z0-9_-]+/)?.[0];
  assert.equal(endpoint,'https://troeznmuccuxvvnnhhtw.supabase.co');
  assert.ok(key,'Public Supabase key missing');
  const headers={apikey:key};
  const settings=await fetch(endpoint+'/auth/v1/settings',{headers,signal:AbortSignal.timeout(15000)});
  assert.ok(settings.ok,'Supabase Auth settings unavailable: HTTP '+settings.status);
  const auth=await settings.json();
  console.log('Google OAuth provider: '+(auth.external?.google===true?'enabled':'not configured'));
  assert.equal(auth.external?.email,true,'Email authentication is disabled');
  assert.notEqual(auth.disable_signup,true,'Signup disabled in hosted project');
  assert.equal(typeof auth.mailer_autoconfirm,'boolean','Email confirmation setting unavailable');
  console.log('Email confirmation: '+(auth.mailer_autoconfirm?'automatic sign-in':'email confirmation required'));
  const rest=await fetch(endpoint+'/rest/v1/stride_user_data?select=user_id&limit=1',{headers,signal:AbortSignal.timeout(15000)});
  // RLS may return [] or a permissions error. Never print data.
  if(rest.ok){const rows=await rest.json();assert.ok(Array.isArray(rows)&&rows.length===0,'Anonymous read exposed private data')}
  else assert.ok([401,403].includes(rest.status),'Unexpected public database status '+rest.status);
  for(const path of ['stride_coaches','stride_coach_links','stride_coach_schedules']){
    const result=await fetch(endpoint+'/rest/v1/'+path+'?limit=1',{headers,signal:AbortSignal.timeout(15000)});
    if(result.ok)assert.deepEqual(await result.json(),[],'Anonymous read exposed team data');
    else assert.ok([401,403].includes(result.status),'Unexpected team REST status '+result.status);
  }
  console.log('PASS: live Auth endpoint, public registration settings and anonymous data isolation.');
}
async function waitReady(page,url=URL){
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('[data-account-open]').waitFor({state:'visible',timeout:30000});
  await page.waitForFunction(()=>!document.querySelector('[data-account-open]').disabled,{timeout:30000});
  await page.waitForFunction(()=>document.querySelector('[data-account-status]').textContent.includes('Gegevens blijven op dit apparaat'),{timeout:30000});
}
async function signIn(page,email,password){
  await page.locator('[data-account-open]').click();
  await page.locator('#strideEmail').fill(email);
  await page.locator('#stridePassword').fill(password);
  await page.locator('[data-auth-submit]').click();
  await page.locator('#accountDialog').waitFor({state:'hidden',timeout:30000});
  await page.waitForFunction(()=>document.querySelector('[data-account-status]').textContent.includes('Gesynchroniseerd'),{timeout:30000});
}
async function localData(page){
  return page.evaluate(()=>{
    const keys=Object.keys(localStorage).filter(k=>/^stride-online-v1-account-[a-f0-9-]{36}$/i.test(k));
    if(keys.length!==1)throw Error('Expected exactly one account cache');
    const d=JSON.parse(localStorage.getItem(keys[0]));
    return {trainings:d.trainings.map(t=>({name:t.name,id:t.id})),weights:d.weights.length,paces:d.paces.rows.length};
  });
}
async function plan(page){await page.locator('[data-tab=plan]').click()}
(async()=>{
  await verifyPublicBackend();
  const browser=await chromium.launch();
  try{
    await verifyMobilePwa(browser);
    const c1=await browser.newContext({serviceWorkers:'block'}),a=await c1.newPage();
    await waitReady(a);
    assert.equal(await a.title(),expectedTitle);
    await a.locator('[data-account-open]').click();
    assert.equal(await a.locator('[data-auth-provider=google]').isVisible(),true,'Google login button missing');
    await a.locator('[data-auth-mode=register]').click();
    assert.equal(await a.locator('[data-auth-submit]').textContent(),'Registreren');
    await a.locator('[data-auth-close]').click();
    for(const tab of ['today','plan']){
      await a.locator('[data-tab='+tab+']').click();
      await a.getByRole('button',{name:'Compact',exact:true}).click();
      assert.equal(await a.getByRole('button',{name:'Compact',exact:true}).getAttribute('aria-pressed'),'true');
      await a.getByRole('button',{name:'Uitgebreid',exact:true}).click();
    }
    await a.locator('[data-tab=core]').click();
    assert.equal(await a.locator('[data-core-exercise]').count(),8);
    assert.equal(await a.locator('[data-core-time]').textContent(),'00:40');
    await a.locator('[data-tab=race]').click();
    assert.equal(await a.locator('.meet-grid').isVisible(),true);
    await a.locator('[data-tab=settings]').click();
    await a.locator('#view [data-install-app]').click();
    const installHelp=a.locator('#installDialog');
    await installHelp.getByRole('button',{name:'Terug'}).click();
    await installHelp.waitFor({state:'hidden',timeout:5000});
    const trainer=await c1.newPage();
    await waitReady(trainer,URL+'?trainer=1');
    assert.equal(await trainer.title(),'STRIDE Trainer');
    assert.equal(await trainer.getByRole('heading',{name:'Voor atletiektrainers'}).isVisible(),true);
    assert.equal(await trainer.locator('[data-tab=core]').isVisible(),false);
    await trainer.getByRole('link',{name:'Naar atletenapp'}).click();
    await trainer.locator('[data-tab=core]').waitFor({state:'visible',timeout:15000});
    assert.equal(await trainer.title(),expectedTitle);
    await trainer.close();
    console.log('PASS: athlete calendar and core, separate trainer entry, real Supabase SDK.');
    const {STRIDE_TEST_EMAIL_A:e1,STRIDE_TEST_PASSWORD_A:p1,STRIDE_TEST_EMAIL_B:e2,STRIDE_TEST_PASSWORD_B:p2}=process.env;
    if(!e1||!p1||!e2||!p2){console.log('SKIP: authenticated live test; dedicated account secrets missing.');return}
    assert.notEqual(e1,e2,'Test accounts must be different');
    const c2=await browser.newContext({serviceWorkers:'block'}),c3=await browser.newContext({serviceWorkers:'block'});
    const b=await c2.newPage(),other=await c3.newPage();
    await Promise.all([waitReady(b),waitReady(other)]);
    await Promise.all([signIn(a,e1,p1),signIn(b,e1,p1),signIn(other,e2,p2)]);
    const [dataA,dataB]=await Promise.all([localData(a),localData(other)]);
    assert.equal(dataA.trainings.length+dataA.weights+dataA.paces,0,'Account A must be dedicated and empty');
    assert.equal(dataB.trainings.length+dataB.weights+dataB.paces,0,'Account B must be dedicated and empty');
    const name='STRIDE automated check '+Date.now();
    let created=false;
    try{
      await a.locator('#newTop').click();
      await a.locator('#tname').fill(name);
      await a.locator('#trainingForm button[type=submit]').click();
      created=true;
      await a.waitForFunction(()=>document.querySelector('[data-account-status]').textContent.includes('Gesynchroniseerd'),{timeout:30000});
      await b.locator('[data-account-sync]').click();
      await b.waitForFunction(n=>Object.keys(localStorage).some(k=>/^stride-online-v1-account-[a-f0-9-]{36}$/i.test(k)&&JSON.parse(localStorage.getItem(k)).trainings.some(t=>t.name===n)),name,{timeout:30000});
      await other.locator('[data-account-sync]').click();
      assert.equal((await localData(other)).trainings.length,0);
      console.log('PASS: actual account login, cloud upload/download, isolated test account.');
    }finally{
      if(created){
        await plan(a);
        const t=(await localData(a)).trainings.find(x=>x.name===name);
        if(t){a.once('dialog',d=>d.accept());await a.locator('[data-edit="'+t.id+'"]').first().click();await a.locator('#trainingDialog [data-delete]').click();await a.waitForFunction(()=>document.querySelector('[data-account-status]').textContent.includes('Gesynchroniseerd'),{timeout:30000});}
      }
    }
  }finally{await browser.close()}
})().catch(err=>{console.error('Live check failed:',err.name,err.message?.split('\n')[0]);process.exitCode=1});
