import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--force-high-performance-gpu']})
try{
 const page=await browser.newPage({viewport:{width:960,height:576}})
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
   window.setSwim=(storm,side)=>{
    const z=storm?-128:-26
    Object.assign(helm,{x:2,z,heading:side?0:Math.PI/2,swimmer:{x:-4.4,z},fall:3,impactHeading:side?0:Math.PI/2,rebound:side?0:Math.PI/2,climb:0,speed:0,path:[]})
   }
   window.swim=()=>helm.swimmer?helm.swimGap():-1
   window.crash=()=>{follow=-Math.PI/2;Object.assign(helm,{x:0,z:-26,heading:follow,speed:12,rudder:0,path:[]})}
   window.ready=()=>sailor.ready()
  `).replace('hud(controls.pad);','if(window.fast){if(game.scene){previousScene=game.task;sceneTime+=dt}else sceneTime=0;moon=game.phase==="escort"?1:0;return;}hud(controls.pad);')
  await route.fulfill({response,body})
 })
 await page.goto('http://localhost:5173',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>window.ready?.(),null,{timeout:120000})
 const advance=(n=1,draw=false)=>page.evaluate(([n,d])=>window.advance(n,d),[n,draw])
 const key=async k=>{await page.keyboard.press(k);return advance()}
 const capture=async name=>{await advance(1,true);await page.waitForTimeout(240);await page.screenshot({path:'play-'+name+'.jpg'})}
 await page.click('#play');await page.waitForSelector('#voyage:visible')
 await advance(2,true)
 await page.evaluate(()=>window.crash());await advance(1,true)
 await page.keyboard.down('w');await advance(6);await page.keyboard.up('w');await capture('entry');await advance(8);await capture('splash');await advance(12)
 assert(await page.evaluate(()=>window.swim()>1.6))
 await capture('swim')
 await page.keyboard.down('w');await advance(7);await capture('stroke');await advance(15);await page.keyboard.up('w')
 assert(await page.evaluate(()=>window.swim()>=1&&window.swim()<1.57))
 await key('e');await advance(14);await capture('climb');await advance(20,true)
 assert.equal(await page.evaluate(()=>window.swim()),-1)
 for(const [name,storm,side] of [['sea',true,false],['beam',false,true],['calm',false,false]]){
  await page.evaluate(([storm,side])=>window.setSwim(storm,side),[storm,side])
  await capture(name+'-float')
  await page.keyboard.down('w')
  for(let i=0;i<3;i++){
   await advance(2)
   await capture(name+'-stroke'+i)
  }
  await advance(18)
  await page.keyboard.up('w')
  await capture(name+'-board')
  assert(await page.evaluate(()=>window.swim()>=1&&window.swim()<1.57))
  await key('e');await advance(36,true)
  assert.equal(await page.evaluate(()=>window.swim()),-1)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

