// Real Auth + PostgREST integration on a disposable LOCAL Supabase stack.
// No production credentials, users, or data. No SDK/API mocking.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const {randomUUID,randomBytes}=require('node:crypto');
const site='http://127.0.0.1:4173/';
const cfg=JSON.parse(fs.readFileSync(process.env.STRIDE_LOCAL_STATUS,'utf8'));
const api=cfg.API_URL || cfg.api_url;
const anon=cfg.ANON_KEY || cfg.PUBLISHABLE_KEY;
const admin=cfg.SERVICE_ROLE_KEY || cfg.SECRET_KEY;
assert.ok(api && anon && admin,'Local CLI status lacks API keys');
assert.ok(['127.0.0.1','localhost'].includes(new URL(api).hostname),'Never run integration tests against hosted Supabase');
const mail=cfg.MAILPIT_URL || cfg.INBUCKET_URL || 'http://127.0.0.1:54324';
assert.ok(['127.0.0.1','localhost'].includes(new URL(mail).hostname));
const source=fs.readFileSync('account.js','utf8');
const localSource=source
  .replace(/https:\/\/[a-z0-9]+\.supabase\.co/g,api.replace(/\/$/,''))
  .replace(/sb_publishable_[a-zA-Z0-9_-]+/g,anon)
  .replaceAll('https://stride-nine-pied.vercel.app/',site)
  .replaceAll('https://mikevotterlo.github.io/Stride/',site);
