import * as icons from 'lucide'
import {site} from '../src/config/site.js'

const escapeMap = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }
export const escape = text => String(text).replace(/[&<>"']/g, char=>escapeMap[char])
const list=(items,view)=>items.map(view).join('')

function icon(name) {
  const attrs=props=>Object.entries(props).map(([key,value])=>`${key}="${escape(value)}"`).join(' ')
  const [tag,props,children] = icons[name]
  const inner=list(children,([type,attr])=>`<${type} ${attrs(attr)}/>`)
  return `<${tag} ${attrs(props)} class="icon-${name}" aria-hidden="true">${inner}</${tag}>`
}

function project(p) {
  const img=`<img src="./${escape(p.cover)}.webp" width="1000" height="750" alt="${escape(p.alt)}" loading="lazy">`
  return `<article class="project-card" data-category="${escape(p.category)}">
    <div class="project-visual">${img}</div>
    <div class="project-meta">
      <p class="project-type">${escape(p.type)} <span>/</span> ${escape(p.year)}</p>
      <h3><button type="button" aria-haspopup="dialog" class="project-open">${escape(p.title)} ${icon('ArrowUpRight')}</button></h3>
      <p class="project-desc">${escape(p.desc)}</p>
    </div>
    <details class="plain-detail"><summary>${escape(p.title)}</summary><p>${escape(p.detail)}</p><p>${p.tags.map(escape).join(' · ')}</p></details>
    <template>${img}
      <div class="dialog-copy">
        <p class="eyebrow">${escape(p.n)} / ${escape(p.category)} · ${escape(p.year)}</p>
        <h2 id="dialog-title">${escape(p.title)}</h2>
        <p>${escape(p.desc)}${escape(p.detail)}</p>
        <ul>${list(p.tags,tag=>`<li>${escape(tag)}</li>`)}</ul>
      </div>
    </template>
  </article>`
}

export function renderPage(html,id) {
  const {nav,headings,form,projects,actions}=site
  const strings = Object.entries(site).filter(([,v])=>typeof v==='string')
  const slots = Object.fromEntries(strings.map(([k,v])=>[k,escape(v)]))
  for(const [key,[label,title]] of Object.entries(headings)) {
    const number=escape(site.numbers[Object.keys(nav).indexOf(key)])
    slots[`${key}Heading`]=`<div class="heading" data-number="${number}">
      <p class="eyebrow" lang="en">${number} &nbsp; / &nbsp; ${escape(label)}</p>
      <h2 id="${key}-title">${escape(title)}</h2></div>`
  }
  for (const [key,value] of Object.entries(actions)) slots[`${key}Action`]=escape(value)
  for (const [key,value] of Object.entries(site.labels)) slots[key]=escape(value)
  for (const [i,name] of ['name','email','message'].entries()) {
    slots[`${name}Label`]=escape(form[name])
    slots[`${name}Placeholder`]=escape(form.placeholders[i])
  }
  const categories=['', ...new Set(projects.map(p=>p.category))]
  Object.assign(slots, {
    formNote:escape(form.note), formSend:escape(form.send),
    canonical:escape(site.url+(id==='home'?'':id+'.html')),
    pageTitle:escape(id==='home'?site.name+' | '+site.wordmark:nav[id]+' | '+site.name),
    kind:id==='home'?'atlas':'record',
    returnLink:'./#'+id,
    navigation:list(Object.entries(nav),([key,label])=>`<a href="${key==='home'?'./#'+id:'./'+key+'.html'}" ${key===id?'aria-current="page"':''}>${escape(label)}</a>`),
    portals:list(Object.keys(nav).slice(1),(key,i)=>`<a class="portal" href="./${key}.html" hidden><span>${escape(site.numbers[i+1])}</span>${escape(site.doors[key])} ${icon('ArrowUpRight')}</a>`),
    stationsNav:list(Object.entries(nav),([key,label],i)=>`<a href="${i?'./'+key+'.html':'./'}" title="${escape(label)}" aria-label="${escape(label)}"><span>${escape(site.numbers[i])}</span><b>${escape(label)}</b></a>`),
    firstStation:escape(site.stations[0]), firstNumber:escape(site.numbers[0]),stationCount:escape(site.labels.total),
    roomName:escape(site.interiors[id]||''),waveLabel:escape(site.play.wave),resetLabel:escape(site.play.reset),
    filters:list(categories,c=>`<button type="button" class="filter" aria-pressed="${!c}" data-category="${escape(c)}">${escape(c||actions.all)}</button>`),
    projects:list(projects,project),
    skills:list(site.skills,(s,i)=>`<section>
      <h3>${icon(['PanelsTopLeft','PenTool','CodeXml'][i]??'Layers')} ${escape(s.name)}</h3>
      <ul>${list(s.items,item=>`<li>${escape(item)}</li>`)}</ul></section>`),
    experience:list(site.experience,e=>`<li><span>${escape(e.date)}</span><div>
      <h3>${escape(e.title)}</h3>
      <p>${escape(e.text)}</p></div></li>`),
    notes:list(site.notes,n=>`<details><summary><time datetime="${escape(n.date.replace('.','-'))}">${escape(n.date)}</time>
      <strong>${escape(n.title)}</strong><span>${escape(n.tag)}</span>${icon('Plus')}</summary>
      <div>${list(n.body,p=>`<p>${escape(p)}</p>`)}</div></details>`),
    social:list(site.social,s=>`<a href="${escape(s.url)}" rel="noreferrer" target="_blank">${escape(s.name)} ${icon('ArrowUpRight')}</a>`),
  })
  return html.replace(/{{(\w+)}}/g,(_,key)=>slots[key]??icon(key))
}
