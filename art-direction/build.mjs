import {readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// Flat projection studies. Coordinates share the same baseline within each plate.
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const mirror=s=>s+'<g transform="scale(-1 1)">'+s+'</g>'
const line=(d,c,w=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function study(k,v){
 const side=v===1,back=v===2,giant=k>2,m=k===1,t=k===2,fire=k===3
 const a=['#b35c37','#98502c','#9088c0','#392832','#64975b'][k],b=['#261c25','#291b20','#e3eafa','#261a25','#224a36'][k],c=['#bf3e2e','#608041','#5a5083','#ff7023','#93b84e'][k]
 const head=side?'M-22 45Q-25 25 -3 22Q25 19 28 42L28 48L35 57L29 59Q29 72 20 74L7 75L6 92H-15V61Z':'M-28 46Q-28 15 0 19Q30 17 28 46Q28 64 9 74V91H-9V74Q-27 65 -28 46'
 const h=path(head,a)
 const hair=path(side?'M28 40Q18 29 13 35Q-3 56 -3 96Q6 128 -19 153Q-28 161 -38 155Q-56 169 -55 144Q-72 135 -56 107Q-62 98 -47 78Q-42 61 -42 40Q-40 6 0 9Q27 8 28 40':'M0 10Q-33 3 -38 42Q-49 55 -45 71Q-69 95 -52 115Q-63 138 -44 147Q-46 164 -20 155Q-9 174 8 160Q30 169 38 153Q65 153 53 120Q65 104 47 75Q52 52 37 36Q32 8 0 10',b)
 const hairline=side?'':path('M-32 53Q-41 6 1 11Q40 7 32 65L25 50Q21 29 -5 27Q-22 27 -32 53',b)
 const curl=m?repeat(30,i=>{let u=i/29*4.5-2.25;return dot((side?27:41)*Math.sin(u)-(side?15:0),60-40*Math.cos(u),12+3*Math.sin(i*4),b)}):''
 const bun=t?dot(side?-18:7,15,15,b)+dot(side?-4:23,22,7,'#e86482')+dot(side?-4:23,22,2,'#ffc577'):''
 const knee=mirror(path('M5 195H40L32 244Q39 264 27 310L39 320Q38 326 15 324Q12 315 14 310L6 257Z',a))
 const arm=mirror(path('M31 81Q47 84 49 108L55 140Q65 161 65 187L69 199L64 207L55 197L54 182L40 146L30 115Z',a))
 const torso=path('M-10 74Q-43 80 -43 97L-31 142Q-29 156 -43 182H43Q30 158 31 142L43 98Q43 79 10 74Z',a)
 const skirt=path('M-36 151Q-53 183 -58 245L-53 242L-50 249L-41 245L-36 251L-26 246L-12 253L-3 248L11 255L25 246L35 250L49 244L56 247Q54 189 36 151Z',t?c:'#e5caa2')+path('M-37 151L36 151L41 165L-42 171Z',c)+line('M-54 225Q0 247 52 208M-55 229Q0 251 53 212',t?'#b7a2d8':'#b07c51',2)
 const cloth=path('M-41 99Q0 104 41 99L34 132L-34 132Z',c)+line('M-35 120Q0 124 35 120','#efcc99',3)
 const necklace=line('M-18 80Q-12 103 0 108Q16 97 18 80','#412932',2)+dot(0,108,6,'#89d4d0')
 const profile=path('M-18 76Q18 73 28 101L32 116L22 133L25 162Q34 187 24 236L17 309L38 319Q40 326 2 324L-6 250L-30 172Z',a)+path('M-25 100H29L33 115L23 132H-25Z',c)+path('M-31 156H25L43 241L-44 249Z',t?c:'#e5caa2')+path('M-35 151H24L28 165L-33 169Z',c)+path('M-11 83Q6 81 9 109L6 149L16 191L10 205L3 192L-11 149Z',a)
 const ink=fire?'#f8b43a':'#301e28'
 const eye=path('M5 48Q12 42 20 49Q13 53 5 48','#f8e5cc')+dot(12,48,3,ink)+dot(11,47,.88,'white')+line('M5 43Q13 39 20 43',ink,m?3:1.7)
 const band=side?'<g transform="translate(13 0) scale(.75 1)">'+eye+'</g>'+line('M25 64L30 63',ink,1.25):mirror(eye)+line('M-3 56Q0 58 3 56',ink,.83)+line('M-8 62Q1 67 9 61',ink,1.6)
 const hero=(side?profile:knee+torso+arm+cloth+skirt+(back?'':necklace))
 if(m){
  const bulk=side?path('M-12 70Q41 68 52 136L59 175L28 235L24 307L54 317Q55 327 0 324L-13 253L-52 188L-52 96Z',a)+path('M-55 172H58L44 227L31 217L20 230L-53 214Z',c):mirror(path('M0 69Q94 56 98 124Q117 163 110 200Q120 218 103 228L87 220L84 185L65 134L62 191L56 243L44 309L61 318Q62 327 19 324L7 230H0Z',a))+path('M-63 174Q0 185 63 174L74 222L58 215L43 232L26 221L8 234L-9 223L-23 233L-45 217L-55 228L-70 224Z',c)
  const marks=side?line('M-13 115L20 120M-13 122L20 127',b,4):mirror(line('M68 114L95 108M70 121L97 115M24 128Q39 106 53 129Q45 149 32 135L42 132',b,4))
  return bulk+marks+(!back&&!side?repeat(11,i=>path('M'+(i*8-44)+' '+(107-(i-5)**2*.8)+'l9 0 -5 16Z','#f2dab0')):'')+'<g transform="translate(0 -2) scale(1.18 1)">'+(side?dot(-16,46,33,b):'')+curl+(back?dot(0,54,42,b):h+hairline+band)+'</g>'
 }
 if(giant){
  const mass=path('M-10 67Q-24 89 -65 102Q-88 108 -102 170H101Q89 113 60 102Q23 87 10 67Z',a)
  const leaves=repeat(48,i=>{let u=i/47*4.9-2.45;return dot((side?25:39)*Math.sin(u)-(side?13:0),55-39*Math.cos(u),8+4*Math.cos(i*7),b)})
  const flames=repeat(12,i=>{let x=i*6-33;return path('M'+x+' 33 q-12 -14 1 -'+(29+14*Math.sin(i*5))+' q-1 14 8 30Z',i%3===0?'#ffd249':c)})
  return '<g transform="translate(0 42) scale(1.6)">'+mass+(fire?dot(0,45,36,b):hair+leaves)+(back?path('M-32 65Q-50 12 0 17Q42 16 32 73L0 97Z',b):h+hairline+(fire?mirror(path('M5 48L22 41Q21 51 5 48','#ffdd56')):band))+(fire?flames+line('M-45 110L-17 119L-25 131L1 140L17 117L31 122L49 104',c,3)+line('M-8 60Q0 57 9 60','#ffde66',2):repeat(11,i=>dot(i*7-35,19+(i-5)**2*.6,3.1,i%2?'#e97982':'#f7b48e')))+(!back&&!side?dot(0,134,7,fire?'#ffe494':'#acf5ab'):'')+'</g>'
 }
 const fringe=!t&&!side?repeat(21,i=>line('M'+(-49+i*4.9)+' '+(236+6*Math.cos(i))+'l-1 13','#b99160',1.1)):''
 return (side?hero+h+hair:back?hero+hair:hair+hero+h+hairline)+fringe+(back?'':band)+bun
}
function plate(k){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 363"><rect width="840" height="363" fill="#f3efe6"/>'+[20,47,98,153,245,325].map(y=>line('M10 '+y+'H830','#d6cfc1')).join('')+['FRONT','PROFILE','BACK'].map((v,i)=>'<g transform="translate('+(140+i*280)+' 3)">'+study(k,i)+'<text y="348" text-anchor="middle" font-family="Arial" font-size="10" letter-spacing="2" fill="#55554b">'+v+'</text></g>').join('')+'</svg>'
}
const timestamps=[0,3,5,8,10,14,16,17,19,21,23,25,28,33,34,35,36,37,38,39,40,41,42,43,46,48,51,55,61,65,66,69,71,73,77,81]
const time=n=>(Math.floor((timestamps[n-1]+.5)*7.5)/30).toFixed(2)+' s'
const src=n=>typeof n==='number'?'frames/f'+String(n).padStart(2,'0')+'.jpg':n+'.png'
const pic=(n,desc='')=>'<img src="'+src(n)+'" alt="'+desc+'">'
const still=(n,label)=>'<figure>'+pic(n,label)+'<figcaption><time>'+time(n)+'</time>'+label+'</figcaption></figure>'
const deck=[]
function page(title,desc,body,foot,kind=''){
 const num=String(deck.length+1).padStart(2,'0')
 deck.push('<section class="'+kind+'" id="p'+num+'"><header><b>TIDEBOUND</b> &nbsp; / &nbsp; VISUAL DEVELOPMENT <span>01 &nbsp; • &nbsp; '+num+'</span></header><h1>'+title+'</h1><p class="intro">'+desc+'</p>'+body+'<footer>'+foot+'</footer></section>')
}
const notes=(...pairs)=>'<div class="notes">'+pairs.map(([h,s])=>'<article><strong>'+h+'</strong><p>'+s+'</p></article>').join('')+'</div>'
const key=(title,desc,n,colors,text)=>page(title,desc,'<div class="wide">'+pic(n,title)+'</div><div class="strip">'+colors.split(' ').map(c=>'<i style="background:#'+c+'">#'+c+'</i>').join('')+'</div>',text,'key')
key('The singing reef','A path of sunlight leads through the pass. Let the sail frame the route and the water carry the eye.','pass','0B4058 007F97 27CFC4 659239 F0CB85 AE4B2B','01   /   LAGOON     •     New concept painting     /     Palette targets     /     Arrival at the reef')
page('One clear crossing','Start the voyage with one readable action. Moana looks up from the paddle, catches the wind and turns toward open water.',
'<div class="grid three">'+still(3,'Place the high land to one side.')+still(8,'Use the sail as a warm reflector.')+still(6,'Carry her gaze into open blue.')+'</div>'+
notes(['01   /   Establish','Start four metres behind the canoe with a 42° vertical field of view. Place the route near the horizontal centre. Keep the head at the left third and the sail to the right.'],
['02   /   Recognise','Cut to a shoulder-height three-quarter view. Look for one clean brow silhouette against the sky. Let the water bounce cool light under the jaw while the hair catches warm sun.'],
['03   /   Release','Return behind the boat as the paddle bites. Tie the wake to hull speed. Only the water touching the blade should splash. Hold the horizon steady as the hull rolls.'])+
'<div class="rule">First review &nbsp; / &nbsp; Watch the eight-second shot without a HUD. Can you point to the passage before Moana steers?</div>',
'REEL FRAMES   /   Times refer to the supplied screen recording. Camera settings and staging are proposed for the game.')
const cast=[
['Moana','The wind moves through the hair after the head has turned.',18,36,'Read the face','Keep the full cheeks, broad rounded nose and narrow chin. The upper eyelid overlaps the iris. The lower lid rises slightly when the mouth corners lift.','Turn the body','Set the weight into one hip. Let the sash wrap around the pelvis. Separate the woven overskirt from the grass fringe, especially in side view.','Check the outline','Keep the crown close to the skull. Carry one broad, uneven mass past the shoulders. Break the edge with sparse curls.'],
['Maui','The width of his embrace tells us how strong he is.',12,24,'Start with the embrace','Build a continuous sweep from trapezius into upper arm. Broad wrists and hands must feel capable of enclosing Moana without hiding her.','Keep the humour','Let one brow lift before the head tilts. Check that the cheek lifts with the grin and the lower lip stays attached in profile.','Group the curls','Preserve the dark cap across the crown. Vary the spacing of the outer ringlets. Read the necklace as a heavy arc resting on the chest.'],
['Gramma Tala','Recognition happens in the space between two faces.',5,27,'Lean into the light','Use the visible profile for forehead, nose and chin. Tip the face toward Moana. Keep a small bright wedge of air between their noses.','Separate the silver','Group the bun, flower and long pale hair into three distinct shapes. Light the edges in blue. Preserve the eyelids and mouth under the glow.','Stage the hands','Let the hand arrive under the chin with a soft bend at the knuckles. Keep the far shoulder lower. The second frame informs gesture only.'],
['Te Kā','At a distance the eyes and mouth should be the first three lights you see.',10,7,'Set the scale','Place the shoulders low and wide. Break one shoulder edge with basalt. Let steam hide the lower body and leave the narrow channel visible.','Shape the heat','Keep most of the face matte and dark. Reserve yellow for the eyes and mouth. Fissures branch around plates of stone and fade before reaching the whole face.','Move the crown','Anchor the fire to the brow ridge. Increase turbulence toward the tips. The wave frame gives a size comparison for the canoe.'],
['Te Fiti','The island lowers her gaze before the voyager lifts her hand.',32,33,'Look down','Lower the upper lids, soften the mouth and let the cheeks rise. Keep Moana small at the lower edge so the eye line has a destination.','Grow the silhouette','Design the foliage from large moss masses to smaller hanging vines. Let isolated pink flowers interrupt the contour while the forehead stays open.','Link hand and land','Use the same moss scale and warm rim on face and fingers. The knuckles should resemble ridgelines. Keep a contact shadow where the hand meets the island.']
]
for(const [k,[name,beat,left,right,...n]] of cast.entries()){
 const svg=plate(k)
 writeFileSync('turn-'+k+'.svg',svg)
 page(name,beat,'<div class="pair"><div class="plate">'+svg+'<small>PROPOSED SILHOUETTES &nbsp; / &nbsp; '+(k>2?'UPPER BODY':'FULL FIGURE')+'</small></div><div class="refs">'+still(left,'')+still(right,'')+'</div></div>'+notes(n.slice(0,2),n.slice(2,4),n.slice(4,6)),
 'SHAPE STUDY   /   Reference frames at right. The drawings infer unseen angles and proportions. Costume marks indicate placement only.')
}
page('The thought before the smile','Keep the eye line specific. Move the upper lids, cheek and lip corners together when the feeling changes.',
 '<div class="grid three acting">'+[[2,'Reflection · pupils low, chin tucked'],[9,'Alarm · eyes lead the turn'],[11,'Wonder · lift the upper lids'],[16,'Blink · cheeks support the lids'],[18,'Curiosity · one brow rises'],[23,'Resolve · mouth settles, chin lifts']].map(x=>still(...x)).join('')+'</div>',
 'EXPRESSION SHEET   /   Moana     •     Match the head angle and the distance from eye line to chin before evaluating a sculpt.')
page('Follow the curl','Scrub the same turn one quarter-second at a time. Compare the still hand on the paddle with the movement at the tips.',
 '<div class="turn"><div class="focus">'+pic(18,'Moana turns toward the wind')+'</div><div class="panel"><b>TURN STUDY &nbsp; / &nbsp; <output>'+time(18)+'</output></b><h2>Watch the outside edge</h2><p>At the start, the curls veil the cheek. Through the blink, the face emerges. The ends continue toward screen right as the head steadies.</p><p>Check the anchored part, the weight behind the ear and the last few curls against the horizon. Keep the hand wrapped around the shaft.</p><input type="range" aria-label="Turn frame" min="14" max="23" value="18"></div></div><div class="film">'+repeat(10,i=>'<button aria-label="View '+time(14+i)+'" data-n="'+(14+i)+'">'+pic(14+i)+'</button>')+'</div>',
 'MOTION STUDY   /   Ten samples from the same shot     •     Select a frame or use the slider in the HTML edition.')
key('One quiet beat','Keep the beacon steady while the spray rises. The light on the water marks a break in the swell.','storm','101F3C 294764 187388 79D7DB F4CE89 D78130','02   /   SQUALL     •     New concept painting     /     Palette targets     /     Keep the amber beacon separate from the playable gap.')
page('From fire to leaf','Withdraw colour before the Heart glows. Bring it back first in the face, then in the landscape.',
 '<div class="grid three">'+still(10,'Ember · hold a dark gap.')+still(32,'Leaf · follow the gaze.')+still(34,'Bloom · one small detail.')+'</div>'+
 notes(['The approach','Frame Te Kā left of the route. Keep the Heart separate from the brightest cracks and let the sea fall quiet. The rim on Moana should turn from amber to green.'],['The exchange','Move the camera up with the Heart. Hold on the lowered gaze. Let Te Fiti fill most of the frame, with a sliver of sky behind Moana for scale.'],['The return','After the hand settles, make one flower open. Keep the first petals still long enough to register. Carry that same coral hue back to the shore.'])+
 '<div class="rule">Colour continuity &nbsp; / &nbsp; Coral belongs to the navigator at departure and to the island at the end.</div>',
 'COLOUR SCRIPT   /   Frames from the recording     •     The timing and camera moves are new staging proposals.')
page('Review the shot','Use the same camera, resolution and lighting for every comparison. Save the first frame, the middle of the turn and the recovery.',
 '<div class="review">'+[['01','Neutral sculpt','At matched angles, compare brow to eye distance, nose width, cheek silhouette and chin. Review the face in flat grey before adding texture.'],['02','Expressions','Hold each pose for two seconds. Check for iris clipping through lids, exposed teeth at rest, detached mouth corners and sliding nostrils.'],['03','Groom and cloth','Watch the turn at normal speed and half speed. Roots stay planted, the hair clears the near eye, and woven layers respond after the hips.'],['04','Contact','Check hand against paddle, feet against wet decking and hull against the moving water. A shadow or a splash should always have a visible cause.'],['05','Readability','Check 16∶9 and 9∶16 crops at phone size. The head, steering hand and open route stay separate. Put the horizon below the eyes.'],['06','Final light','Review in greyscale, then colour. The face and destination should survive both views. Save a clean game capture beside the concept.']].map(([n,h,t])=>'<article><b>'+n+'</b><div><strong>'+h+'</strong><p>'+t+'</p></div></article>').join('')+'</div>',
 'TIDEBOUND   /   Visual development only     •     Source footage supplied by the player     /     Painted environments and drawn studies are proposed art direction.')
const css=`
*{box-sizing:border-box} body{margin:0;background:#102e35;color:#123b3c;font:17px/1.45 "Segoe UI",sans-serif}section{position:relative;margin:24px auto;background:#fcfaf3;width:min(1200px,100%);padding:38px 56px 54px;min-height:800px;overflow:hidden}
header,footer,small,.panel b,figcaption,.rule{font:600 12px/1.5 "Segoe UI",sans-serif;letter-spacing:1.4px}header{border-bottom:1px solid #a8b9b1;padding-bottom:13px;color:#57736d}header b{color:#0b4745;letter-spacing:3px}header span{float:right}footer{position:absolute;bottom:22px;left:56px;right:56px;color:#55736e;border-top:1px solid #b7c9be;padding-top:10px;letter-spacing:.5px}
h1,h2,strong{font:normal 54px/1.05 Georgia,serif;letter-spacing:-1.9px;margin:18px 0 6px}h2{font-size:36px}p{margin:6px 0}.intro{margin:0 0 22px;color:#456863;font-size:18px}
img,svg{display:block;width:100%}figure{margin:0}figcaption{letter-spacing:.15px;margin-top:8px;font-size:14px}time{color:#ad4e30;margin-right:10px;font:600 13px Consolas,monospace}
.grid,.notes,.pair,.turn,.review{display:grid;gap:20px}.three,.notes{grid-template-columns:repeat(3,1fr)}.notes{gap:32px;margin-top:26px}.notes article{border-top:2px solid #b55637;padding-top:12px}strong{display:block;font-size:25px;letter-spacing:-.55px}.notes p,.review p{font-size:16px;color:#36554f}.pair{grid-template-columns:2.47fr 1fr;align-items:center}.plate small{display:block;text-align:center;color:#86654d;margin-top:6px;font-size:10px}.refs figure{position:relative}.refs figure+figure{margin-top:8px}.refs figcaption{position:absolute;bottom:0;background:#102e35cf;padding:2px 7px}.refs time{color:white;margin:0}
.rule{background:#e8eee5;padding:16px;margin-top:22px;font-size:15px;letter-spacing:.15px}.key{background:#092e36;color:#fffae8}.key header,.key footer,.key .intro{color:#b7d4cc}.key header b{color:#f7c282}.wide img{height:453px;object-fit:cover;object-position:center 55%}.strip,.film{display:flex;margin-top:12px}.strip i{flex:1;color:white;font:600 13px Consolas;text-shadow:0 1px 4px #000;padding:10px}.panel{padding:12px}.turn{grid-template-columns:1.75fr 1fr}.panel p{font-size:16px;margin-top:14px}.panel input{width:100%;accent-color:#ac4f34;margin:22px 0}.film{gap:4px}.film button{padding:0;border:0;cursor:pointer;background:none;flex:1}.film button:hover,.film .on{outline:3px solid #b55637}.review{grid-template-columns:1fr 1fr;gap:24px 40px}.review article{display:flex;gap:16px;border-top:1px solid #b7c9be;padding-top:18px}.review article b{color:#ae5332;font:24px Georgia}
@page{size:1200px 800px;margin:0}@media print{body{background:white;print-color-adjust:exact;-webkit-print-color-adjust:exact}section{margin:0;height:800px;break-after:page}section:last-child{break-after:auto}input{display:none}}
@media screen and (max-width:1000px){section{padding:24px;min-height:0;margin:10px auto}footer{position:static;margin-top:30px}h1{font-size:42px}.wide img{height:auto}.strip{flex-wrap:wrap}.pair,.turn{grid-template-columns:1fr}.refs{display:grid;grid-template-columns:1fr 1fr;gap:8px}.refs figure+figure{margin:0}.three,.notes,.review{grid-template-columns:1fr 1fr}.film{display:grid;grid-template-columns:repeat(5,1fr)}}@media screen and (max-width:620px){.three,.notes,.review{grid-template-columns:1fr}header,footer{font-size:10px}.strip i{flex-basis:33%}section{padding:20px 15px}.intro{font-size:16px}h1{font-size:36px}}
`
const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tidebound • Art direction</title><style>'+css+'</style><body>'+deck.join('')+`<script>
const slider=document.querySelector('input'),buttons=[...document.querySelectorAll('button')]
function pick(i){
 const selected=buttons[i-14]
 document.querySelector('.focus img').src=selected.querySelector('img').src
 document.querySelector('output').textContent=selected.ariaLabel.slice(5)
 slider.value=i
 buttons.forEach(b=>b.classList.toggle('on',b===selected))
}
slider.oninput=()=>pick(+slider.value)
buttons.forEach(b=>b.onclick=()=>pick(+b.dataset.n))
pick(18)
</script></body></html>`
writeFileSync('Tidebound.html',html.replace(/src="([^"]+)"/g,(_,file)=>'src="data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+readFileSync(file).toString('base64')+'"'))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1200,height:800}})
 p.on('pageerror',console.error)
 await p.goto(new URL('Tidebound.html',import.meta.url).href)
 await p.emulateMedia({media:'print'})
 console.log(await p.evaluate(()=>[...document.querySelectorAll('section')].map(s=>[s.id,Math.round(s.querySelector('footer').getBoundingClientRect().top-s.querySelector('footer').previousElementSibling.getBoundingClientRect().bottom)])))
 await p.pdf({path:'Tidebound.pdf',printBackground:true,preferCSSPageSize:true})
 await p.locator('#p03').screenshot({path:'sheet.jpg'})
 await p.emulateMedia({media:'screen'})
 await p.setViewportSize({width:390,height:844})
 await p.locator('button').last().click()
 console.log(await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('output').textContent,[...document.images].filter(i=>!i.naturalWidth).length]))
}finally{await b.close()}
