import assert from 'node:assert/strict'
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
import {site} from '../src/config/site.js'

export const clean='body>:not(.world-stage),.world-fallback,.world-stage:after{visibility:hidden!important}'
export async function geometry(page){
  const rects=await page.evaluate(()=>[...document.querySelectorAll('#island-map a,.scene-tools button,.portal,#lamp,.nav a,.nav-actions button,.wordmark')].filter(e=>e.offsetWidth).map(el=>{
    const {left,right,top,bottom}=el.getBoundingClientRect()
    return {name:el.id||el.textContent.trim(),left,right,top,bottom,hit:el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))}
  }))
  const {width,height}=page.viewportSize()
  for(const [i,a] of rects.entries()){
    assert(a.hit&&a.left>=0&&a.top>=0&&a.right<=width+1&&a.bottom<=height+1,JSON.stringify(a))
    for(const b of rects.slice(i+1))assert(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom,JSON.stringify([a,b]))
  }
}

export async function checkContent(page,id,capture,mobile){
  await page.waitForSelector('#'+id+'-title')
  assert.equal(await page.title(),site.nav[id]+' | '+site.name)
  assert.equal(await page.locator('.strip a').getAttribute('href'),'./#'+id)
  await page.waitForSelector('html[data-renderer=webgl2] #interior')
  await page.click('#expand')
  await page.waitForFunction(()=>document.querySelector('#interior').width>=innerWidth*devicePixelRatio-1)
  await capture('inside-'+id,{content:page,viewport:true})
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>document.querySelector('#interior').height<innerHeight*devicePixelRatio*.8)
  await page.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
  assert(!await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/scene-'))))
  await capture('page-'+id,{content:page})
  if(id==='work'){
    for(const [i,item] of site.projects.entries()){
      await page.locator('.filter').filter({hasText:item.category}).first().click()
      assert.equal(await page.locator('.project-card:visible').count(),site.projects.filter(p=>p.category===item.category).length)
      await page.locator('.project-open').nth(i).click()
      assert.equal(await page.textContent('#dialog-title'),item.title)
      if(!i)await capture('detail-project',{content:page,viewport:true})
      await page.keyboard.press('Escape')
      assert(!await page.isVisible('dialog'))
    }
    await page.locator('.filter').first().click()
    assert.equal(await page.locator('.project-card:visible').count(),site.projects.length)
  }else if(id==='about'){
    assert.equal(await page.locator('.skill-list section').count(),site.skills.length)
  }else if(id==='journey'){
    assert.equal(await page.locator('.timeline li').count(),site.experience.length)
  }else if(id==='notes'){
    for(const summary of await page.locator('summary').all())await summary.click()
    assert.equal(await page.locator('details[open]').count(),site.notes.length)
    await capture('detail-notes',{content:page})
  }else{
    const submit=page.locator('button[type=submit]')
    await submit.click()
    assert.equal(await page.locator('[aria-invalid=true]').count(),3)
    for(const [name,value] of Object.entries({name:'小满',email:'test@example.com',message:'这个周末我打算沿着河岸再散步一次。'}))await page.fill(`[name=${name}]`,value)
    await submit.click()
    assert.equal(await page.textContent('#form-status'),site.form.success)
    assert.equal(await page.locator('[aria-invalid=true]').count(),0)
    assert.equal(await page.locator('#email-link').getAttribute('href'),'mailto:'+site.email)
  }
  if(mobile){
    await page.click('#menu-toggle');assert(await page.isVisible('#mobile-menu'))
    await page.keyboard.press('Escape');assert(!await page.isVisible('#mobile-menu'))
  }
}

export function gallery(page,dir,mobile){
  const groups=new Map(),scenes=[],details={}
  async function capture(name,{content,viewport,clean:only}={}){
    const target=content||page
    assert(await target.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name)
    const path=`${dir}/${name}.png`
    const png=await target.screenshot({path,style:only?clean:undefined,fullPage:!!content&&!viewport,animations:'disabled'})
    const probe=sharp(png).resize(192,128,{fit:'fill'}).removeAlpha()
    const data=await probe.clone().raw().toBuffer(),gray=await probe.greyscale().raw().toBuffer()
    let chroma=0,max=0,min=255,edges=0
    gray.forEach((v,k)=>{
      const i=k*3,r=data[i],g=data[i+1],b=data[i+2]
      chroma+=Math.max(r,g,b)-Math.min(r,g,b)
      min=Math.min(min,v);max=Math.max(max,v)
      if(Math.abs(v-gray[k-1])>10)edges++
    })
    chroma/=gray.length
    console.log(path,`range ${min}-${max}, chroma ${chroma.toFixed(1)}, edges ${edges}`)
    assert(max-min>55&&edges>110,'blank or blurred '+path)
    if(!content)assert(chroma<60,'oversaturated '+path)
    if(name.startsWith('scene-')){
      assert(chroma>3,'missing material tints')
      for(const prev of scenes)assert(gray.reduce((n,v,i)=>n+Number(Math.abs(v-prev[i])>12),0)>gray.length*.22,'duplicate view '+name)
      scenes.push(gray)
    }
    if(/^(inside|raking|near|scene|door|open)-/.test(name)){
      const {data:d,info:{width:w,height:h}}=await sharp(png).greyscale().raw().toBuffer({resolveWithObject:true})
      const cells=Array(9).fill(0)
      let sum=0,clipped=0
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const n=y*w+x,v=d[n],lap=4*v-d[n-1]-d[n+1]-d[n-w]-d[n+w]
        sum+=lap*lap
        if(v>249)clipped++
        if(Math.max(Math.abs(v-d[n-1]),Math.abs(v-d[n-w]))>12)cells[Math.floor(y*3/h)*3+Math.floor(x*3/w)]++
      }
      const rms=Math.sqrt(sum/(w*h))
      details[name]={width:w,height:h,laplacianRms:+rms.toFixed(2),edgePct:cells.map(v=>+(900*v/w/h).toFixed(2)),highlightsPct:+(100*clipped/w/h).toFixed(2)}
      assert(rms>2&&cells.filter(n=>n>w*h*.0002).length>=3,'missing full resolution detail '+path)
    }
    const group=name.startsWith('inside-')?'interiors':/^(door|open)-/.test(name)?'passage':content?'pages':name.startsWith('entry-')?'entries':name.startsWith('near-')?'closeups':name.startsWith('raking-')?'textures':name.startsWith('scene-')?'architecture':'world'
    if(!groups.has(group))groups.set(group,[])
    groups.get(group).push(path)
    return png
  }
  async function finish(){
    assert.equal(scenes.length,6)
    assert.equal(groups.get('textures').length,6)
    await writeFile(`${dir}/metrics.json`,JSON.stringify(details,null,2))
    for(const [group,files] of groups){
      const cols=mobile?3:2,w=mobile?390:800,h=mobile?(group==='pages'?1080:844):(group==='pages'?650:500)
      const gap=10,background='#d8dfda'
      const items=await Promise.all(files.map(async(file,i)=>({input:await sharp(file).resize(w,h,{fit:'contain',background}).png().toBuffer(),left:gap+(i%cols)*(w+gap),top:gap+Math.floor(i/cols)*(h+gap)})))
      await sharp({create:{width:cols*(w+gap)+gap,height:Math.ceil(files.length/cols)*(h+gap)+gap,channels:3,background}}).composite(items).jpeg({quality:92}).toFile(`${dir}/${group}.jpg`)
    }
    console.log(dir,[...groups.values()].flat().length,'captures,',groups.size,'sheets')
  }
  return {capture,finish}
}
