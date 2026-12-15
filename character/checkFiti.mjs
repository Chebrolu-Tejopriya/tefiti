import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
// Check the exported asset, then capture the live finale at three fixed times.
const data=readFileSync(new URL('./TeFiti.glb',import.meta.url))
const gltf=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
for(const part of ['Crown 205b31','Head 519643','Wrist 519643','Wrist.001 519643','TeFiti 205b31','TeFiti 287239','TeFiti 519643']){
 const meshes=gltf.meshes.filter(m=>m.name===part)
 assert.ok(meshes.length && meshes.every(m=>m.primitives.every(p=>'COLOR_0' in p.attributes)),part+' missing baked shade')
}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--force-high-performance-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:768}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,360));errors.push(m.text().slice(0,400))}})
 await page.route('**/main.ts*',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('renderer.setAnimationLoop(render)',`
   window.advance=(count=1,draw=false)=>{
    window.fast=true
    for(let i=0;i<count;i++)render(last+50)
    window.fast=false
    if(draw)render(last+50)
    return {phase:game.phase,state,task:game.task,x:helm.x,z:helm.z,path:helm.path.length,done:game.done,heading:helm.heading,held:game.progress}
   }
   window.enterFinale=()=>{
    game=new Adventure();game.done=[0,1,2,3,4,8,9,5,10,6]
    Object.assign(helm,{x:0,z:-727,heading:0,speed:0,path:[]})
    follow=0;game.engage(helm)
    }; window.give=()=>{for(let i=0;i<10&&['talk','after'].includes(game.phase);i++)game.act(helm)
   }
   window.ready=()=>sailor.ready()&&!!scene.getObjectByName('TeFiti')?.getObjectByName('Blink')
  `).replace('hud(controls.pad);','if(window.fast){if(game.scene){previousScene=game.task;sceneTime+=dt}else sceneTime=0;moon=game.phase==="escort"?1:0;return;}hud(controls.pad);')
  await route.fulfill({response,body})
 })
 await page.goto('http://localhost:5173',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>window.ready?.(),null,{timeout:120000})
 const advance=(n=1,draw=false)=>page.evaluate(([n,d])=>window.advance(n,d),[n,draw])
 const capture=async name=>{await advance(1,true);await page.waitForTimeout(240);await page.screenshot({path:'play-'+name+'.jpg'})}
 await page.click('#play');await page.waitForSelector('#voyage:visible')

 await page.evaluate(()=>window.enterFinale())
 assert.equal((await advance(44)).phase,'talk');await capture('fiti-talk')
 await page.evaluate(()=>window.give());assert.equal((await advance(70)).phase,'return');await capture('fiti-give')
 assert.equal((await advance(55)).phase,'return');await capture('fiti-return')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