assert.notEqual(localSource,source);
assert.ok(!/https:\/\/[a-z0-9]+\.supabase\.co/.test(localSource),'Hosted endpoint still present');
assert.ok(localSource.includes(anon) && !localSource.includes(admin),'Only the local public key may reach the browser');
const assets=new Map([['/','index.html'],['/index.html','index.html'],['/account.js','account.js'],['/usage.js','usage.js'],['/team.js','team.js'],['/core.js','core.js'],['/stride-team.css','stride-team.css'],['/manifest-trainer.json','manifest-trainer.json'],['/manifest.json','manifest.json'],['/sw.js','sw.js'],['/icon.svg','icon.svg'],['/icon-180.png','icon-180.png'],['/icon-192.png','icon-192.png'],['/icon-512.png','icon-512.png']]);
const types={css:'text/css; charset=utf-8',html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png'};
const server=http.createServer((req,res)=>{
  const path=assets.get(new URL(req.url,site).pathname);
  if(!path){res.writeHead(404);res.end();return}
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',types[path.split('.').pop()]||'application/octet-stream');
  res.end(path==='account.js'?localSource:fs.readFileSync(path));
});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function request(path,{method='GET',key=anon,token,body}={}){
  const res=await fetch(api.replace(/\/$/,'')+path,{method,headers:{apikey:key,Authorization:'Bearer '+(token||key),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await res.json().catch(()=>null);
  return {ok:res.ok,status:res.status,data};
}
const assertOK=(r,label)=>{assert.ok(r.ok,label+' (HTTP '+r.status+')');return r.data};
async function signupWithMail(page,email,password){
  await page.locator('[data-account-open]').click();
  await page.locator('[data-auth-mode=register]').click();
  await page.locator('#strideEmail').fill(email);
  await page.locator('#stridePassword').fill(password);
  await page.locator('[data-auth-submit]').click();
  await page.waitForFunction(()=>document.querySelector('[data-auth-message]').textContent.includes('bevestig je e-mailadres'),{},{timeout:20000});
  let id;
  for(let i=0;i<30&&!id;i++){
    const r=await fetch(mail+'/api/v1/messages');
    if(r.ok){const list=await r.json();id=(list.messages||[]).find(m=>(m.To||[]).some(t=>t.Address===email))?.ID}
    if(!id)await pause(1000);
  }
  assert.ok(id,'Confirmation email not delivered to local Mailpit');
  const message=await fetch(mail+'/api/v1/message/'+encodeURIComponent(id)).then(r=>r.json());
  const html=message.HTML||message.Text||'';
  const matches=[...html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map(x=>x[0].replaceAll('&amp;','&'));
  const link=matches.find(x=>x.includes('/auth/v1/verify')&&x.includes('type=signup'));
  assert.ok(link,'No confirmation link found in local message');
  assert.ok(['127.0.0.1','localhost'].includes(new URL(link).hostname),'Unexpected verification URL');
  await page.goto(link,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(e=>document.querySelector('[data-account-label]')?.textContent===e,email,{timeout:30000});
  await syncReady(page);
}
async function ready(page){
  await page.goto(site);
  await page.waitForFunction(()=>document.querySelector('[data-account-status]').textContent.includes('Gegevens blijven op dit apparaat'),{},{timeout:30000});
}
async function syncReady(page){
  await page.waitForFunction(()=>document.querySelector('[data-account-status]').textContent.includes('Gesynchroniseerd'),{},{timeout:30000});
}
async function login(page,email,password){
  await page.locator('[data-account-open]').click();
  await page.locator('#strideEmail').fill(email);
  await page.locator('#stridePassword').fill(password);
  await page.locator('[data-auth-submit]').click();
  await page.locator('#accountDialog').waitFor({state:'hidden',timeout:30000});
  await page.waitForFunction(e=>document.querySelector('[data-account-label]')?.textContent===e,email,{timeout:30000});
  await syncReady(page);
}
async function token(email,password){
  return assertOK(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}),'Password login').access_token;
}
async function training(page,name){
  await page.locator('#newTop').click();
  await page.locator('#tname').fill(name);
  await page.locator('#trainingForm button[type=submit]').click();
  await page.locator('#trainingDialog').waitFor({state:'hidden'});
}
async function waitTraining(page,name){
  await page.waitForFunction(n=>Object.keys(localStorage).some(k=>/^stride-online-v1-account-[a-f0-9-]{36}$/i.test(k)&&JSON.parse(localStorage.getItem(k)).trainings.some(t=>t.name===n)),name,{timeout:30000});
}
(async()=>{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4173,'127.0.0.1',resolve)});
  const suffix=randomUUID(),emailA='stride-a-'+suffix+'@example.com',emailB='stride-b-'+suffix+'@example.com';
  const passA=randomBytes(24).toString('base64url'),passB=randomBytes(24).toString('base64url');
  const browser=await chromium.launch();
  try{
    const contexts=await Promise.all([0,1,2].map(()=>browser.newContext({serviceWorkers:'block'})));
    // A real signup and email confirmation (Mailpit captures email locally).
    const [a,b,c]=await Promise.all(contexts.map(x=>x.newPage()));
    await Promise.all([ready(a),ready(b),ready(c)]);
    await signupWithMail(a,emailA,passA);
    console.log('PASS real registration and email confirmation in local Auth');
    // A second confirmed account is provisioned by the official Auth Admin API.
    const userB=assertOK(await request('/auth/v1/admin/users',{method:'POST',key:admin,body:{email:emailB,password:passB,email_confirm:true}}),'Provision temporary account B');
    assert.ok(userB.id);
    await login(b,emailA,passA);
    await login(c,emailB,passB);
    console.log('PASS real password sign-in in independent browser contexts');
    const name='STRIDE CI '+suffix;
    await training(a,name);
    await syncReady(a);
    await b.locator('[data-account-sync]').click();
    await waitTraining(b,name);
    await b.locator('[data-tab=plan]').click();
    assert.ok((await b.locator('#view').textContent()).includes(name));
    await training(b,'Second device '+suffix);
    await syncReady(b);
    await a.locator('[data-account-sync]').click();
    await waitTraining(a,'Second device '+suffix);
    console.log('PASS two-way cloud synchronization using actual PostgREST');
    const [ta,tb]=await Promise.all([token(emailA,passA),token(emailB,passB)]);
    const ra=assertOK(await request('/rest/v1/stride_user_data?select=user_id,snapshot,revision',{token:ta}),'Read own data');
    assert.equal(ra.length,1);assert.equal(ra[0].snapshot.trainings.length,2);
    const rb=assertOK(await request('/rest/v1/stride_user_data?select=user_id,snapshot,revision',{token:tb}),'Read account B');
    assert.ok(rb.every(x=>x.user_id===userB.id && x.snapshot.trainings.length===0));
    const forbidden=assertOK(await request('/rest/v1/stride_user_data?user_id=eq.'+ra[0].user_id+'&select=user_id',{token:tb}),'Read other user');
    assert.equal(forbidden.length,0);
    const cross=await request('/rest/v1/stride_user_data?user_id=eq.'+ra[0].user_id,{method:'PATCH',token:tb,body:{snapshot:{trainings:[],weights:[]}}});
    const unchanged=assertOK(await request('/rest/v1/stride_user_data?select=snapshot,revision',{token:ta}),'Verify other user write did not affect data');
    assert.equal(unchanged[0].snapshot.trainings.length,2);
    const stale=await request('/rest/v1/rpc/stride_save_snapshot',{method:'POST',token:ta,body:{p_snapshot:ra[0].snapshot,p_expected_revision:ra[0].revision-1}});
    assert.ok(!stale.ok && stale.data?.code==='40001','Stale snapshot must be rejected');
    const anonymous=await request('/rest/v1/stride_user_data?select=user_id');
    assert.ok(!anonymous.ok || anonymous.data?.length===0,'Anonymous read exposed data');
    await c.locator('[data-tab=plan]').click();
    assert.ok(!(await c.locator('#view').textContent()).includes(name));
    console.log('PASS actual RLS, anonymous denial and stale-revision protection');
    await a.locator('[data-account-open]').click();
    await a.locator('[data-auth-signout]').click();
    await a.waitForFunction(()=>document.querySelector('[data-account-label]')?.textContent==='Gastmodus');
    await a.locator('[data-tab=plan]').click();
    assert.ok(!(await a.locator('#view').textContent()).includes(name));
    console.log('PASS logout hides account data');
  }finally{await browser.close()}
})().catch(err=>{console.error('Integration check failed:',err.name,err.message?.split('\n')[0]);process.exitCode=1}).finally(()=>server.close());
