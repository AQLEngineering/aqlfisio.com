// Run from the repository root with Playwright available (npm exec or PLAYWRIGHT_MODULE).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const http = require('node:http'), fs=require('node:fs/promises'), path=require('node:path')
const server=http.createServer(async(req,res)=>{try{
 let p=path.join(process.cwd(),new URL(req.url,'http://localhost').pathname);if(p.endsWith('/'))p+='index.html';
 const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg'}
 res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))
}catch{res.statusCode=404;res.end('Not found')}})
async function run(){
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port
const browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})})
const ids=['gabinete','clinic','care','intelligence'],names=['Gabinete','Clinic','Care','Intelligence']
const plans=ids.map((id,i)=>({id,name:names[i],normalCents:2000+1000*i,promoCents:1600+1000*i,promoStarts:'2000-01-01',promoEnds:'2099-12-31',promoMonths:7,communications:123+i*125,lia:i===3?789:0}))
for (const lang of ['', 'es/']) for (const width of [1440,390]) for (const mode of ['published','preview','404','malformed','expired','app-old','app-404','app-invalid','app-future']){
 const context=await browser.newContext({viewport:{width,height:900},locale:lang?'es-ES':'pt-PT'})
 const page=await context.newPage()
 const urls=[]
 await page.route('https://aqlapps.com/version.json',r=>r.fulfill({status:mode==='app-404'?404:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({apps:{fisio:mode==='app-old'?'1.15.574':mode==='app-invalid'?'1.15.575-beta':mode==='app-future'?'1.16.0':'1.15.575'}})}))
 await page.route('**/functions/v1/fisio-commercial-catalog/*',r=>{urls.push(r.request().url());return r.fulfill({status:mode==='404'?404:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({mode:['expired','malformed','app-old','app-404','app-invalid','app-future'].includes(mode)?'published':mode,catalog:{revision:'synthetic-fixture',plans:mode==='malformed'?[]:mode==='expired'?plans.map(p=>({...p,promoEnds:'2001-01-01'})):plans}})})})
 await page.goto('http://127.0.0.1:'+port+'/'+lang,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.querySelector('.plans article'))
 await page.waitForTimeout(300)
 assert.equal(urls.length,1);assert.ok(urls[0].endsWith('/catalog'))
 const active=['published','expired','app-future'].includes(mode)
 assert.equal(await page.locator('html').getAttribute('data-commercial-catalog-revision'),active?'synthetic-fixture':null)
 if(active){
  const first=await page.locator('#plano-gabinete strong').textContent()
  assert.match(first,mode==='expired'?/20,00/:/16,00/)
  assert.match(await page.locator('#plano-gabinete').textContent(),/123 créditos/)
  assert.match(await page.locator('#plano-intelligence').textContent(),/789 créditos LIA/)
  assert.match(await page.locator('#precos .comparison').textContent(),/789 créditos LIA/)
  assert.match(await page.locator('.catalog-assurance').textContent(),/custo|coste/)
  const conditions = await page.locator('#conditions').textContent()
  assert.doesNotMatch(conditions,/pagamento anual|pago anual|oferta anual|meses gratis|dois meses de oferta/i)
  assert.doesNotMatch(conditions,/14,90 €|\+4,90 €|13,50 €|Até 250 utentes|Hasta 250 pacientes/i)
  assert.equal(await page.locator('.catalog-simulate a').getAttribute('href'),'https://aqlapps.com/fisio/?signup=1')
  assert.equal(await page.locator('#plano-clinic a').getAttribute('href'),'https://aqlapps.com/fisio/?signup=1&plan=clinic')
  const schema=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());assert.equal(schema['@graph'].find(item=>item['@type']==='SoftwareApplication').offers[0].price,mode==='expired'?'20.00':'16.00')
  const fit=await page.locator('#precos').evaluate(el=>Array.from(el.querySelectorAll('.plans article')).every(x=>x.scrollWidth<=x.clientWidth+1))
  assert.ok(fit)
 } else {assert.match(await page.locator('#plano-gabinete strong').textContent(),/14,90/);assert.equal(await page.locator('.catalog-simulate').count(),0);assert.match(await page.locator('#conditions').textContent(),/Pagamento anual|Pago anual/)}
 await context.close()
 console.log('PASS',lang||'pt',width,mode)
}
for(const lang of ['', 'es/']){
 const page=await browser.newPage()
 await page.route('https://aqlapps.com/version.json',r=>r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({apps:{fisio:'1.15.575'}})}))
 await page.route('**/functions/v1/fisio-commercial-catalog/*',r=>r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({mode:'published',catalog:{revision:'synthetic-fixture',plans}})}))
 await page.goto('http://127.0.0.1:'+port+'/'+lang+'agenda-clinica/',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.documentElement.dataset.commercialCatalogRevision)
 assert.match(await page.locator('.plan-note').textContent(),/16,00/)
 assert.doesNotMatch(await page.locator('.plan-note').textContent(),/14,90/)
 await page.close()
 console.log('PASS subpage',lang||'pt')
}
await browser.close();server.close()
}
run().catch(e=>{console.error(e);process.exit(1)})
