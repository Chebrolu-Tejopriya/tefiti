import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--force-high-performance-gpu']})
try{
 const p=await browser.newPage({viewport:{width:580,height:390},hasTouch:true})
 p.setDefaultTimeout(90000)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,200));errors.push(m.text().slice(0,200))}})
 await p.addInitScript(()=>{
  const pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  window.pad=pad
 })
 await p.route(/^https?:/,r=>r.abort())
 await p.goto(pathToFileURL(resolve('dist/Motunui.html')).href,{timeout:210000})
 assert.equal(await p.title(),'Motunui · A Pacific Voyage')
 assert.equal(await p.textContent('h1'),'Motunui')
 await p.waitForSelector('body > canvas',{timeout:90000})
 const press=async id=>p.evaluate(async id=>{
  window.pad.buttons[id].pressed=true
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  window.pad.buttons[id].pressed=false
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 },id)
 if(process.env.CHECK_RTX){
  const gpu=await p.locator('body > canvas').evaluate(c=>{
   const gl=c.getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info')
   return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):''
  })
  assert.match(gpu,/RTX 4050/)
 }
 assert.equal(await p.locator('main button:visible').count(),1)
 assert.equal(await p.locator('main p:visible').count(),0)
 await p.tap('#play');await p.waitForSelector('#frame canvas:visible',{timeout:90000})
 await p.tap('#advance');await p.waitForSelector('#voyage:visible')
 await press(3);await p.waitForSelector('#chart:visible')
 // The chart center can land on a locked chapter. Select the available route explicitly.
 await p.tap('#places button:first-child')
 assert(await p.isEnabled('#plot'))
 await press(0);await p.waitForSelector('#chart',{state:'hidden'})
 await p.waitForFunction(()=>document.querySelector('#sailTo').textContent==='Take helm')
 await p.evaluate(()=>window.pad.axes[0]=1)
 await p.waitForSelector('#sailTo',{state:'hidden'})
 assert.equal(await p.locator('#boost').count(),0)
 await p.evaluate(()=>window.pad.axes[0]=0)
 console.log('Chart passed');await press(9)
 await p.waitForFunction(()=>document.querySelector('h1').textContent==='Paused')
 assert.equal(await p.locator('#newVoyage,#restart,#quality,#device').count(),0)
 assert.equal(await p.locator('main button:visible').count(),1)
 assert.equal(await p.textContent('#play span'),'Resume')
 await p.tap('#play')
 await p.waitForSelector('#voyage:visible')
 await p.reload({timeout:210000})
 await p.waitForFunction(()=>document.querySelector('#play span').textContent==='Continue voyage')
 assert.equal(await p.locator('main button:visible').count(),1)
 assert.equal(await p.locator('main p:visible').count(),0)
 await p.tap('#play')
 await p.waitForSelector('#voyage:visible')
 assert.equal(await p.textContent('#log strong'),'Meet Tala')
 const initial=await p.textContent('#log output')
 const b=await p.locator('#stick').boundingBox()
 await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down()
 await p.mouse.move(b.x+b.width/2,b.y)
 await p.waitForFunction(before=>document.querySelector('#log output').textContent!==before,initial)
 await p.mouse.up()
 await p.tap('#camera')
 assert.equal(await p.getAttribute('#camera','aria-pressed'),'true')
 assert.deepEqual(errors,[])
 console.log('Offline build, chart touch, simulated gamepad, pause, save, resume, pointer stick and camera passed')
}finally{await browser.close()}


