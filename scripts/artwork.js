import sharp from 'sharp'
import {readdir} from 'node:fs/promises'
import {site} from '../src/config/site.js'
import {escape} from './template.js'
import {withBrowser} from './browser.js'
import {printCover} from './prints.js'

async function poster(){
  const module=(await readdir('dist')).find(name=>name.startsWith('scene-'))
  await withBrowser(async(browser,url)=>{
    const page=await browser.newPage({viewport:{width:1200,height:1200}})
    const errors=[]
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(url+'robots.txt')
    await page.setContent('<link rel="stylesheet" href="./styles.css"><canvas id="world-canvas"></canvas>')
    const areas=Object.keys(site.nav).slice(1).map((id,i)=>['area-'+id,1440,820,i+1])
    for(const [name,width,height,initial=0] of [['entrance',1440,900],['entrance-narrow',660,1360],...areas]){
    await page.setViewportSize({width,height})
    const image=await page.evaluate(async ([module,initial])=>{
      const {createWorld,renderInterior}=await import('./'+module)
      await document.fonts.load('800 42px Portfolio')
      const canvas=document.querySelector('canvas')
      if(initial){window.poster?.dispose();window.poster=null;renderInterior(canvas,initial)}
      else{
        window.poster?.dispose()
        window.poster=createWorld(canvas,{poster:true,initial})
      }
      return canvas.toDataURL().split(',')[1]
    },[module,initial])
    if(errors.length)throw new Error(errors.join('\n'))
    // Preserve subtle material tones through the subsequent OG resize.
    await sharp(Buffer.from(image,'base64')).webp({lossless:true}).toFile(`dist/${name}.webp`)
    }
  })
}

export async function generateImages(theme){
  const accent=theme['--accent']
  await poster()
  const share=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" fill="${accent}" text-anchor="middle" font-family="Noto Sans SC">
    <text x="600" y="72" font-size="18" font-weight="600">${escape(site.wordmark)} / ${site.year}</text>
    <text x="600" y="191" font-size="108" font-weight="800">${escape(site.name)}</text>
    <text x="600" y="248" font-size="24" font-weight="600">${escape(site.thought)}</text></svg>`)
  await sharp('dist/entrance.webp').resize(1200,630).composite([{input:share}]).png().toFile('dist/og-cover.png')
  for(const {cover} of site.projects)await printCover(cover,theme)
}
