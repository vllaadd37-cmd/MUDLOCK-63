// Three layered stone variants. Instancing keeps landmark geometry to three draw calls per group.
function boulderClusters(parent,centers,sample){
 const sets=[[],[],[]],tones=winter?[0xb5c4ce,0x91aaba,0x798b91]:desert||quarry?[0xc7a089,0xa77a62,0xb28a76]:[0xa6a594,0x80877b,0x93836d];
 let aseed=10219+mapIndex*487;
 const next=()=>((aseed=(Math.imul(aseed,1664525)+1013904223)>>>0)/4294967296);
 for(const [x,s,r,n] of centers){
  for(let j=0;j<n;j++){
   const a=j*2.399+next()*.5,d=j?(.22+next()*.78)*r:0,w=r*(j?.22+next()*.45:.95),xx=x+Math.cos(a)*d,ss=s+Math.sin(a)*d;
   const yy=sample(xx,ss);
   if(yy<-.12)continue;
   sets[j%3].push([xx,yy+w*.14,-ss,w,w*(.59+next()*.76),w*(.77+next()*.31),next()*.15,a,next()*.24-.12,tones[(j+mapIndex)%3]]);
  }
 }
 const mat=pbr(0xffffff,{...stoneGrain,normalScale:new T.Vector2(.46,.46),roughness:.93,vertexColors:true});
 mudRockData.forEach(([p,n,c,uv],i)=>instances(parent,geometry(p,null,uv,n,c),mat,sets[i],!lean));
}
function turnMarkers(parent,places,sample){
 const box=new T.BoxGeometry(1,1,1),timber=pbr(0x886a4a,{...bark,roughness:.92}),
 white=pbr(0xe3dcc6,{roughness:.85}),amber=pbr(0xec8e24,{roughness:.75});
 const pegs=[],boards=[],tips=[];
 for(const [x,s,side] of places){
  const y=sample(x,s),yaw=side*.31;
  pegs.push([x,y+.63,-s,.086,1.28,.092,0,yaw,0]);
  boards.push([x,y+1.06,-s,.56,.225,.059,0,yaw,0]);
  for(const z of [-1,1])tips.push([x+side*.074,y+1.057+z*.036,-s+.04,.145,.027,.012,0,yaw,z*side*.59]);
 }
 instances(parent,box,timber,pegs,!lean);instances(parent,box,white,boards);instances(parent,box,amber,tips,false);
}
