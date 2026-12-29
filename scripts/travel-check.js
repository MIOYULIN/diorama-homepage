import assert from 'node:assert/strict'
import {pixels,changed,settle} from './play-check.js'
import {site} from '../src/config/site.js'

export async function travel(browser,url,watch,root){
  const page=await browser.newPage({viewport:{width:640,height:480},hasTouch:true,reducedMotion:'reduce'})
  watch(page)
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'gpu',{value:undefined})
    new MutationObserver(()=>{
      const t=document.querySelector('#world-canvas')?.dataset.door
      if(t==='1.000')sessionStorage.setItem('entered','seen')
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-door']})
  })
  await page.goto(url+'#home');await settle(page,0)
  assert.equal(await page.getAttribute('html','data-lighting'),'probes')
  const frame=await pixels(page)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelector('#play').click();resolve()}))))
  await page.waitForSelector('#play.paused')
  const paused=await pixels(page)
  changed(frame,paused,50,'ambient animation')
  assert(paused.equals(await pixels(page)),'paused scene changed')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.keyboard.press('2');await settle(page,1)
  const angle=()=>page.getAttribute('#main','data-angle')
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(()=>Number(document.querySelector('main').dataset.angle.split(',')[0])<-.04)
  const saved=await angle()
  await page.click('.portal:visible');await page.waitForURL('**/work.html')
  await page.goBack();await settle(page,1)
  assert.equal(await angle(),saved)
  await page.click('.portal:visible');await page.click('.strip a');await settle(page,1)
  for(const key of 'wasd')await page.keyboard.press(key)
  assert.equal(await angle(),'0.000,0.000')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(()=>Number(document.querySelector('main').dataset.angle.split(',')[0])>.04)
  assert.equal(await page.getAttribute('html','data-stage'),'1')
  await page.keyboard.press('Escape');await settle(page,1)
  await page.waitForSelector('#main[data-angle="0.000,0.000"]')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForSelector('#play:visible')
  await page.evaluate(()=>{
    document.querySelector('#play').click()
    document.querySelector('.portal:not([hidden])').click()
    if(!document.documentElement.classList.contains('crossing'))throw Error('No passage')
  })
  await page.waitForURL('**/work.html')
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('entered')),'seen')
  await page.evaluate(()=>sessionStorage.removeItem('entered'))
  await page.click('.strip a');await page.waitForURL('**/#work')
  await page.waitForSelector('html.world-ready:not(.crossing) .portal:visible')
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('entered')),'seen')
  assert.equal(await page.getAttribute('html','data-stage'),'1')
  await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.waitForSelector('html[data-renderer=html] .world-fallback')
  assert.equal(await page.locator('#island-map a:visible').count(),6)
  await page.close()
  console.log('WebGL2 navigation and context loss passed')
}

export async function fallback(browser,url,watch,root){
  const basic=await browser.newPage()
  watch(basic)
  await basic.addInitScript(()=>{
    Object.defineProperty(navigator,'gpu',{value:undefined})
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args)}
  })
  await basic.goto(url)
  assert.equal(await basic.getAttribute('html','data-renderer'),'html')
  assert(!await basic.isVisible('#play')&&await basic.isVisible('.world-fallback'))
  await basic.screenshot({path:root+'/fallback.png'})
  for(const [i,id] of Object.keys(site.nav).entries()){
    if(!i)continue
    await basic.locator('#island-map a').nth(i).click()
    await basic.waitForURL('**/'+id+'.html')
    assert.equal(await basic.getAttribute('html','data-renderer'),'html')
    assert(await basic.isVisible('#'+id+'-title'))
    assert(!await basic.isVisible('#expand'))
    await basic.click('.strip a');await basic.waitForURL('**/#'+id)
  }
  await basic.locator('#island-map a').nth(5).click();await basic.waitForURL('**/contact.html')
  for(const width of [320,360,768,820,1024,1366]){
    await basic.setViewportSize({width,height:740})
    assert(await basic.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'contact overflow '+width)
  }
  await basic.close()
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
  watch(plain)
  await plain.goto(url)
  assert.equal(await plain.locator('#island-map b:visible').count(),6)
  assert(await plain.locator('.world-fallback img').evaluate(e=>e.naturalWidth>0))
  for(const [i,id] of Object.keys(site.nav).entries()){
    if(!i)continue
    await plain.locator('#island-map a').nth(i).click()
    await plain.waitForURL('**/'+id+'.html')
    assert(await plain.isVisible('#'+id+'-title'))
    assert(!await plain.isVisible('canvas'))
    if(id==='work'){
      await plain.locator('summary').first().click()
      assert(await plain.getByText(site.projects[0].detail,{exact:true}).isVisible())
    }
    if(id==='contact')assert(await plain.isVisible('#email-link'))
    await plain.click('.strip a');await plain.waitForURL('**/#'+id)
  }
  await plain.close()
  console.log('HTML navigation and five pages passed, including JS disabled')
}
export async function gpu(browser,url,watch,root){
  const p=await browser.newPage({viewport:{width:640,height:480},reducedMotion:'reduce'})
  watch(p)
  p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Irradiance'))console.log(m.text())})
  for(const [path,name] of [['#work','outside'],['contact.html','inside']]){
    await p.goto(url+path)
    await p.waitForSelector('html[data-renderer=webgl2][data-lighting=webgpu]',{state:'attached',timeout:60000})
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await p.screenshot({path:root+'/gpu-'+name+'.png'})
    console.log('WebGPU compute + WebGL2 passed:',name)
  }
  await p.close()
}
