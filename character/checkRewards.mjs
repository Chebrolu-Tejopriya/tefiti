import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.route('**/main.ts*',r=>r.fulfill({contentType:'application/javascript',body:`
  import {Adventure} from '/adventure.ts'
  import {Helm} from '/helm.ts'
  import {sites,shells} from '/story.ts'
  window.models={Adventure,Helm,sites,shells}
 `}))
 await page.goto('http://localhost:5173')
 await page.waitForFunction(()=>!!window.models)
 const result=await page.evaluate(()=>{
  const {Adventure,Helm,sites,shells}=window.models
  function strokes(){
   const game=new Adventure(),boat=new Helm()
   boat.wind=0
   const beat=(cycle,offset=0)=>game.paddleWindow((cycle+offset)*Math.PI*2,true)
   const tap=()=>game.paddle(boat)
   beat(0,-.25)
   const early=tap()
   beat(0)
   const repeated=tap()
   beat(1);tap();beat(2,.24)
   const dropped=game.strokes.hits
   beat(3);tap();game.paddleWindow(0,false)
   const interrupted=game.strokes.hits
   beat(4);tap();beat(5);tap();beat(6)
   const win=tap(),saved=game.snapshot(boat)
   beat(7)
   const blocked=!game.strokes.active
   game.done.push(0);beat(8)
   return [early,repeated===undefined,dropped,interrupted,win,saved.runs,saved.wind,blocked,game.strokes.active,game.score]
  }
  function rescue(miss){
   const g=new Adventure(),h=new Helm()
   g.done=[0]
   Object.assign(h,sites[1])
   g.engage(h)
   while(g.phase==='talk')g.act(h)
   if(miss)g.strike(0)
   for(const i of [2,0,1])g.strike(i)
   while(g.phase==='after')g.act(h)
   return [g.phase,g.score,g.snapshot(h).medals]
  }
  const g=new Adventure(),h=new Helm()
  h.z=64
  h.catchWind()
  for(let i=0;i<18;i++)h.step(.05,0,0,false)
  const fast=h.speed>17
  h.step(.05,0,-1,false)
  const stopped=h.burst===0
  Object.assign(h,shells[0])
  g.tick(.05,h,false)
  g.tick(.05,h,false)
  const shell=[g.score,g.snapshot(h).wind,h.rechargeDistance]
  h.x=125;h.z=-309;h.wind=0
  const raid=h.raid,events=[]
  for(let i=0;i<500&&!raid.respite;i++){
   const event=raid.update(.05,h,true,false)
   if(event)events.push(event)
   if(raid.airborne&&!raid.impact)h.x=raid.target.x>125?125:130
  }
  const escape=[raid.respite,h.wind]
  for(let i=0;i<580;i++)raid.update(.05,h,true,false)
  return {paddle:strokes(),fast,stopped,shell,clean:rescue(false),retry:rescue(true),events,escape,safe:!raid.target}
 })
 assert.deepEqual(result,{paddle:['miss',true,0,0,'win',[0],1,true,true,130],fast:true,stopped:true,shell:[50,1,152],clean:['roam',275,[1]],retry:['roam',200,[]],events:['warn','miss','warn','miss','warn','escape'],escape:[30,1],safe:true})
 console.log('Voyage rewards passed')
}finally{await browser.close()}
