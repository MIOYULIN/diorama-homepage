import assert from 'node:assert/strict'
import sharp from 'sharp'
import {site} from '../src/config/site.js'
import {relief} from '../src/rooms.js'
import {pendant} from '../src/landscape.js'
import {clean} from './detail-check.js'

export function checkPhysics(){
  for(const shape of ['panel','ashlar']){
    const g=relief(shape,false),pos=g.attributes.position
    const z=Array.from({length:12*6*6},(_,i)=>pos.getZ(i))
    assert(Math.max(...z)-Math.min(...z)>(shape==='panel'?.01:.1))
    assert(g.attributes.normal.array.every(Number.isFinite))
  }
  let swing
  pendant({solid(){},pivot(point,axis,fn){swing=fn}},1,3,-4,1.4)
  swing.hit()
  const angles=Array.from({length:480},(_,i)=>swing(i/60))
  assert(Math.min(...angles)<-.35&&Math.max(...angles)>.1&&angles.every(v=>Math.abs(v)<=.44))
}
export async function settle(page,i){
  await page.waitForSelector(`html.world-ready[data-stage="${i}"]:not(.travelling,.survey) #main[data-flight="0.000"][data-zoom="1.00"]`,{state:'attached'})
}
export async function pixels(page){
  return sharp(await page.screenshot({scale:'css',style:clean})).greyscale().raw().toBuffer()
}
export function changed(a,b,min,label){
  let n=0
  for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>8)n++
  assert(n>=min,`${label}: ${n} changed pixels`)
}
// Local targets in metres, each pair records a landmark and a raking detail.
const shots=[
  [[4.72,4.72,8.95],[-5.12,3.25,8.29]],
  [[-2.91,6.13,10.13],[-6.45,3.02,9.89]],
  [[7.44,3.55,10.23],[-7.65,1.93,10.68]],
  [[-7.82,7.26,9.78],[-7.67,4.43,10.39]],
  [[-5.95,4.97,9.78],[-5.16,1.78,10.21]],
  [[5.63,9.12,13.1],[-7.75,2.61,10.43]],
]
const angles=async page=>(await page.getAttribute('main','data-angle')).split(',').map(Number)
export async function closeup(page,i,capture,mobile){
  const id=Object.keys(site.nav)[i],{width,height}=page.viewportSize()
  const distance=[.82,1.95,3.94,4.06,1.92,3.18][i],elevation=[mobile?.177:.134,.048,.017,.074,.044,.194][i]
  const y0=i===0||i===5?mobile?1.95:2.48:mobile?4.08:3.4
  for(const [j,[x,y,z]] of shots[i].entries()){
    if(j){await page.click('#reset');await settle(page,i)}
    const dx=x*(mobile?.34:.998),dz=z+distance
    const yaw=-Math.atan2(dx,dz),pitch=Math.atan2(y-y0,Math.hypot(dx,dz))-elevation
    const startX=Math.round(width*.5),startY=Math.round(height*.32)
    await page.mouse.move(startX,startY);await page.mouse.down()
    await page.mouse.move(startX+Math.round(width*yaw/1.75),startY+Math.round(height*pitch/1.2));await page.mouse.up()
    await page.waitForFunction(([a,b])=>{
      const [u,v]=document.querySelector('main').dataset.angle.split(',').map(Number)
      return Math.abs(a-u)<.006&&Math.abs(b-v)<.006
    },[yaw,pitch])
    await page.mouse.move(startX,startY);await page.mouse.wheel(0,j?-1440:mobile?-545:-830)
    await page.waitForFunction(min=>Number(document.querySelector('main').dataset.zoom)>min,j?5:1.8)
    await capture((j?'raking-':'near-')+id,{clean:true})
  }
}
export async function explore(page,mobile,capture,jump){
  const a=await pixels(page)
  assert(a.equals(await pixels(page)),'motion when reduced')
  await page.click('#wave');const b=await pixels(page);changed(a,b,70,'ripples')
  await page.click('#lamp');changed(b,await pixels(page),900,'lamps')
  await page.click('#theme-toggle');changed(a,await pixels(page),a.length*.25,'night')
  await capture('night');await page.click('#theme-toggle')
  if(mobile){
    const client=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',{x:204,y:300})
    await touch('touchMove',{x:150,y:382});await touch('touchEnd')
    await page.waitForSelector('html.inspecting')
    assert((await angles(page))[0]<-.1)
    await touch('touchStart',{x:151,y:300},{x:240,y:300})
    await touch('touchMove',{x:121,y:300},{x:270,y:300});await touch('touchEnd')
    await client.detach()
    await page.waitForFunction(()=>Number(document.querySelector('main').dataset.zoom)>1.3)
    await page.click('#reset');await settle(page,0)
  }
  assert.equal(await page.locator('#scene-grab').count(),0)
  await page.keyboard.press('w');assert.deepEqual(await angles(page),[0,0])
  await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>Number(document.querySelector('main').dataset.angle.split(',')[0])<-.04)
  assert.equal(await page.evaluate(()=>scrollY),0)
  await page.click('#reset');await settle(page,0)
  for(let i=1;i<6;i++){
    await jump(i);await page.click('#lamp')
    assert.equal(await page.getAttribute('#lamp','aria-pressed'),'true')
  }
  assert.equal(await page.textContent('#lamp span'),site.play.complete)
  await capture('all-lit')
}
