// Retire the introductory rates in place without rebuilding the old landing page.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(file,'utf8')
const date=new Date().toISOString().slice(0,10)
if(date<'2027-01-01' && process.argv[2]!=='--check')throw Error('Offer still active')
const changed=new Map()
let sitemap=read('sitemap.xml')
for(const [,url] of sitemap.matchAll(/<loc>https:\/\/www.aqlfisio.com\/(.*?)<\/loc>/g)){
  const file=url+'index.html'
  let html=read(file)
  if(!/31\/12\/2026|2026-12-31/.test(html))continue
  if(url===''||url==='es/'){
    const prices=[]
    html=html.replace(/<strong>[\d,]+ €<\/strong>( \/ m[êe]s<\/span>)<div>[^<]*?(\d+,\d+) €\/m[êe]s<\/div>/g,(_,unit,price)=>{
      prices.push(price.replace(',','.'))
      return '<strong>'+price+' €</strong>'+unit
    })
    assert.deepEqual(prices,['19.90','39.90','69.90','99.90'])
    html=html.replace(/<p class="campaign">.*?<\/p>/g,'')
      .replace(/Desde <b>14,90 €\/(m[êe]s)<\/b>[^<]+↓/,'Desde <b>19,90 €/$1</b> + IVA ↓')
      .replace(/(<script type="application\/ld\+json">)(.+?)(<\/script>)/,(_,a,data,b)=>{
        const schema=JSON.parse(data)
        schema['@graph'].find(item=>item['@type']==='SoftwareApplication').offers.forEach((offer,i)=>{
          offer.price=offer.priceSpecification.price=prices[i]
          delete offer.priceValidUntil
          delete offer.description
        })
        return a+JSON.stringify(schema)+b
      })
  }else{
    html=html.replace(/<p class="eyebrow">[^<]*31\/12\/2026[^<]*<\/p>/g,'').replace(/<p>Gabinete 14,90 €[^<]*<\/p>/g,'')
  }
  assert(!/31\/12\/2026|2026-12-31|Gabinete 14,90|Desde <b>14,90 €\/m[êe]s/.test(html),file)
  changed.set(file,html)
  const tag='<loc>https://www.aqlfisio.com/'+url+'</loc>'
  sitemap=sitemap.replace(tag,tag+'<lastmod>'+date+'</lastmod>')
  sitemap=sitemap.replace(/<\/lastmod><lastmod>[^<]+<\/lastmod>/g,'</lastmod>')
}
console.log('Campaign pages:',[...changed.keys()])
if(changed.size && process.argv[2]!=='--check'){
  for(const [file,html] of changed)fs.writeFileSync(file,html)
  fs.writeFileSync('sitemap.xml',sitemap)
  fs.writeFileSync('website-version.txt','2027.01.01.1\n')
}
