import {site} from './config/site.js'

const $=selector=>document.querySelector(selector)

function setupNavigation(){
  const theme=$('#theme-toggle')
  const root=document.documentElement
  function reflectTheme(){
    const dark=root.dataset.theme==='dark'
    theme.title=dark?site.labels.lightTheme:site.labels.darkTheme
    theme.setAttribute('aria-label',theme.title)
    $('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue('--paper').trim()
  }
  theme.addEventListener('click',()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
    try {localStorage.theme=root.dataset.theme} catch {}
    reflectTheme()
    window.dispatchEvent(new CustomEvent('portfolio-theme-change'))
  })
  reflectTheme()

  const menu=$('#mobile-menu'), toggle=$('#menu-toggle')
  function setMenu(open){
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label',open?site.labels.closeMenu:site.labels.openMenu)
    menu.hidden=!open
  }
  toggle.addEventListener('click',()=>setMenu(menu.hidden))
  document.addEventListener('click',event=>{
    if (!menu.hidden&&!toggle.contains(event.target))setMenu(false)
  })
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!menu.hidden){event.preventDefault();setMenu(false);toggle.focus()}
  })
  document.addEventListener('focusin',event=>{
    if (!menu.hidden&&!event.target.closest('.topbar'))setMenu(false)
  })
  matchMedia('(min-width: 801px)').addEventListener('change',()=>setMenu(false))
  if($('#world-canvas')){
    for(const [i,link] of [...document.querySelectorAll('#island-map a')].entries()){
      link.href=i?'./'+Object.keys(site.nav)[i]+'.html':'./'
    }
  }
}

function setupProjects(){
  const cards=document.querySelectorAll('.project-card')
  const filters=document.querySelectorAll('.filter')
  for(const button of filters){
    button.addEventListener('click',()=>{
      const {category}=button.dataset
      for(const b of filters) b.setAttribute('aria-pressed',String(button===b))
      for(const card of cards)card.hidden=!!category&&category!==card.dataset.category
    })
  }
  $('.filter-row').hidden=false
  document.querySelectorAll('.plain-detail').forEach(el=>el.remove())
  const dialog=$('#project-dialog')
  for(const card of cards){
    card.querySelector('button').addEventListener('click',()=>{
      $('.dialog-body').replaceChildren(card.querySelector('template').content.cloneNode(true))
      dialog.showModal()
      dialog.scrollTop=0
    })
  }
  $('.dialog-close').addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()})
}

function setupForm(){
  const form=$('#contact-form'), status=$('#form-status')
  const fields=Array.from(form.querySelectorAll('input, textarea'))
  function validate(field){
    const value=field.value.trim()
    const valid=field.validity.valid && (field.type==='email'? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value):[...value].length>=field.minLength)
    field.setAttribute('aria-invalid',String(!valid))
    $(`#${field.name}-error`).textContent=valid?'':site.form.errors[field.name]
    return valid
  }
  form.addEventListener('input',e=>{
    status.textContent=site.form.note
    if(e.target.hasAttribute('aria-invalid'))validate(e.target)
  })
  form.addEventListener('submit',e=>{
    e.preventDefault()
    const invalid=fields.filter(field=>!validate(field))
    status.textContent=invalid.length?site.form.note:site.form.success
    invalid[0]?.focus()
  })
  form.querySelector('button').disabled=false
}

setupNavigation()
if($("#project-grid"))setupProjects()
if($("#contact-form"))setupForm()
const canvas=$('canvas')
if(canvas){
  const root=document.documentElement
  root.dataset.renderer='html'
  if(canvas.getContext('webgl2',{antialias:true,alpha:true})){
    const load=canvas.id==='world-canvas'?import('./scene.js'):import('./interior.js')
    load.then(({start})=>start()).catch(e=>console.warn('3D unavailable',e))
  }
}
