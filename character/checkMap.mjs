import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try {
 const p=await b.newPage()
 p.on('pageerror',e=>console.error(e))
 await p.route('**/main.ts*',r=>r.fulfill({contentType:'application/javascript',body:`
 import {chart} from '/chart.ts'
 import {Helm,dist} from '/helm.ts'
 import {sites,available,shells} from '/story.ts'
 const h=new Helm(),c=chart(h)
 window.show=(done=[0])=>{
  Object.assign(h,sites[0]);h.path=[]
  const active=available(done)
  c.update(sites[active[0]],active,done,[]);c.open()
 }
 window.check=(id)=>{
  const shell=Number(document.querySelector('#detailRoute').textContent.match(/shell (\\d+)/)[1])-1
  c.commit()
  let picked=false
  for(let i=0;i<4000&&h.path.length;i++){
   h.step(.05,0,0,false)
   if(dist(h,shells[shell])<3.6)picked=true
  }
  return picked&&dist(h,sites[id])<2
 }
 window.show()
 `}))
 await p.goto('http://localhost:5173/',{waitUntil:'networkidle'})
 for(const [width,height] of [[1150,700],[390,844],[760,380]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>window.show())
  await p.screenshot({path:'chart-'+width+'.jpg',quality:94})
  for(let i=0;i<3;i++){
   await p.evaluate(()=>window.show())
   await p.locator('#places button').nth(i).click()
   await p.click('#detour')
   assert(await p.evaluate(i=>window.check(i),i+1))
  }
  const box=await p.locator('#atlas').boundingBox()
  const a=829/990
  await p.mouse.click(box.x+box.width*(width>height?a:.5),box.y+box.height*(width>height?.5:1-a))
  assert(await p.isEnabled('#plot'))
  assert.match(await p.textContent('#detailRoute'),/Visit now/)
  for(const [x,z] of [[125,-309],[-5,-603]]){
   const u=(102-z)/990,v=(234+x)/468
   await p.mouse.click(box.x+box.width*(width>height?u:v),box.y+box.height*(width>height?v:1-u))
   assert(await p.isEnabled('#plot'))
   assert.match(await p.textContent('#detailRoute'),/Visit now/)
  }
  console.log(width,'passed')
 }
}finally{await b.close()}
