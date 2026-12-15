import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--force-high-performance-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:620}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,600));errors.push(m.text())}})
 await page.route('**/main.ts*',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('renderer.setAnimationLoop(render)',`
    window.measure=()=>{
     const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
     return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'masked',renderer.info.render.triangles,renderer.info.render.calls]
    }
    window.take=(z,angle,view)=>{
     helm.x=z===8?11:z===-167?-5:0
     study=z<0?'storm':'lagoon';helm.z=z;helm.heading=follow=angle
     game.done=z<0&&z!==-167?[0,2]:[]
     onDeck=view
     time.value=7.92
     render(last+40)
    }
    window.groveReady=grove.ready
    window.loaded=()=>sailor.ready() && scene.children.every(o=>{
     const u=o.material?.uniforms
     return (!u?.dayReady||u.dayReady.value&&u.rainReady.value)&&(!u?.rubble||u.rubble.value.image&&u.relief.value.image)
    })
  `)
  await route.fulfill({response,body})
 })
 await page.goto('http://localhost:5173/?view=lagoon&hud=0',{waitUntil:'networkidle',timeout:90000})
 await page.evaluate(()=>window.groveReady)
 await page.waitForFunction(()=>window.loaded?.(),null,{timeout:80000})
 await page.evaluate(()=>window.take(64,0,false))
 await page.waitForTimeout(1000)
 for(const [file,z,angle,view] of [['lagoon',64,0,false],['beach',23,1.07,false],['inlet',-84,3.14,false],['shore',32,-1.18,false],['gardens',8,1.53,false],['storm-passage',-167,0,false],['squall',-214,-.14,false]]){
  await page.evaluate(args=>window.take(...args),[z,angle,view])
  await page.waitForTimeout(500)
  await page.screenshot({path:(process.env.SHOT_PREFIX||'')+file+'.jpg',quality:96})
  const metrics=await page.evaluate(()=>window.measure())
  console.log(file,metrics)
  if(process.env.CHECK_RTX)assert.match(metrics[0],/RTX 4050/)
  if(file==='lagoon'){
   const result=await page.evaluate(async()=>{
    const start=performance.now()
    for(let i=0;i<45;i++){
     await new Promise(r=>requestAnimationFrame(r))
     window.take(64-i*.05,0,false)
    }
    await new Promise(r=>requestAnimationFrame(r))
    return Math.round((performance.now()-start)/45)
   })
   console.log('Lagoon sample ms/frame',result)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
