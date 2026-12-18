// Coordinates are in metres, s points north. This deterministic road graph is shared by the map and the height field.
const LIMIT=1200;
function regionLayout(id){
 let seed=763829+id*81371;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),signed=()=>rng()*2-1;
 const names=['Гараж','Лесопилка','Карьер','Нефтебаза','Причал','Посёлок','Завод','Ферма','Лагерь'];
 const kinds=['garage','lumber','quarry','fuel','port','town','factory','farm','camp'];
 const coords=[[0,0],[id?Math.round(signed()*94):0,245+Math.round(52*signed())],[-760,820],[678,-840],[885,200],[430,788],[-790,-166],[-510,-860],[12,1010]];
 const sites=coords.map(([x,s],i)=>({name:names[i],kind:kinds[i],x:x+(i>1?Math.round(signed()*122):0),s:s+(i>1?Math.round(signed()*(i===8?65:88)):0),id:i}));
 const spots=sites.concat([[-380,205],[440,45],[-370,-345],[190,-293],[-875,-595],[785,694],[-328,657],[953,-395]].map(([x,s])=>({x:x+signed()*87,s:s+signed()*58})));
 const connections=[[0,1],[1,9],[1,10],[9,6],[9,15],[15,2],[15,8],[8,5],[5,14],[14,4],[10,4],[10,5],[6,13],[13,7],[7,11],[11,12],[12,3],[3,16],[16,4],[0,12],[0,11],[12,10],[11,6],[9,11],[1,8],[0,10],[2,6]];
 if(id%3===1)connections.push([2,8],[11,3],[5,1]);
 if(id%3===2)connections.push([15,5],[12,7],[13,11]);
 const roads=connections.map(([a,b],k)=>{
  const p=spots[a],q=spots[b],dx=q.x-p.x,ds=q.s-p.s,len=Math.hypot(dx,ds),n=Math.ceil(len/9);
  const wave=k===0?0:signed()*Math.min(82,len*.19),phase=rng()*6.28,pts=[];
  for(let j=0;j<=n;j++){
   const f=j/n,bend=Math.sin(Math.PI*f)*(wave*Math.sin(6.28*f+phase)+(k===0?0:14*Math.sin(12.56*f)));
   let x=p.x+dx*f+ds/len*bend,s=p.s+ds*f-dx/len*bend;
   // Leave the western sides of depots for buildings.
   for(const site of sites){
    const xx=site.x-x,ss=s-site.s;
    if(xx>0&&xx<77&&Math.abs(ss)<43){
     const end=site.id===a?1:-1;
     const sign=Math.sign(end*ds)||1;
     const ramp=Math.min(1,xx/13,(77-xx)/39);
     const t=ramp*ramp*(3-2*ramp);
     if(site.id===a||site.id===b)s+=sign*t*Math.max(0,20-sign*ss);
    }
   }
   pts.push({x,s})
  }
  return {a,b,pts}
 });
 const river=(x,j)=> (j?-496:465)+55*Math.sin(.006*x+id*1.61+j*2.1)+16*Math.sin(.015*x+id*2.2+j);
 // A few primary roads have timber crossings. Minor roads stay at ford level.
 const spans=[];
 for(const [i,road] of roads.entries()){
  const line=road.pts;
  for(let j=6;j<line.length-6;j++){
   const p=line[j],q=line[j+1],side=p.s<0?1:0;
   const d=p.s-river(p.x,side),e=q.s-river(q.x,side);
   if(d*e>0||Math.abs(d-e)<.001)continue;
   const t=d/(d-e),x=p.x+t*(q.x-p.x),s=p.s+t*(q.s-p.s);
   if(spans.some(c=>Math.hypot(c.x-x,c.s-s)<380))continue;
   const start=line[j-4],finish=line[j+5],len=Math.hypot(finish.x-start.x,finish.s-start.s);
   let fx=(finish.x-start.x)/len,fs=(finish.s-start.s)/len;
   if(Math.abs(fs)<.78||Math.abs(river(x+fx*20,side)-s-fs*20)<14)continue;
   const half=id===4?28:22;
   for(let n=j-4;n<=j+5;n++){
    const a=line[n],off=(a.x-x)*fx+(a.s-s)*fs;
    const k=Math.min(1,Math.max(0,(Math.abs(off)-half-1)/16));
    a.x=a.x*k+(x+off*fx)*(1-k);a.s=a.s*k+(s+off*fs)*(1-k)
   }
   spans.push({x,s,fx,fs,half})
  }
 }
 // Split the existing garage road at trail junctions without moving its surface.
 // The routes use the same graph as the navigator and the same heightfield as wheels.
 const main=roads[0],p=main.pts[0],q=main.pts.at(-1),length=Math.hypot(q.x-p.x,q.s-p.s);
 const rightX=(q.s-p.s)/length,rightS=(p.x-q.x)/length;
 const trailPlans=[
  {a:.145,b:.675,lateral:-47,kind:1,name:'Каменный подъём',ink:'#e4c38c'},
  {a:.198,b:.798,lateral:57,kind:2,name:'Грязная низина',ink:'#76cbb7'},
  {a:.145,b:.907,lateral:-94,kind:3,name:'Путь по гребню',ink:'#e99c7d'}
 ];
 const cuts=new Map([[0,main.a],[main.pts.length-1,main.b]]);
 const newPoint=f=>{
  const i=Math.round(f*(main.pts.length-1));
  if(!cuts.has(i)){cuts.set(i,spots.length);spots.push(main.pts[i])}
  return cuts.get(i)
 };
 const trails=trailPlans.map(trail=>{
  const {lateral,kind}=trail,a=newPoint(trail.a),b=newPoint(trail.b),pa=spots[a],pb=spots[b],pts=[];
  const n=Math.ceil((Math.hypot(pb.x-pa.x,pb.s-pa.s)+1.3*Math.abs(lateral))/4);
  for(let i=0;i<=n;i++){
   const f=i/n,e=Math.sin(Math.PI*f),bend=lateral*e*(.92+.12*Math.sin((kind+1)*Math.PI*f+id*.24));
   pts.push(i===0?pa:i===n?pb:{
    x:pa.x+(pb.x-pa.x)*f+rightX*bend,
    s:pa.s+(pb.s-pa.s)*f+rightS*bend
   })
  }
  return {...trail,a,b,pts}
 });
 const split=[...cuts].sort((a,b)=>a[0]-b[0]),sections=[];
 for(let i=1;i<split.length;i++){
  const [start,a]=split[i-1],[end,b]=split[i];
  sections.push({a,b,pts:main.pts.slice(start,end+1)})
 }
 const trek=sections.concat(roads.slice(1),trails);
 return {sites,spots,roads:trek,river,spans,trails}
}
function regionalPreview(c,id){
 const {roads,sites,river}=regionLayout(id),g=c.getContext('2d'),w=c.width=620,h=c.height=230;
 g.fillStyle=courses[id][3];g.fillRect(0,0,w,h);
 const buf=g.getImageData(0,0,w,h),pix=buf.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=(y*w+x)*4,u=x*.029,v=y*.044+id,q=Math.sin(u+Math.sin(v*2))+Math.cos(u*.5-v)+Math.sin(u*2+v)*.36+Math.sin(v*3-u*4)*.2;
  const k=.73+.096*q+Math.random()*.13+(q*4-Math.floor(q*4)<.12?.2:0);
  for(let z=0;z<3;z++)pix[p+z]*=k
 }
 g.putImageData(buf,0,0);
 const X=x=>w/2+x*.23,Y=s=>h/2-s*.099;
 g.strokeStyle='#447e9b';g.lineWidth=8;
 for(let j of [0,1]){g.beginPath();for(let x=-1400;x<1400;x+=9)g.lineTo(X(x),Y(river(x,j)));g.stroke()}
 for(let [color,l] of [['#17211f99',5],['#f6e9c8',2.4]]){
  g.strokeStyle=color;g.lineWidth=l;
  for(let road of roads){
   g.strokeStyle=road.kind&&l<4?road.ink:color;
   g.lineWidth=road.kind?l*.71:l;
   g.beginPath();for(let p of road.pts)g.lineTo(X(p.x),Y(p.s));g.stroke()
  }
 }
 for(let p of sites){g.beginPath();g.arc(X(p.x),Y(p.s),p.id?6:11,0,7);g.fillStyle=p.id?'#fff6df':'#ffb526';g.fill();g.strokeStyle='#172224';g.lineWidth=3;g.stroke()}
}
