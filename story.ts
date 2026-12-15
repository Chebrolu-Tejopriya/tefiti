import type {Point} from './helm'
export type Site=Point & {name:string,verb:string,hint:string,radius:number,lines:string[],ending:string[]}
export const sites:Site[]=[
 {x:2,z:-39,name:'The last flower',verb:'Listen to Tala',hint:'Meet Tala beneath the arch',radius:13,
 lines:['Tala|I used to count two beats here. One under my feet. One out beyond the reef.',
 'Moana|The breadfruit fell before it ripened. And this morning… even the reef went quiet.',
 'Tala|Then take my canoe. Find the voices the storm scattered. A little life, a light, a song. In any order, child.'],
 ending:['Moana|I’ll bring them home.']},
 {x:111,z:-155,name:'A little life',verb:'Untie the net',hint:'Free the turtle in the eastern cove',radius:11,
 lines:['Moana|Hey, easy. You’re pulling the knot tighter.','Moana|That red thread… I tied this net myself.'],
 ending:['Moana|Go on. The next one I weave will have a way out.']},
 {x:5,z:-242,name:'Three flashes',verb:'Shield the ember',hint:'Signal the lost canoe by the storm ridge',radius:14,
 lines:['Keeper|My son is still out there. He knows the way home by this light.','Moana|I have an ember. Shield it with your hands.'],
 ending:['Keeper|There! Three flashes from his canoe. He sees us!']},
 {x:-99.5,z:-91,name:'A song in the wood',verb:'Answer the drum',hint:'Echo the village rhythm in the west',radius:13,
 lines:['Child|I forgot how the song ends. Mama always sang the last part.','Moana|You start. I’ll come in when you leave a space.'],
 ending:['Child|That’s it! That’s the sound the paddles make.','Moana|We’ll sing it together when I get back.']},
 {x:109,z:-395,name:'The debt',verb:'Hear Maui out',hint:'Find Maui off the twin peaks',radius:15,
 lines:['Maui|I heard that drum halfway across the sea. Thought I might find a whole fleet.',
 'Moana|Just me. And the Heart you took.','Maui|I thought they’d remember me for giving them everything. Then the islands started dying.',
 'Maui|You can leave me on this rock. Or I can stand between you and the fire.'],
 ending:['Maui|There’s a blue wing under the waves to the west. She’s been waiting for you.']},
 {x:-110,z:-314,name:'Under the stars',verb:'Call the ray',hint:'Find Tala’s ray in the western lagoon',radius:14,
 lines:['Moana|Gramma? How did you get out here ahead of me?','Tala|You always did take the long way.'],
 ending:['Tala|When the fire comes, look for what’s missing.']},
 {x:-5,z:-603,name:'The missing beat',verb:'Lower the sail',hint:'Face the fire at the black reef',radius:19,
 lines:['Maui|Go! I can hold her back!','Moana|Wait. Look where the light stops. That hollow is the shape of the stone.',
 'Moana|We’ve been running from the one who needs us.'],
 ending:['Moana|Ocean, give her room. Let her come to me.']},
 {x:0,z:-727,name:'Te Fiti',verb:'Return the Heart',hint:'Carry the Heart to the island',radius:15,
 lines:['Moana|They told me the fire took you. But you’ve been here all this time.'],
 ending:['Moana|This belongs to you.']},
 {x:125,z:-309,name:'The husk fleet',verb:'Run the blockade',hint:'Slip between the coconut raiders',radius:13,
 lines:['Navigator|The raiders are cutting the fishing boats off from the reef!','Navigator|Watch which side they rush. We can slip past on the other.'],
 ending:['Navigator|The fleet is clear. Something pulled our star hook down into the blue hole.']},
 {x:0,z:-425,name:'The blue hole',verb:'Enter the sinkhole',hint:'Recover the star hook from the six-legged crab',radius:12,
 lines:['Navigator|The tide is pulling us into a crater. Look under that shell!','Navigator|Dodge both pincers, then pull the hook free when the shell opens.'],
 ending:['Navigator|The star hook! Its point is turning west, toward the ray.']},
 {x:0,z:-534,name:'Eye of the wind',verb:'Face the cyclone',hint:'Counter the gusts before the fire reef',radius:13,
 lines:['Navigator|The wind keeps changing. If we lean against each gust, we can reach the eye.'],
 ending:['Navigator|The sail held. Now I can hear a heartbeat beyond the fire.']}
]
export const rayPath=[{x:-110,z:-314},{x:-136,z:-385},{x:-102,z:-467},{x:-79,z:-543},{x:-25,z:-563}]
export const shells=[[-4,-32],[-114,-45],[79,-188],[132,-244],[-108,-277],[11,-332],[103,-465],[-94,-529],[89,-617],[-82,-730]].map(([x,z])=>({x,z}))
export function available(done:number[]){
 if(!done.includes(0))return [0]
 const scattered=[1,2,3].filter(i=>!done.includes(i))
 if(scattered.length)return scattered
 if(done.includes(7))return []
 const next=[4,8,9,5,10,6,7].find(i=>!done.includes(i))
 return next===undefined?[]:[next]
}
