import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1000,height:610}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,650));errors.push(m.text())}})
 await page.route('**/main.ts*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+`
window.testGame={get game(){return game},helm,handle,begin,render,ready:()=>sailor.ready(),get state(){return state},
 solve(id,finish=false){
  const p=sites[id]
  Object.assign(helm,{x:p.x,z:p.z,heading:0,speed:0,path:[]})
  if(!game.engage(helm))throw Error('Cannot interact at '+id)
  while(game.phase==='talk')game.act(helm)
  while(game.phase==='play'){
   game.tick(.1,helm,false)
   if(game.trial){
    if(id===10?Math.abs(game.lane)>.24:game.cue!==1||game.timer>1.5)game.strike(game.cue)
   }else if(game.pattern){if(!game.listening)game.strike(game.expected)}
   else if(id===2)for(let j=0;j<38;j++)game.tick(.1,helm,true)
   else if(game.window)game.act(helm)
  }
  if(game.phase==='choice')game.act(helm)
  if(game.phase==='escort'){
   for(let j=0;j<800&&game.phase==='escort';j++){
    Object.assign(helm,game.lead)
    game.tick(.1,helm,false)
   }
  }
  if(game.phase!=='after')throw Error(game.phase)
  while(game.phase==='after')game.act(helm)
  if(finish)game.timer=13.95
 },
 shot(id){
  game=new Adventure();game.done=[0,1,2,3,4,8,9,5,10,6,7].slice(0,[0,1,2,3,4,8,9,5,10,6,7].indexOf(id));game.companion=true
  const p=sites[id]
  Object.assign(helm,{x:p.x,z:p.z,heading:0,speed:0,path:[]})
  change('sail')
  game.engage(helm)
  if(id===5){game.phase='talk';game.line=1}
  if(id===7){game.phase='return';game.timer=3.9}
  previousScene=id;sceneTime=2.2
 }
}
`})
 })
 await page.goto('http://localhost:5173/',{waitUntil:'networkidle',timeout:90000})
 await page.waitForFunction(()=>window.testGame?.ready())
 const shot=async file=>{await page.waitForTimeout(500);await page.screenshot({path:'sea-'+file+'.jpg'});console.log(file)}
 await shot('menu')
 await page.click('#play');await page.click('#advance')
 await shot('sail')
 await page.keyboard.press('m');await shot('map')
 await page.click('#plot')
 await page.waitForFunction(()=>window.testGame.helm.z<63)
 await page.keyboard.down('a')
 await page.waitForFunction(()=>!window.testGame.helm.path.length)
 await page.keyboard.up('a')
 await page.evaluate(()=>{
  const t=window.testGame
  for(const i of [0,3,1,2,4,8,9,5,10,6,7])t.solve(i,i===7)
 })
 await page.waitForSelector('#story:visible')
 assert.match(await page.textContent('#story h2'),/reef sings/)
 console.log('Full story completed')
 await page.click('#advance')
 for(const i of [0,1,2,3,4,8,9,5,10,6,7]){
  await page.evaluate(i=>window.testGame.shot(i),i)
  await shot(i)
 }
 await page.evaluate(()=>window.testGame.game.timer=10.8)
 await shot('home')
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>{const t=window.testGame;t.begin(false);document.querySelector('#advance').click();t.solve(0)})
 await shot('phone')
 await page.click('#radarButton');await shot('phone-map')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
