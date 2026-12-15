import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--force-high-performance-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,360));errors.push(m.text())}})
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
   window.ready=()=>sailor.ready()
   window.raid=()=>({hits:helm.raid.hits,air:helm.raid.airborne,swim:!!helm.swimmer,phase:game.phase,done:game.done})
   window.view=(x,z,a)=>{game.done=[];follow=a;Object.assign(helm,{x,z,heading:a,speed:0,rudder:0,path:[]});controls.tilt=-.08;window.advance(2,true)}
  `).replace('hud(controls.pad);','if(window.fast){if(game.scene){previousScene=game.task;sceneTime+=dt}else sceneTime=0;moon=game.phase==="escort"?1:0;return;}hud(controls.pad);')
  await route.fulfill({response,body})
 })
 await page.goto('http://localhost:5173',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>window.ready?.(),null,{timeout:120000})
 const advance=(n=1,draw=false)=>page.evaluate(([n,d])=>window.advance(n,d),[n,draw])
 const capture=async name=>{await advance(1,true);await page.waitForTimeout(240);await page.screenshot({path:'play-'+name+'.jpg'})}
 await page.click('#play');await page.waitForSelector('#voyage:visible')


 await page.evaluate(()=>window.view(125,-309,0))
 const raid=()=>page.evaluate(()=>window.raid())
 await capture('warning')
 await advance(31);await capture('leap')
 assert((await raid()).air)
 await advance(13);await capture('impact')
 assert.equal((await raid()).hits,1)
 await advance(174,true)
 assert.deepEqual(await raid(),{hits:0,air:false,swim:true,phase:'roam',done:[]})
 assert.deepEqual(errors,[])
 console.log('Free sailing raid and overboard recovery state passed')
}finally{await browser.close()}
