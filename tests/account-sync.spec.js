const { test, expect } = require('@playwright/test');

// The real database's ownership policies are tested separately. Here two
// isolated browser sessions exercise the actual STRIDE UI with a fake service.
const sdk = `
export function createClient(){
  const storage='stride-test-session'; let current=JSON.parse(localStorage.getItem(storage)||'null'), listener;
  async function request(action, payload={}){
    return fetch('/__stride_test_api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,user:current?.user?.id,...payload})}).then(r=>r.json());
  }
  return {
    auth:{
      onAuthStateChange(fn){listener=fn;queueMicrotask(()=>fn('INITIAL_SESSION',current))},
      async getSession(){return {data:{session:current},error:null}},
      async signInWithPassword({email,password}){
        if(password!=='test-password')return {data:{session:null},error:{message:'Invalid login credentials'}};
        current={user:{id:email,email}};localStorage.setItem(storage,JSON.stringify(current));listener?.('SIGNED_IN',current);
        return {data:{session:current},error:null};
      },
      async signUp(){return {data:{session:null},error:null}},
      async resetPasswordForEmail(){return {data:{},error:null}},
      async signOut(){current=null;localStorage.removeItem(storage);listener?.('SIGNED_OUT',null);return {error:null}}
    },
    from(table){return {select(){return this},eq(){return this},maybeSingle(){return table==='stride_user_data'?request('read'):Promise.resolve({data:null,error:null})}}},
    rpc(name,args){return name==='stride_save_snapshot'?request('write',args):Promise.resolve({data:null,error:null})}
  }
}
`;

async function mock(context, rows){
  await context.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/+esm',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdk}));
  await context.route('**/__stride_test_api',async r=>{
    const d=r.request().postDataJSON(); let result;
    if(!d.user)result={data:null,error:{message:'Unauthenticated'}};
    else if(d.action==='read') result={data:rows.get(d.user)||null,error:null};
    else{
      const current=rows.get(d.user); const revision=current?.revision||0;
      if(revision!==d.p_expected_revision)result={data:null,error:{code:'40001',message:'STRIDE_SYNC_CONFLICT'}};
      else {rows.set(d.user,{revision:revision+1,snapshot:d.p_snapshot});result={data:revision+1,error:null}}
    }
    await r.fulfill({json:result});
  });
}
async function open(page){
  await page.goto('http://127.0.0.1:4173/');
  await expect(page.locator('[data-account-open]')).toBeEnabled();
}
async function login(page,email,password='test-password'){
  await page.locator('[data-account-open]').click();
  await page.locator('#strideEmail').fill(email);
  await page.locator('#stridePassword').fill(password);
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('[data-account-label]')).toHaveText(email);
  await expect(page.locator('#accountDialog')).toBeHidden();
  await expect(page.locator('[data-account-sync]')).toBeEnabled();
  await expect(page.locator('[data-account-status]')).toContainText('Gesynchroniseerd',{timeout:15000});
}
async function training(page,name){
  await page.locator('#newTop').click();
  await page.locator('#tname').fill(name);
  await page.locator('#trainingForm button[type=submit]').click();
  await expect(page.locator('#trainingDialog')).toBeHidden();
}
async function logout(page){
  await page.locator('[data-account-open]').click();
  await page.locator('[data-auth-signout]').click();
  await expect(page.locator('[data-account-label]')).toHaveText('Gastmodus');
  await expect(page.locator('#accountDialog')).toBeHidden();
}

test('two browsers synchronize and a second account cannot see the first account data',async ({browser,context,page})=>{
  const rows=new Map();
  await mock(context,rows);
  const second=await browser.newContext({serviceWorkers:'block'});
  try{
    await mock(second,rows);
    await open(page);
    await login(page,'a@example.invalid');
    await training(page,'Alleen account A');
    await expect.poll(()=>rows.get('a@example.invalid')?.snapshot.trainings.map(x=>x.name)||[]).toContain('Alleen account A');
    const other=await second.newPage();await open(other);await login(other,'a@example.invalid');
    await other.locator('[data-tab=plan]').click();
    await expect(other.locator('#view')).toContainText('Alleen account A');
    await training(other,'Vanaf tweede apparaat');
    await expect.poll(()=>rows.get('a@example.invalid')?.snapshot.trainings.map(x=>x.name)||[]).toContain('Vanaf tweede apparaat');
    await page.locator('[data-account-sync]').click();
    await page.locator('[data-tab=plan]').click();
    await expect(page.locator('#view')).toContainText('Vanaf tweede apparaat');
    await logout(other);await login(other,'b@example.invalid');
    await other.locator('[data-tab=plan]').click();
    await expect(other.locator('#view')).not.toContainText('Alleen account A');
    await expect(other.locator('#view')).not.toContainText('Vanaf tweede apparaat');
    await expect.poll(()=>rows.get('b@example.invalid')?.snapshot.trainings.length).toBe(0);
  }finally{await second.close()}
});

test('registration, failed login and password reset messages',async ({context,page})=>{
  await mock(context,new Map());await open(page);
  await page.locator('[data-account-open]').click();
  await page.locator('#strideEmail').fill('test@example.invalid');
  await page.locator('[data-auth-mode=register]').click();
  await page.locator('#stridePassword').fill('test-password');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('[data-auth-message]')).toContainText('bevestig je e-mailadres');
  await page.locator('[data-auth-mode=login]').click();
  await page.locator('#stridePassword').fill('incorrect');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('[data-auth-message]')).toContainText('Invalid login credentials');
  await page.locator('[data-auth-mode=reset]').click();
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('[data-auth-message]')).toContainText('herstelmail');
});

test('stale device cannot silently overwrite a newer revision',async ({context,page})=>{
  const rows=new Map();await mock(context,rows);await open(page);await login(page,'a@example.invalid');
  await expect.poll(()=>rows.get('a@example.invalid')?.revision).toBe(1);
  // Simulate a change from another device while this device edits.
  const row=rows.get('a@example.invalid');rows.set('a@example.invalid',{revision:2,snapshot:{...row.snapshot,importGroup:'u20'}});
  await training(page,'Lokale wijziging');
  await expect(page.locator('[data-account-status]')).toContainText('Synchronisatieconflict');
  expect(rows.get('a@example.invalid').revision).toBe(2);
  expect(rows.get('a@example.invalid').snapshot.trainings).toEqual([]);
  await page.locator('[data-account-open]').click();
  await expect(page.locator('[data-conflict]')).toBeVisible();
  await expect(page.locator('[data-use-cloud]')).toBeVisible();
  await expect(page.locator('[data-use-local]')).toBeVisible();
});
