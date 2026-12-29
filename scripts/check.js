import assert from 'node:assert/strict'
import {mkdir,readFile,readdir} from 'node:fs/promises'
import {withBrowser} from './browser.js'
import {readTheme} from './theme.js'
import {site} from '../src/config/site.js'
import {gallery,geometry,checkContent} from './detail-check.js'
import {explore,closeup,settle,checkPhysics} from './play-check.js'
import {travel,fallback,gpu} from './travel-check.js'
import {clearance} from './clearance.js'

const root='screenshots/harbour',ids=Object.keys(site.nav)
const {['--accent']:accent}=await readTheme()
const errors=[]
function watch(page){
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)})
}
for(const id of ids){
  const html=await readFile(`dist/${id==='home'?'index':id}.html`,'utf8')
  assert(!html.includes('{{')&&html.includes(site.name)&&html.includes('og:image'))
  assert.equal(html.includes('world-canvas'),id==='home')
}
assert((await readFile('dist/favicon.svg','utf8')).includes(accent))
for(const name of ['robots.txt','sitemap.xml'])assert((await readFile('dist/'+name,'utf8')).includes(site.url))
checkPhysics()
clearance()
await mkdir(root,{recursive:true})

async function tour(browser,url,mobile){
  const label=mobile?'mobile':'desktop',dir=`${root}/${label}`
  await mkdir(dir,{recursive:true})
  const options={viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,colorScheme:'light',reducedMotion:'reduce'}
  const page=await browser.newPage(options)
  watch(page)
  const {capture,finish}=gallery(page,dir,mobile)
  await page.goto(url+'#home')
  await settle(page,0)
  await page.evaluate(()=>document.fonts.ready)
  const rgb=accent.slice(1).match(/../g).map(v=>parseInt(v,16))
  assert.equal(await page.locator('h1').evaluate(el=>getComputedStyle(el).color),`rgb(${rgb.join(', ')})`)
  assert.equal(await page.locator('#play').isVisible(),false)
  assert(await page.evaluate(()=>{
    const c=document.querySelector('canvas'),gl=c.getContext('webgl2')
    return gl.getContextAttributes().antialias&&c.width>=innerWidth*devicePixelRatio-1
  }))
  const pins=page.locator('#island-map a')
  const jump=async i=>{await pins.nth(i).click();await settle(page,i)}
  await capture('entry-home')
  await geometry(page)
  await capture('scene-home',{clean:true})
  await closeup(page,0,capture,mobile)
  await jump(0)
  await page.click('#survey')
  await page.waitForSelector('#main[data-flight="1.000"]',{state:'attached'})
  await geometry(page)
  await capture('overview')
  await capture('island',{clean:true})
  for(let i=1;i<6;i++){
    const id=ids[i]
    await jump(i)
    await geometry(page)
    const portal=page.locator('.portal:visible')
    assert.equal(await portal.count(),1)
    assert.equal(await portal.getAttribute('href'),`./${id}.html`)
    await capture('entry-'+id)
    await capture('scene-'+id,{clean:true})
    // Open a real link in a tab so the original WebGL context stays alive during the tour.
    const [content]=await Promise.all([page.context().waitForEvent('page'),portal.click({modifiers:['Control']})])
    watch(content)
    await content.waitForLoadState()
    await checkContent(content,id,capture,mobile)
    await content.close()
    await page.bringToFront()
    await closeup(page,i,capture,mobile)
  }
  await jump(0)
  await explore(page,mobile,capture,jump)
  await page.close()
  // Sample the same camera track deterministically, independent of GPU frame times.
  const shot=await browser.newPage(options)
  watch(shot)
  await shot.goto(url+'robots.txt')
  await shot.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./styles.css"><canvas id="world-canvas"></canvas>')
  const module=(await readdir('dist')).find(s=>s.startsWith('scene-'))
  await shot.evaluate(async name=>{window.poster=(await import('./'+name)).createWorld(document.querySelector('canvas'),{poster:true})},module)
  for(let i=1;i<=5;i++){
    let previous
    for(const [name,percent] of [['door',49],['open',77],['inside',100]]){
      const opening=await shot.evaluate(([index,p])=>{
        window.poster.renderDoor(index,p/100)
        return Number(document.querySelector('canvas').dataset.open)
      },[i,percent])
      if(name==='door')assert(opening>0&&opening<.5);else assert.equal(opening,1)
      const frame=percent<100?await capture(name+'-'+ids[i],{content:shot,viewport:true}):await shot.screenshot()
      if(previous)assert(!frame.equals(previous),'static portal '+ids[i])
      previous=frame
    }
  }
  await shot.close();await finish()
}

await withBrowser((browser,url)=>gpu(browser,url,watch,root),true)
await withBrowser(async(browser,url)=>{
  await fallback(browser,url,watch,root)
  await travel(browser,url,watch,root)
  for(const mobile of [false,true])await tour(browser,url,mobile)
})
assert.deepEqual(errors,[])
console.log('All checks passed:',root)
