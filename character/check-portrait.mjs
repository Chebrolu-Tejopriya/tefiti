import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/main.ts*',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('renderer.setAnimationLoop(render)',`
    window.loaded=()=>sailor.ready()&&!sailor.head.userData.loadFailed
    window.faceWeights=()=>{
      const values={}
      sailor.head.traverse(mesh=>{
        for(const [key,index] of Object.entries(mesh.morphTargetDictionary??{})){
          values[key]=Math.max(values[key]??0,mesh.morphTargetInfluences[index])
        }
      })
      return values
    }
    window.seekTo=at=>{
      if(at<reel||at>=15)throw Error('Invalid showcase time')
      window.busy=true
      for(let i=0;reel<at-.051&&i<300;i++)render(last+50)
      window.busy=false
      render(last+1000*(at-reel))
    }
    window.steer=key=>{
      for(const code of ['KeyA','KeyD'])window.dispatchEvent(new KeyboardEvent('keyup',{code}))
      if(key)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+key.toUpperCase()}))
      window.busy=true
      for(let i=0;i<23;i++)render(last+50)
      window.busy=false
      render(last+50)
    }
  `).replace('reflect(renderer, camera);','if(window.busy)return; reflect(renderer,camera);')

  await route.fulfill({response,body})
 })
 await p.goto('http://localhost:5173/?showcase=1',{timeout:90000})
 await p.waitForFunction(()=>window.loaded?.(),null,{timeout:90000})
 for(const at of [5,8.15,8.6,9.6,10.23,11.7,11.8,14]){
  if(at===11.8)await p.setViewportSize({width:390,height:844})
  if(at===14)await p.setViewportSize({width:960,height:540})
  // The test pauses the normal draw loop. Let the resize handler clear
  // and resize the canvas before making the one captured draw.
  if(at===11.8||at===14)await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await p.evaluate(at=>window.seekTo(at),at)
  const weights=await p.evaluate(()=>window.faceWeights())
  const expected={8.15:'Question',8.6:'Grin',9.6:'Blink',10.23:'Resolve',11.7:'SoftSmile'}[at]
  if(expected)assert(weights[expected]>.45,expected+' inactive at '+at)
  await p.waitForTimeout(350)
  await p.screenshot({path:'portrait5-'+at+'.jpg',quality:97})
  console.log('Rendered',at)
 }
 await p.evaluate(()=>{
  for(const id of ['leave','play','advance','camera'])document.getElementById(id).click()
 })
 for(const key of ['a','d','']){
  await p.evaluate(key=>window.steer(key),key)
  await p.waitForTimeout(350)
  await p.screenshot({path:'portrait5-'+(key||'steady')+'.jpg',quality:97})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
