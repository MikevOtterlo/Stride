const {test,expect}=require('@playwright/test')
const fs=require('node:fs'), http=require('node:http')
test('oude serviceworker vernieuwt cache, behoudt opslag en opent offline',async({page,context})=>{
 let current=false
 const server=http.createServer((req,res)=>{
  const path=req.url.split('?')[0].slice(1)||'index.html'
  if(!/^[a-z0-9.\-]+$/i.test(path)||!fs.existsSync('src/'+path)){res.writeHead(404);res.end();return}
  res.setHeader('content-type',path.endsWith('.js')?'application/javascript':path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'application/octet-stream')
  res.setHeader('cache-control','no-store')
  res.end(fs.readFileSync(!current&&path==='sw.js'?'tests/previous-worker.js':'src/'+path))
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;localStorage.setItem('test-preserve','ok')})
 await expect.poll(()=>page.evaluate(()=>caches.keys())).toContain('stride-two-2.2.11')
 current=true
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true}));await r.update();await changed})
 await expect.poll(()=>page.evaluate(()=>caches.keys())).toEqual(['stride-two-2.3.1'])
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'})
 await expect(page.locator('.month23')).toBeVisible()
 expect(await page.evaluate(()=>localStorage.getItem('test-preserve'))).toBe('ok')
 }finally{server.closeAllConnections();server.close()}
})
