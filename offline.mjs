import {readFileSync,writeFileSync} from 'node:fs'
const read=path=>readFileSync('dist/'+path,'utf8')
const inlineAssets=js=>js.replace(/\/assets\/[\w-]+\.(glb|jpg)/g,(path,ext)=>{
 const mime=ext==='glb'?'model/gltf-binary':'image/jpeg'
 return 'data:'+mime+';base64,'+readFileSync('dist'+path).toString('base64')
})
const html=inlineAssets(read('index.html')
 .replace(/<script type="module" crossorigin src="\/([^"]+)"><\/script>/,(_,file)=>'<script type="module">'+read(file).replaceAll('</script>', '<\\/script>')+'</script>')
 .replace(/<link rel="stylesheet" crossorigin href="\/([^"]+)">/,(_,file)=>'<style>'+read(file)+'</style>')
)
writeFileSync('dist/Tidebound.html',html)
