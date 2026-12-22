(() => {
  function reveal(){
    const node=document.getElementById(location.hash.slice(1))
    if(!node)return
    const box=node.matches('#lia-actions')?node.querySelector('details'):node.closest('details')
    if(box){box.open=true;node.scrollIntoView()}
  }
  window.addEventListener('hashchange',reveal)
  reveal()
  const expiry=Date.UTC(2027,0,1)
  function checkCampaign(){
    if(document.documentElement.dataset.commercialCatalogRevision)return
    const delay=expiry-Date.now()
    if(delay>0){setTimeout(checkCampaign,Math.min(delay,2147483647));return}
    const plans=document.querySelectorAll('.plans article')
    if(!plans[0]?.querySelector('div'))return
    const es=document.documentElement.lang==='es-ES'
    const prices=Array.from(plans,plan=>plan.querySelector('div').textContent.match(/\d+,\d+/)[0])
    plans.forEach((plan,i)=>{
      plan.querySelector('strong').textContent=prices[i]+' €'
      plan.querySelector('div').remove()
    })
    document.querySelectorAll('.campaign').forEach(el=>el.remove())
    document.querySelector('.price').textContent='Desde '+prices[0]+' €/'+(es?'mes':'mês')+' + IVA ↓'
    const data=document.querySelector('script[type="application/ld+json"]')
    const schema=JSON.parse(data.textContent)
    schema['@graph'].find(item=>item['@type']==='SoftwareApplication').offers.forEach((item,i)=>{
      item.price=item.priceSpecification.price=prices[i].replace(',','.')
      delete item.priceValidUntil
      delete item.description
    })
    data.textContent=JSON.stringify(schema)
  }
  checkCampaign()
})()
