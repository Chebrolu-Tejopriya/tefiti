import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:960,height:540},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/main.ts*',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('renderer.setAnimationLoop(render)',`
    window.loaded=()=>sailor.ready()
    window.toBeat=()=>{
     window.fast=true
     for(let n=0;n<65;n++){
      render(last+50)
      if(game.strokes.active&&!game.strokes.used&&game.inTime)break
     }
     window.fast=false
     render(last+30)
     return [game.score,game.strokes.hits,game.strokes.active,game.inTime]
    }
    window.resumeCheck=()=>[game.score,game.runs,helm.wind]
  `).replace('grove.update(eye, fast, camera);','if(window.fast)return; grove.update(eye, fast, camera);')
  await route.fulfill({response,body})
 })
 const open=async()=>{
  await p.goto('http://localhost:5173',{timeout:90000})
  await p.waitForFunction(()=>window.loaded?.(),null,{timeout:90000})
  await p.locator('#play').evaluate(b=>b.click())
 }
 await open()
 await p.locator('#advance').evaluate(b=>b.click())
 await p.keyboard.down('w')
 for(let i=0;i<3;i++){
  if(i===1)await p.setViewportSize({width:390,height:844})
  const state=await p.evaluate(()=>window.toBeat())
  console.log(state)
  assert.deepEqual(state,[0,i,true,true])
  await p.waitForTimeout(300)
  assert.ok(await p.locator('#beatPaddle i').evaluate(bar=>bar.offsetWidth>120))
  if(i<2)await p.screenshot({path:'play-paddle'+i+'.jpg'})
  if(i===1)await p.tap('#beatPaddle')
  else await p.keyboard.press('e')
 }
 await p.keyboard.up('w')
 assert.deepEqual(await p.evaluate(()=>window.resumeCheck()),[30,[0],1])
 await open()
 assert.deepEqual(await p.evaluate(()=>window.resumeCheck()),[30,[0],1])
 assert.deepEqual(errors,[])
 console.log('Paddle timing, tap, keyboard and save restoration passed')
}finally{await browser.close()}
