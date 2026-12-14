const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
try{
const p=await b.newPage()
p.on('pageerror',console.error)
p.setDefaultTimeout(3500)
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/index.html')).href)
await p.context().setOffline(true)
await p.getByText('Заполнить примером').click()
await p.evaluate(()=>document.fonts.ready)
for(const width of [1440,1024,768,375,320]){
 await p.setViewportSize({width,height:900})
 await p.locator('.submit').click()
 const cost=async()=> (await p.locator('.summary strong').innerText()).replace(/\s/g,'')
 assert.equal(await cost(),'11220₽')
 assert.equal(await p.locator('#result').getByText('За строку',{exact:true}).count(),0)
 assert.equal(await p.locator('.detail.headings span').count(),6)
 assert.equal(await p.locator('.costs').first().locator('span').count(),5)
 if(width===375)await p.locator('#result').screenshot({path:'../result-mobile.png',animations:'disabled'})
 console.log(width,await p.evaluate(()=>document.documentElement.scrollWidth))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 async function download(format,file){
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.getByText('Скачать '+format).click()])
  assert(d.suggestedFilename().endsWith(format==='PDF'?'.pdf':'.xlsx'))
  await d.saveAs(file)
 }
 if(width===1440||width===375){
  await download('PDF','../Пример.pdf')
  await download('Excel','../Пример.xlsx')
 }
 if(width===1440)await p.locator('#result').screenshot({path:'../result.png',animations:'disabled'})
 if(width===1440||width===375){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({animations:'disabled',path:'../'+(width===1440?'desktop':'mobile')+'.png'})}
 await p.getByText('Самовывоз',{exact:true}).click()
 assert.equal(await p.locator('#result').count(),0)
 assert.equal(await p.locator('.downloads').count(),0)
 await p.locator('.submit').click()
 assert.equal(await cost(),'9920₽')
 await p.getByText('Транспортная компания',{exact:true}).click()
}
await p.reload()
assert.equal(await p.locator('#ru').inputValue(),'1300')
await p.fill('#ru','')
await p.locator('.submit').click()
await p.getByText('Укажите стоимость доставки по России').waitFor()
await p.getByText('Добавить товар',{exact:true}).click()
assert.equal(await p.locator('.product').count(),4)
await p.getByLabel('Удалить товар 4').click()
await p.getByText('По тарифу',{exact:true}).click()
await p.fill('#fee','500')
await p.fill('#kg','3')
await p.fill('#min','5')
await p.locator('select[aria-label="Правило перевозчика"]').selectOption('1')
await p.getByText(/Перевозчик принимает/).waitFor()
await p.getByText('По счёту',{exact:true}).click()
await p.fill('#bill','0')
await p.fill('#ru','0')
await p.getByLabel('Количество',{exact:true}).first().fill('3')
await p.locator('.submit').click()
const unit=await p.locator('.costs').first().locator('span').last().textContent()
assert.equal(unit.replace(/\s/g,''),'За1шт.300₽')
assert.equal((await p.locator('.summary strong').innerText()).replace(/\s/g,''),'4020₽')
console.log('OK')
}finally{await b.close()}
})()





