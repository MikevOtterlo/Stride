const { test, expect } = require('@playwright/test');
const endpoint='https://troeznmuccuxvvnnhhtw.supabase.co';
const redirect='https://mikevotterlo.github.io/Stride/';
async function setup(page,enabled){
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/+esm',route=>route.fulfill({
    contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},
    body:"export function createClient(url){return {auth:{onAuthStateChange(){},async getSession(){return {data:{session:null},error:null}},async signInWithOAuth({provider,options}){if(!options.skipBrowserRedirect)throw Error('Explicit redirect required');return {data:{url:url+'/auth/v1/authorize?provider='+provider+'&redirect_to='+encodeURIComponent(options.redirectTo)},error:null}}}}}"
  }));
  await page.route(endpoint+'/auth/v1/settings',async route=>{
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey,content-type','Access-Control-Allow-Methods':'GET,OPTIONS'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    return route.fulfill({json:{external:enabled},headers});
  });
  await page.route(endpoint+'/auth/v1/authorize?**',route=>route.fulfill({contentType:'text/html',body:'<h1>Test OAuth provider</h1>'}));
  await page.goto('/');
  await expect(page.locator('[data-account-open]')).toBeEnabled();
  await page.locator('[data-account-open]').click();
}
for(const provider of ['google','apple']){
  test(provider+' OAuth passes correct provider and callback to Auth',async ({page})=>{
    await setup(page,{google:true,apple:true});
    const result=page.waitForURL(endpoint+'/auth/v1/authorize?**');
    await page.locator('[data-auth-provider="'+provider+'"]').click();
    await result;
    const url=new URL(page.url());
    expect(url.searchParams.get('provider')).toBe(provider);
    expect(url.searchParams.get('redirect_to')).toBe(redirect);
    await expect(page.getByRole('heading',{name:'Test OAuth provider'})).toBeVisible();
  });
  test(provider+' not enabled shows understandable message without redirect',async ({page})=>{
    await setup(page,{google:false,apple:false});
    await page.locator('[data-auth-provider="'+provider+'"]').click();
    await expect(page.locator('[data-auth-message]')).toContainText('nog niet geactiveerd');
    await expect(page.locator('[data-auth-submit]')).toBeEnabled();
    await expect(page.locator('#strideEmail')).toBeVisible();
    expect(page.url()).not.toContain('/auth/v1/authorize');
  });
}
test('social buttons on sign-in and signup only',async ({page})=>{
  await setup(page,{google:true,apple:true});
  await expect(page.getByRole('button',{name:'Doorgaan met Google'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Doorgaan met Apple'})).toBeVisible();
  await page.locator('[data-auth-mode=register]').click();
  await expect(page.locator('[data-auth-provider=google]')).toBeVisible();
  await page.locator('[data-auth-mode=reset]').click();
  await expect(page.locator('[data-auth-provider=google]')).toBeHidden();
  await expect(page.locator('[data-auth-provider=apple]')).toBeHidden();
});
