import {chromium} from 'playwright-core'
import {access,mkdir,chmod} from 'node:fs/promises'
import {createReadStream,createWriteStream} from 'node:fs'
import {createBrotliDecompress} from 'node:zlib'
import {pipeline} from 'node:stream/promises'
import {resolve} from 'node:path'
import {extract} from 'tar-fs'
import {preview} from './preview.js'

async function binary(){
  const dir=resolve('.local/chrome-manual'),path=dir+'/chromium'
  await mkdir(dir,{recursive:true})
  try{await access(path);await access(dir+'/libvk_swiftshader.so')}
  catch{
    const expand=(file,to)=>pipeline(createReadStream('node_modules/@sparticuz/chromium/bin/'+file+'.br'),createBrotliDecompress(),to)
    await expand('chromium',createWriteStream(path))
    await chmod(path,0o755)
    await expand('swiftshader.tar',extract(dir))
  }
  return path
}

export async function withBrowser(run,webgpu=false){
  const browser=await chromium.launch({executablePath:await binary(),headless:true,
    env:{...process.env,FONTCONFIG_FILE:resolve('.local/fonts.conf')},
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
      ...(webgpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader']:[])]})
  const {server,url}=await preview()
  try{await run(browser,url)}finally{await browser.close();server.close()}
}
