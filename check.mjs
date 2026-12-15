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
   window.atStorm=()=>Object.assign(helm,{x:0,z:-117,heading:0,speed:0,rudder:0,path:[]})
   window.crash=()=>Object.assign(helm,{x:0,z:-26,heading:-Math.PI/2,speed:12,rudder:0,path:[]})
   window.swim=()=>helm.swimmer?helm.swimGap():-1
   window.helped=()=>!game.guard&&game.progress===1&&game.strain===0
   window.solveTrial=()=>{
    for(let n=0;n<300&&game.trial;n++){
     if(game.task===10){if(Math.abs(game.lane)>.24)game.strike(game.cue)}
     else if(game.cue!==1||game.timer>1.45)game.strike(game.cue)
     window.advance(2)
    }
    return window.advance()
   }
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
 const start=(await advance()).z
 await key('h');assert(await page.locator('body.clean').count())
 await key('h');assert.equal(await page.locator('body.clean').count(),0)
 for(const expected of ['true','false']){
  await key('v');await advance(1,true)
  assert.equal(await page.getAttribute('#deck','aria-pressed'),expected)
 }
 await page.keyboard.down('s');assert((await advance(30)).z>start+3);await page.keyboard.up('s')
 await page.keyboard.down('d');assert((await advance(100)).heading>6.28);await page.keyboard.up('d')
 await key('Escape');assert.equal((await advance()).state,'pause');await key('Escape')
 await page.evaluate(()=>window.atStorm())
 await advance(24);await capture('coast')
 await page.evaluate(()=>window.crash())
 await page.keyboard.down('w');await advance(12);await page.keyboard.up('w');await advance(20)
 assert(await page.evaluate(()=>window.swim()>1.6))
 await capture('swim')
 await page.keyboard.down('w');await advance(7);await capture('stroke');await advance(15);await page.keyboard.up('w');await capture('board')
 assert(await page.evaluate(()=>window.swim()>=1&&window.swim()<1.57))
 await key('e');await advance(36)
 assert.equal(await page.evaluate(()=>window.swim()),-1)
 for(const id of [0,1,2,3,4,8,9,5,10,6,7]){
  await key(id===1?'f':'m')
  await page.locator('#places button').first().click()
  if(id===1)await page.click('#detour')
  await page.click('#plot')
  if(id===1){await advance(1,true);assert.equal(await page.textContent('#log strong'),'Free the turtle')}
  let status=await advance(12)
  for(let i=0;i<120&&status.path;i++)status=await advance(20)
  assert(!status.path,JSON.stringify(status))
  status=await key('e')
  assert.equal(status.task,id,JSON.stringify(status))
  await advance(25)
  if(id===1)await capture('rescue')
  if(id===8||id===9)await capture('intro-'+id)
  if(id===8){status=await key('e');await capture('fleet-deck')}
  while(status.phase==='talk')status=await key('e')
  if(id===1){
   await capture('net')
   await key('ArrowLeft');await key('ArrowRight');await key('ArrowLeft');status=await key('ArrowUp')
  }
  if(id===2){
   await page.keyboard.down('e');status=await advance(61);await page.keyboard.up('e')
  }
  if(id===3){
   await advance(22);await capture('drum')
   await advance(75)
   for(const k of '13213')status=await key(k)
  }
  if(id===4)status=await key('e')
  if(id>=8){
   if(id===8){await advance(10);await capture('signal');await advance(11)}else await advance(23)
   await capture('trial-'+id)
   if(id===8){
    await advance(15);await capture('leap');await advance(29)
    assert(await page.evaluate(()=>window.helped()))
    await advance(21);await capture('fleet-port')
   }
   status=await page.evaluate(()=>window.solveTrial())
  }
  if(id===5){
   await key('f');await advance(120);await capture('moon')
   for(let j=0;j<90&&status.phase==='escort';j++)status=await advance(20)
  }
  if(id===6){
   await advance(8);await capture('fire');await advance(30)
   for(let j=0;j<3;j++){await advance(20);status=await key('e')}
  }
  assert.equal(status.phase,'after',JSON.stringify(status))
  while(status.phase==='after')status=await key('e')
  console.log(id,status.phase,status.done)
 }
 await advance(285)
 assert.equal((await advance()).state,'story')
 assert.match(await page.textContent('#task'),/Maui came home/)
 await page.click('#advance')
 await capture('free')
 assert.equal((await advance()).done.length,11)
 assert.deepEqual(errors,[])
}finally{await browser.close()}

