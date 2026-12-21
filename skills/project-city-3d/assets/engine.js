// Generic 3D city engine (three.js r128). Project content lives only in city-data.js; build.mjs lays it out and inlines both.
const TEXT={
 en:{home:'Whole city',districts:'Districts',flows:'Flows',inc:'Incidents',now:'Now',target:'Target',idea:'Proposals',bTarget:'TARGET',bIdea:'PROPOSAL',bGone:'RETIRING',
  lTarget:'TARGET: planned, not built yet',lIdea:'PROPOSAL: an idea, not decided',lGone:'RETIRING: gone in the target state',where:'Where',name:'Name',own:'Owner',ops:'When it breaks',src:'Source',part:'Part of',
  incHere:'Incidents here',flowsHere:'Flows through here',tickets:'Tickets',inside:'What is here',close:'Close',prev:'Previous step',next:'Next step',more:'Details',updated:'Updated',
  hint:'drag = rotate · scroll = zoom · click a building = what it is · click the ground = the district',webgl:'The browser cannot start WebGL: ',
  env:'Environment',cmp:'differences from',none:'none',status:'Status',diff:'Differences',dDiff:'Something else in the same place',dOnly:'Only on {e}',dState:'Work in a different state',noDiff:'No difference is recorded between these two.',
  unsure:'Not confirmed on this environment: drawn pale, assumed to be like the others',onlyThere:'Not on this environment: exists on {e}',of:'Belongs to',has:'Has',sameAs:'Same role as',onEnv:'Exists on',
  open:'to do',wip:'in progress',blocked:'blocked',done:'done',noWord:'nothing recorded'},
 ro:{home:'Tot orașul',districts:'Cartiere',flows:'Fluxuri',inc:'Incidente',now:'Acum',target:'Țintă',idea:'Propuneri',bTarget:'ȚINTĂ',bIdea:'PROPUNERE',bGone:'SE ÎNCHIDE',
  lTarget:'ȚINTĂ: planificat, încă nefăcut',lIdea:'PROPUNERE: o idee, nedecisă',lGone:'SE ÎNCHIDE: dispare în starea țintă',where:'Unde stă',name:'Nume',own:'Al cui e',ops:'Când se strică',src:'Sursa',part:'Face parte din',
  incHere:'Incidente aici',flowsHere:'Fluxuri care trec pe aici',tickets:'Tichete',inside:'Ce găsești aici',close:'Închide',prev:'Pasul anterior',next:'Pasul următor',more:'Detalii',updated:'Actualizat',
  hint:'trage = rotește · scroll = zoom · click pe o clădire = ce este · click pe teren = cartierul',webgl:'Browserul nu poate porni WebGL: ',
  env:'Mediu',cmp:'diferențe față de',none:'nimic',status:'Stare',diff:'Diferențe',dDiff:'Altceva în același loc',dOnly:'Doar pe {e}',dState:'Lucrări în altă stare',noDiff:'Nu e notată nicio diferență între cele două.',
  unsure:'Neconfirmat pe acest mediu: desenat șters, presupus la fel ca pe celelalte',onlyThere:'Nu e pe acest mediu: există pe {e}',of:'Ține de',has:'Are',sameAs:'Același rol ca',onEnv:'Există pe',
  open:'de făcut',wip:'în lucru',blocked:'blocat',done:'făcut',noWord:'nimic notat'}
};
const S=Object.assign({},TEXT.en,TEXT[META.lang],META.text);
const $=id=>document.getElementById(id);
document.title=META.title;$('name').textContent=META.title;$('hint').textContent=S.hint;$('upd').textContent=S.updated+': '+META.built;
$('prev').setAttribute('aria-label',S.prev);$('next').setAttribute('aria-label',S.next);
function fail(m){const e=$('err');e.style.display='block';e.textContent=m;}

// ---------- scene, scaled to the size of the city ----------
const GX0=Math.min(...ZONES.map(z=>z.x-z.w/2)),GX1=Math.max(...ZONES.map(z=>z.x+z.w/2)),GZ0=Math.min(...ZONES.map(z=>z.z-z.d/2)),GZ1=Math.max(...ZONES.map(z=>z.z+z.d/2));
const R=Math.max(40,Math.hypot(GX1-GX0,GZ1-GZ0)/2);
let renderer;const canvas=$('c');
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(e){fail(S.webgl+e.message);}
const scene=new THREE.Scene();scene.background=new THREE.Color(0xdff1fb);scene.fog=new THREE.Fog(0xdff1fb,R*3.6,R*8);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,1,R*10);
const HOME_T=new THREE.Vector3((GX0+GX1)/2,0,(GZ0+GZ1)/2);
const homeP=()=>HOME_T.clone().add(new THREE.Vector3(0,1.2,1.6).multiplyScalar(R*Math.max(1,1.5/camera.aspect)));
camera.position.copy(homeP());
const controls=new THREE.OrbitControls(camera,canvas);controls.target.copy(HOME_T);controls.enableDamping=true;controls.dampingFactor=.08;
controls.maxPolarAngle=Math.PI*.47;controls.minDistance=12;controls.maxDistance=R*4.5;
if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(4.5e6/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.outputEncoding=THREE.sRGBEncoding;}
scene.add(new THREE.HemisphereLight(0xffffff,0x9db7cc,.62));
const sun=new THREE.DirectionalLight(0xfff1d8,.82);sun.position.set(HOME_T.x-R*.7,R*1.3,HOME_T.z+R*.8);sun.target.position.copy(HOME_T);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);
Object.assign(sun.shadow.camera,{left:-R*1.3,right:R*1.3,top:R*1.3,bottom:-R*1.3,near:1,far:R*4});sun.shadow.bias=-.0006;scene.add(sun,sun.target);
const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.04},o||{}));
function mesh(g,m,x,y,z,cast){const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=cast!==false;o.receiveShadow=true;return o;}
const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(r1,r2,h,m,x,y,z,seg)=>mesh(new THREE.CylinderGeometry(r1,r2,h,seg||28),m,x,y,z);
const sea=mesh(new THREE.PlaneGeometry(R*20,R*20),M(0x6fbfe0,{roughness:.35}),HOME_T.x,-3.2,HOME_T.z,false);sea.rotation.x=-Math.PI/2;scene.add(sea);
function drawIcon(g,key,x,y,s){const ic=ICON[key];if(!ic)return;
 if(ic.t){g.fillStyle=ic.c;rr(g,x,y+s*.2,s,s*.6,s*.14);g.fill();g.fillStyle='#fff';g.font='800 '+Math.round(s*(ic.t.length>3?.3:.36))+'px -apple-system,Segoe UI,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ic.t,x+s/2,y+s/2+1);return;}
 g.save();g.translate(x,y);g.scale(s/24,s/24);g.fillStyle=ic.c;g.fill(new Path2D(ic.p),'evenodd');g.restore();}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
// ---------- islands (zones) and yards (zones inside zones) ----------
const zoneById={},pick=[];
ZONES.forEach(z=>{zoneById[z.id]=z;const y0=z.y||0;const g=new THREE.Group();g.position.set(z.x,y0,z.z);scene.add(g);
 if(z.pad){ // a cluster yard: low slab + fence
  g.add(box(z.w,.5,z.d,M(z.c),0,.25,0));
  const wm=M(0xffffff,{roughness:.4});const hw=z.w/2,hd=z.d/2,H=1.7;
  [[z.w,.7,0,-hd],[z.w,.7,0,hd]].forEach(a=>g.add(box(a[0],H,a[1],wm,a[2],.5+H/2,a[3])));
  [[.7,z.d,-hw,0],[.7,z.d,hw,0]].forEach(a=>g.add(box(a[0],H,a[1],wm,a[2],.5+H/2,a[3])));
 }else{
  g.add(box(z.w,3.2,z.d,M(z.c),0,-1.6,0));
  g.add(box(z.w+1.4,1.2,z.d+1.4,M(0xffffff,{roughness:.7}),0,-2.6,0));
  if(z.sky){for(let i=0;i<5;i++){const s=mesh(new THREE.SphereGeometry(3+Math.random()*2.6,18,14),M(0xffffff,{roughness:.9}),(Math.random()-.5)*z.w*.8,-4.4,(Math.random()-.5)*z.d*.7);g.add(s);}
   const line=mesh(new THREE.CylinderGeometry(.09,.09,y0+3,6),new THREE.MeshBasicMaterial({color:0x8aa0b8,transparent:true,opacity:.55}),0,-(y0+3)/2-3,0,false);g.add(line);}
 }
 // district name, written on the ground
 const tw=1400,th=190;const tc=document.createElement('canvas');tc.width=tw;tc.height=th;const tg=tc.getContext('2d');tg.textBaseline='middle';
 let f1=66;tg.font='800 '+f1+'px -apple-system,Segoe UI,sans-serif';while(tg.measureText(z.t).width>tw-30&&f1>30){f1-=3;tg.font='800 '+f1+'px -apple-system,Segoe UI,sans-serif';}
 tg.fillStyle='rgba(18,30,48,.9)';tg.fillText(z.t,14,60);
 let f2=42;tg.font='500 '+f2+'px -apple-system,Segoe UI,sans-serif';while(tg.measureText(z.s).width>tw-30&&f2>22){f2-=2;tg.font='500 '+f2+'px -apple-system,Segoe UI,sans-serif';}
 tg.fillStyle='rgba(18,30,48,.68)';tg.fillText(z.s,14,136);
 const tex=new THREE.CanvasTexture(tc);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
 const long=z.rot?z.d:z.w;const pw=Math.min(long-2,z.pad?34:(z.sky?20:54)),ph=pw*th/tw;
 const pl=mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,(z.lo?.08:(z.pad?.56:.06)),0,false);
 pl.rotation.x=-Math.PI/2;
 if(z.rot){pl.rotation.z=-Math.PI/2;pl.position.set(z.w/2-ph/2-.6,pl.position.y,0);}
 else pl.position.set(-z.w/2+pw/2+1.2,pl.position.y,(z.ty!==undefined?z.ty:z.d/2-ph/2-1));
 g.add(pl);z.group=g;});
// ---------- plots: namespaces, environments ----------
function groundText(t,sub,pw){const tw=900,th=170,c=document.createElement('canvas');c.width=tw;c.height=th;const g=c.getContext('2d');g.textBaseline='middle';
 let f1=62;g.font='800 '+f1+'px -apple-system,Segoe UI,sans-serif';while(g.measureText(t).width>tw-20&&f1>26){f1-=3;g.font='800 '+f1+'px -apple-system,Segoe UI,sans-serif';}
 g.fillStyle='rgba(18,30,48,.88)';g.fillText(t,10,54);let f2=40;g.font='500 '+f2+'px ui-monospace,Menlo,monospace';while(g.measureText(sub).width>tw-20&&f2>18){f2-=2;g.font='500 '+f2+'px ui-monospace,Menlo,monospace';}
 g.fillStyle='rgba(18,30,48,.6)';g.fillText(sub,10,122);const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
 const m=mesh(new THREE.PlaneGeometry(pw,pw*th/tw),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,0,0,false);m.rotation.x=-Math.PI/2;m.userData.ph=pw*th/tw;return m;}
PLOTS.forEach(p=>{const w=p.x1-p.x0,d=p.z1-p.z0,y=(p.y!==undefined?p.y:.56);const pl=box(w,.14,d,M(p.c,{roughness:.8}),(p.x0+p.x1)/2,y,(p.z0+p.z1)/2);pl.castShadow=false;scene.add(pl);
 const pw=Math.min(w-.6,11);const t=groundText(p.t,p.s,pw);t.position.set(p.x0+pw/2+.4,y+.09,p.z1-t.userData.ph/2-.3);scene.add(t);});
// ---------- buildings, one builder per kind `k` ----------
function winTex(col){const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,128,128);
 g.fillStyle='rgba(255,255,255,.78)';for(let y=14;y<120;y+=26)for(let x=12;x<120;x+=26)g.fillRect(x,y,14,14);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
function tower(w,h,d,col,roof){const g=new THREE.Group();const t=winTex(col);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(1,Math.round(w/3)),Math.max(1,Math.round(h/3)));
 const side=new THREE.MeshStandardMaterial({map:t,roughness:.5});const top=M(roof||0xffffff);
 const b=mesh(new THREE.BoxGeometry(w,h,d),[side,side,top,top,side,side],0,h/2,0);g.add(b);g.add(box(w+.5,.4,d+.5,top,0,h+.2,0));return g;}
function house(w,h,d,col,roofc){const g=new THREE.Group();g.add(box(w,h,d,M(col),0,h/2,0));
 const r=mesh(new THREE.ConeGeometry(Math.max(w,d)*.78,h*.75,4),M(roofc),0,h+h*.375,0);r.rotation.y=Math.PI/4;g.add(r);
 g.add(box(w*.22,h*.5,.2,M(0x5a4636),0,h*.25,d/2+.05));return g;}
const B={
 shop(){const g=new THREE.Group();for(let i=0;i<3;i++){const s=new THREE.Group();s.add(box(3.6,3,4,M([0xfff1d6,0xffe1e1,0xe3f3ff][i]),0,1.5,0));s.add(box(3.9,.5,1.6,M([0xd9731f,0xd1344b,0x3b6fd6][i]),0,2.6,2.4));s.add(box(3.8,.4,4.2,M(0xffffff),0,3.2,0));s.position.x=(i-1)*4.2;g.add(s);}return g;},
 depot(){const g=new THREE.Group();g.add(box(7,2.6,5,M(0xffe9a8),0,1.3,0));g.add(box(7.4,.4,5.4,M(0xb58900),0,2.8,0));g.add(box(2.4,1.8,.2,M(0x6b5a2a),-1.6,.9,2.55));
  const t=new THREE.Group();t.add(box(2.6,1.6,1.6,M(0xffffff),0,1.3,0));t.add(box(1.1,1.2,1.6,M(0xd9731f),1.9,1.1,0));[-.8,.8,1.9].forEach(x=>{const w=cyl(.42,.42,1.8,M(0x333a45),x,.42,0,14);w.rotation.x=Math.PI/2;t.add(w);});t.position.set(1.2,0,4.4);g.add(t);return g;},
 hq(){const g=new THREE.Group();const a=tower(9,11,7,'#3d7fc4',0xe8f0fa);g.add(a);const b=tower(6,6,6,'#5b95d1',0xe8f0fa);b.position.set(-7,0,.5);g.add(b);const c=tower(5,15,5,'#2f6aae',0xe8f0fa);c.position.set(1,0,-.5);c.visible=false;g.add(box(13,.5,9,M(0xdfe7f2),-2,.25,0));return g;},
 wall(n){const L=n.len||14,g=new THREE.Group(),m=M(0xd96a5a,{roughness:.75}),s=(L-5)/2;[-1,1].forEach(k=>{g.add(box(1.2,4,s,m,0,2,k*(2.5+s/2)));g.add(box(1.4,5.4,1.4,m,0,2.7,k*2.5));});g.add(box(1.6,1,6.4,M(0xffffff),0,5,0));return g;},
 servers(){const g=new THREE.Group();for(let i=0;i<4;i++)for(let j=0;j<2;j++){const r=box(2,4.2,3,M(0x39424f),(i-1.5)*3.2,2.1,(j-.5)*4.4);g.add(r);g.add(box(2.05,.25,3.05,M(0xff8a65,{emissive:0xff5a2a,emissiveIntensity:.5}),(i-1.5)*3.2,3.3,(j-.5)*4.4));}return g;},
 tunnel(n){const L=n.len||13,g=new THREE.Group(),m=M(0x5f7fbf);
  const arc=mesh(new THREE.CylinderGeometry(2.6,2.6,L,26,1,true,-Math.PI/2,Math.PI),M(0x7fa0dc,{side:THREE.DoubleSide}),0,.3,0);arc.rotation.z=Math.PI/2;g.add(arc);
  [-L/2,L/2].forEach(x=>{const r=mesh(new THREE.TorusGeometry(2.7,.4,10,28,Math.PI),m,x,.3,0);r.rotation.y=Math.PI/2;g.add(r);});g.add(box(L,.3,4.6,M(0x4d5b70),0,.2,0));return g;},
 board(){const g=new THREE.Group();const lg=M(0x6b4f3a);[-2.4,2.4].forEach(x=>g.add(box(.35,5.6,.35,lg,x,2.8,0)));g.add(box(.35,4.6,.35,lg,0,2.3,-1.6));g.add(box(6,4,.3,M(0x333a45),0,3.8,0));g.add(box(5.6,3.6,.2,M(0xffffff),0,3.8,.12));[[-1.6,4.6],[-1.6,3.2],[1.6,3.9]].forEach(p=>{const c=cyl(.45,.45,.1,M(0xff9a4d),p[0],p[1],.25,20);c.rotation.x=Math.PI/2;g.add(c);});[[0,4.25,2.4,0x3b6fd6],[0,3.55,2.4,0x3b6fd6],[-1.6,2.4,1.6,0xd1344b],[1.4,2.6,1.6,0x0f9d77]].forEach(l=>g.add(box(l[2],.12,.06,M(l[3]),l[0],l[1],.25)));g.add(box(6,.25,.6,M(0x8d99ab),0,1.8,.3));g.add(box(.9,.2,.2,M(0xffc93c),-1.8,2.0,.35));return g;},
 kiosk(){const g=new THREE.Group();g.add(box(3.4,3,3.4,M(0xffd9de),0,1.5,0));g.add(box(4.2,.5,4.2,M(0xd1344b),0,3.25,0));g.add(box(1.6,1,.2,M(0xffffff),0,1.9,1.75));return g;},
 gate(){const g=new THREE.Group();const m=M(0xd1344b);g.add(box(1.5,6,1.5,m,-2.8,3,0));g.add(box(1.5,6,1.5,m,2.8,3,0));g.add(box(8,1.3,2,M(0xffffff),0,6.4,0));const bar=box(5,.35,.35,M(0xffc93c),0,1.6,0);g.add(bar);g.add(box(8.4,.3,4,M(0xf3d7da),0,.15,0));return g;},
 queue(){const g=new THREE.Group();g.add(cyl(6,6.4,1,M(0xf5e6d8),0,.5,0,40));[[-2.6,-1.6],[2.6,-1.6],[0,2.6]].forEach((p,i)=>{g.add(cyl(1.9,1.9,6+i,M(0xff9a4d),p[0],1+(6+i)/2,p[1]));g.add(cyl(2.1,2.1,.5,M(0x333a45),p[0],1+6+i+.25,p[1]));[2.2,4].forEach(y=>g.add(cyl(1.96,1.96,.35,M(0xffffff),p[0],1+y,p[1])));});
  const p=mesh(new THREE.TorusGeometry(3.1,.32,10,40),M(0x333a45),0,3,0);p.rotation.x=Math.PI/2;g.add(p);return g;},
 bucket(){const g=new THREE.Group();g.add(cyl(3.2,3.6,7,M(0x7aa7f0),0,3.5,0));g.add(mesh(new THREE.SphereGeometry(3.2,26,14,0,Math.PI*2,0,Math.PI/2),M(0x9cc0ff),0,7,0));[2,4.4].forEach(y=>g.add(cyl(3.5,3.5,.3,M(0xffffff),0,y,0)));return g;},
 vault(){const g=new THREE.Group();g.add(box(5.4,5,5,M(0x8d99ab,{metalness:.35,roughness:.4}),0,2.5,0));const d=cyl(1.7,1.7,.5,M(0xffc93c,{metalness:.4}),0,2.6,2.6);d.rotation.x=Math.PI/2;g.add(d);const h=box(2.4,.3,.3,M(0x333a45),0,2.6,2.95);g.add(h);const h2=box(.3,2.4,.3,M(0x333a45),0,2.6,2.95);g.add(h2);return g;},
 archive(){const g=new THREE.Group();for(let i=0;i<5;i++)g.add(cyl(3,3,1.1,M(i%2?0xb9a2f2:0x8c6be0),0,.6+i*1.3,0));g.add(cyl(3.3,3.3,.3,M(0xffffff),0,7.1,0));return g;},
 db(){const g=new THREE.Group();for(let i=0;i<3;i++){g.add(cyl(2.6,2.6,1.5,M(0x6aa5c9),0,.8+i*1.8,0));g.add(cyl(2.7,2.7,.25,M(0xffffff),0,1.65+i*1.8,0));}return g;},
 appgroup(){const g=new THREE.Group();[[0,0,3.6],[3.6,1.4,2.8],[-3.2,1.8,2.8]].forEach((p,i)=>{const h=house(p[2],p[2]*.9,p[2],[0xdff5ee,0xffffff,0xeafaf4][i],0x0f9d77);h.position.set(p[0],0,p[1]);g.add(h);});return g;},
 others(){const g=new THREE.Group();for(let i=0;i<6;i++){const h=house(2.4,2.2,2.4,0xf1f3f6,0x9aa6b6);h.position.set((i%3-1)*3.4,0,(i<3?-1.8:1.8));g.add(h);}return g;},
 tower(){const g=new THREE.Group();g.add(cyl(1.8,2.4,2,M(0xdff5ee),0,1,0));g.add(cyl(.35,.5,7,M(0x0f9d77),0,5.5,0,12));g.add(mesh(new THREE.SphereGeometry(.8,16,12),M(0x38e0a8,{emissive:0x1fbf8a,emissiveIntensity:.8}),0,9.3,0));
  [1.6,2.5].forEach((r,i)=>{const t=mesh(new THREE.TorusGeometry(r,.12,8,30,Math.PI),M(0x0f9d77),0,9.3,0);t.rotation.z=Math.PI/2*0;t.rotation.x=-Math.PI/2.6;g.add(t);});return g;},
 saas(){const g=new THREE.Group();g.add(tower(6,8,5,'#22a9d8',0xe9f8fd));const b=tower(4,5,4,'#4fc1e6',0xe9f8fd);b.position.set(-6,0,.5);g.add(b);return g;},
 factory(){const g=new THREE.Group();g.add(box(9,4,6,M(0x4a5260),0,2,0));for(let i=0;i<3;i++){const r=mesh(new THREE.CylinderGeometry(1.5,1.5,6,3),M(0x8f99a8),-3+i*3,4.6,0);r.rotation.x=Math.PI/2;r.rotation.z=Math.PI/6*0;g.add(r);}
  g.add(cyl(.7,.9,7,M(0xc9d0da),5.6,3.5,-1.6,14));g.add(box(4.4,.4,1.4,M(0x2088ff),-7,.9,1.6));return g;},

 person(){const g=new THREE.Group();g.add(box(5,.4,3.4,M(0xdfe7f2),0,.2,0));g.add(box(3,.25,2,M(0x4a5260),0,1.5,0));const scr=box(3,2,.2,M(0x8fd3ff,{emissive:0x3b8cff,emissiveIntensity:.35}),0,2.6,-1);g.add(scr);g.add(box(.4,1.2,.4,M(0x8d99ab),-1.2,.9,.6));g.add(box(.4,1.2,.4,M(0x8d99ab),1.2,.9,.6));
  g.add(cyl(.55,.7,1.6,M(0xffb86b),3.4,.8,.4,14));g.add(mesh(new THREE.SphereGeometry(.6,14,12),M(0xffd7b0),3.4,2.1,.4));return g;},
 portal(){const g=new THREE.Group();g.add(box(7,4,4.6,M(0xfff0d0),0,2,0));g.add(box(7.6,.5,5.2,M(0xd9731f),0,4.25,0));[-2,0,2].forEach(x=>g.add(box(1.2,1.6,.2,M(0x8fd3ff),x,2.4,2.35)));g.add(box(7.4,.3,1.6,M(0xffffff),0,1.1,3));return g;},
 old(){const g=new THREE.Group();g.add(box(9,4.4,6,M(0xb8a99a,{roughness:.9}),0,2.2,0));g.add(box(9.4,.4,6.4,M(0x8a7a6c),0,4.6,0));[-2.6,2.6].forEach(x=>{g.add(cyl(.8,1,6.5,M(0x9a6a5a),x,6.4,-1,14));});
  for(let i=0;i<4;i++)g.add(box(1.2,1.4,.2,M(0x6f7f8f),-3.3+i*2.2,2.4,3.05));return g;},
 idea(){const g=new THREE.Group();g.add(cyl(1.6,2,.6,M(0xffffff),0,.3,0,20));g.add(cyl(.25,.25,4.4,M(0xffffff),0,2.8,0,10));g.add(mesh(new THREE.SphereGeometry(1.5,20,16),M(0xffe066,{emissive:0xffc400,emissiveIntensity:.9}),0,6,0));return g;},
 svc(){const g=new THREE.Group();g.add(box(3,2.6,3,M(0xe8f0ff),0,1.3,0));g.add(box(3.4,.4,3.4,M(0x3b6fd6),0,2.8,0));g.add(cyl(.9,.9,.4,M(0xffc93c),0,3.2,0,6));return g;},
 app(){return house(3.4,3,3.4,0xeafaf4,0x0f9d77);},
 appduo(){const g=new THREE.Group();[-1.9,1.9].forEach((x,i)=>{const h=house(2.8,2.6,2.8,i?0xffffff:0xefe6ff,0x7a4fd6);h.position.x=x;g.add(h);});return g;},
 appdev(){const g=new THREE.Group();[-2.2,2.2].forEach((x,i)=>{const h=house(3,2.6,3,0xfff6dc,0xd9731f);h.position.x=x;g.add(h);});g.add(box(.3,2.2,.3,M(0x8a6a4a),0,1.1,2.6));g.add(box(2.6,1.2,.2,M(0xffc93c),0,2.4,2.6));return g;},
 construction(){const g=new THREE.Group();g.add(box(9,.2,6.5,M(0xcdb38a,{roughness:.9}),0,.1,0));const pm=M(0xffffff);for(let i=0;i<=4;i++){[-3.25,3.25].forEach(z=>g.add(box(.25,1.3,.25,pm,-4.5+i*2.25,.75,z)));}
  [-3.25,3.25].forEach(z=>g.add(box(9,.18,.14,M(0xff8a3c),0,1.1,z)));[-4.5,4.5].forEach(x=>g.add(box(.14,.18,6.5,M(0xff8a3c),x,1.1,0)));
  const cm=M(0xffc93c);g.add(box(.5,10,.5,cm,-2.8,5,-1.5));g.add(box(7,.4,.4,cm,.4,9.6,-1.5));g.add(box(.12,3,.12,M(0x333a45),3.2,8,-1.5));g.add(box(.9,.7,.9,M(0x8d99ab),3.2,6.3,-1.5));
  g.add(box(1.6,.5,1.2,M(0x8d99ab),-3.6,.45,1.6));return g;},
 radar(){const g=new THREE.Group();g.add(cyl(1.6,2.2,3,M(0xe0d2f2),0,1.5,0));const d=mesh(new THREE.SphereGeometry(2.6,24,14,0,Math.PI*2,0,Math.PI/2.4),M(0x7b47c7,{side:THREE.DoubleSide}),0,5.2,0);d.rotation.x=Math.PI*.82;g.add(d);g.add(cyl(.15,.15,2.4,M(0x333a45),0,4.2,0,8));return g;}
};
function sign(n){const W=820,H=250,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.shadowColor='rgba(20,40,70,.25)';g.shadowBlur=14;g.shadowOffsetY=5;g.fillStyle='rgba(255,255,255,.97)';rr(g,12,10,W-24,H-34,34);g.fill();g.shadowColor='transparent';
 g.strokeStyle='rgba(23,32,46,.18)';g.lineWidth=3;rr(g,12,10,W-24,H-34,34);g.stroke();
 g.fillStyle='#f1f5fa';rr(g,30,28,170,170,28);g.fill();drawIcon(g,n.ic,50,48,130);
 g.fillStyle='#17202e';g.textBaseline='middle';g.textAlign='left';let fs=74;g.font='800 '+fs+'px -apple-system,Segoe UI,sans-serif';while(g.measureText(n.n).width>W-250&&fs>40){fs-=4;g.font='800 '+fs+'px -apple-system,Segoe UI,sans-serif';}
 g.fillText(n.n,222,84);
 g.fillStyle='#55627a';let f2=36;g.font='500 '+f2+'px -apple-system,Segoe UI,sans-serif';
 const words=n.s.split(' ');let l1='',l2='';words.forEach(w=>{if(!l2&&g.measureText(l1+' '+w).width<W-250)l1=(l1+' '+w).trim();else l2=(l2+' '+w).trim();});
 g.fillText(l1,222,148);if(l2)g.fillText(l2,222,190);
 const bd=n.layer==='target'?[S.bTarget,'#2f6fe0']:n.layer==='idea'?[S.bIdea,'#8a4fd6']:n.gone?[S.bGone,'#d1344b']:null;
 if(bd){g.font='800 30px -apple-system,Segoe UI,sans-serif';const bw=g.measureText(bd[0]).width+30;g.fillStyle=bd[1];rr(g,W-bw-30,0,bw,46,14);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText(bd[0],W-bw/2-30,24);}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(17,17*H/W,1);return s;}
const nodeById={};
NODES.forEach(n=>{nodeById[n.id]=n;const z=zoneById[n.z];const y0=(z.y||0)+(z.pad?.5:0);const g=B[n.k](n);g.position.set(n.x,y0,n.zz);const sc=n.of?.45:n.big?1.5:1;g.scale.setScalar(sc);if(n.rot)g.rotation.y=n.rot*Math.PI/180;g.userData.id=n.id;
 g.traverse(o=>{o.userData.id=n.id;if(o.material&&!Array.isArray(o.material))o.material=o.material.clone();
  if(n.layer&&o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.transparent=true;m.opacity=.62;if(m.color&&n.k!=='idea')m.color.lerp(new THREE.Color(n.layer==='target'?0x4f9bff:0xb07cff),.5);});o.castShadow=false;}});
 scene.add(g);n.group=g;n.y0=y0;
 const bb=new THREE.Box3().setFromObject(g);n.top=bb.max.y;
 n.sw=n.sw||(n.lod?9.5:17);const s=sign(n);s.position.set(n.x+(n.so?n.so[0]:0),n.top+(n.of?1.5:n.sw<17?2.3:3.4)+(n.sy||0),n.zz+(n.so?n.so[1]:0));s.userData.id=n.id;scene.add(s);n.sign=s;pick.push(g,s);
 const sz=bb.getSize(new THREE.Vector3());const r=n.of?Math.max(1.7,Math.max(sz.x,sz.z)*.62):Math.max(3.2,Math.min(12,Math.max(sz.x,sz.z)*.62));
 const ring=mesh(new THREE.TorusGeometry(r,.38,10,48),new THREE.MeshBasicMaterial({color:0xff2d2d,transparent:true,opacity:.9}),n.x,y0+.5,n.zz,false);ring.rotation.x=Math.PI/2;ring.visible=false;scene.add(ring);n.ring=ring;
 // second ring, flat on the ground: state of the work on the chosen environment, or a difference
 const sr=mesh(new THREE.RingGeometry(r+.5,r+(n.of?1.1:1.5),40),new THREE.MeshBasicMaterial({color:0x1a9a5b,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}),n.x,y0+.12,n.zz,false);sr.rotation.x=-Math.PI/2;sr.visible=false;scene.add(sr);n.sring=sr;});
// trees in the free corners of the islands
ZONES.filter(z=>!z.sky&&!z.pad).forEach(z=>{[[-1,-1],[1,-1],[1,1]].forEach((c,i)=>{const s=.8+(i*.17),t=new THREE.Group();t.add(cyl(.25*s,.3*s,1.4*s,M(0x8a6a4a),0,.7*s,0,8));t.add(mesh(new THREE.ConeGeometry(1.3*s,3*s,10),M(0x4fae6a),0,2.6*s,0));t.position.set(z.x+c[0]*(z.w/2-1.6),0,z.z+c[1]*(z.d/2-1.6));scene.add(t);});});

// ---------- flows and incidents ----------
function V(p){if(typeof p==='string'){const n=nodeById[p];return new THREE.Vector3(n.x,n.y0+1.4,n.zz);}return new THREE.Vector3(p[0],p[2]!==undefined?p[2]:1.4,p[1]);}
// long hops rise above the buildings between the two ends
function arc(pts){const out=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=a.distanceTo(b);if(d>9){const h=Math.min(16,3+d*.16);[.25,.75].forEach(k=>{const m=a.clone().lerp(b,k);m.y+=h;out.push(m);});}out.push(b);}return out;}
function buildSet(set,inc){set.forEach(f=>{f.inc=inc;f.steps.forEach(s=>{const fp=[];
 if(s.p){const pts=arc(s.p.map(V));const curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',.35);s.curve=curve;
  const m=new THREE.MeshStandardMaterial({color:f.c,roughness:.4,transparent:true,opacity:.22,emissive:f.c,emissiveIntensity:.0});
  s.tube=mesh(new THREE.TubeGeometry(curve,80,inc?.5:.42,10,false),m,0,0,0,false);s.tube.receiveShadow=false;scene.add(s.tube);
  const head=mesh(new THREE.ConeGeometry(1.1,2.6,14),m,0,0,0,false);const e=curve.getPoint(1),t=curve.getTangent(1);head.position.copy(e);head.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),t.normalize());scene.add(head);s.head=head;
  s.dots=[];for(let i=0;i<5;i++){const d=mesh(new THREE.SphereGeometry(.85,14,10),new THREE.MeshStandardMaterial({color:0xffffff,emissive:f.c,emissiveIntensity:1.1}),0,0,0,false);d.visible=false;scene.add(d);s.dots.push(d);}
  if(inc){s.tube.visible=false;s.head.visible=false;}
  pts.forEach(p=>fp.push(p));}
 (s.nodes||[]).forEach(id=>{const n=nodeById[id];fp.push(new THREE.Vector3(n.x,n.y0,n.zz));});
 const bb=new THREE.Box3().setFromPoints(fp);s.center=bb.getCenter(new THREE.Vector3());s.size=bb.getSize(new THREE.Vector3()).length();});});}
buildSet(FLOWS,false);buildSet(INCIDENTS,true);
// merge static pieces: one draw call per building and material
(function(){const ref=new Set(),seen=new Set();
 function walk(v,d){if(!v||typeof v!=='object'||seen.has(v)||d>5)return;seen.add(v);if(v.isObject3D){if(!NODES.some(n=>n.group===v)&&!ZONES.some(z=>z.group===v))ref.add(v);return;}if(Array.isArray(v)){v.forEach(x=>walk(x,d+1));return;}if(v.constructor!==Object)return;Object.values(v).forEach(x=>walk(x,d+1));}
 [NODES,FLOWS,INCIDENTS,ZONES,PLOTS].forEach(x=>walk(x,0));
 const mk=m=>{const a=m.material,g=m.geometry;return [a.type,a.color&&a.color.getHex(),a.emissive&&a.emissive.getHex(),a.emissiveIntensity,a.opacity,a.transparent,a.map&&a.map.uuid,a.side,a.depthWrite,a.roughness,a.metalness,a.flatShading,m.castShadow,m.receiveShadow,Object.keys(g.attributes).sort().join(',')].join('|');};
 function merge(root,id){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),B={};
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||ref.has(o)||!o.visible||o.morphTargetInfluences)return;let p=o.parent;while(p&&p!==root){if(ref.has(p)||!p.visible)return;p=p.parent;}(B[mk(o)]=B[mk(o)]||[]).push(o);});
  Object.values(B).forEach(L=>{if(L.length<2)return;const gs=L.map(o=>{let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));return g;});
   const names=Object.keys(gs[0].attributes),G=new THREE.BufferGeometry();
   names.forEach(a=>{const sz=gs[0].attributes[a].itemSize,n=gs.reduce((t,g)=>t+g.attributes[a].array.length,0),arr=new Float32Array(n);let off=0;gs.forEach(g=>{arr.set(g.attributes[a].array,off);off+=g.attributes[a].array.length;});G.setAttribute(a,new THREE.BufferAttribute(arr,sz));});
   G.computeBoundingSphere();G.computeBoundingBox();const m=new THREE.Mesh(G,L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=L[0].receiveShadow;m.userData.id=id;m.renderOrder=L[0].renderOrder;
   L.forEach(o=>{o.parent.remove(o);o.geometry.dispose();});gs.forEach(g=>g.dispose());root.add(m);});}
 NODES.forEach(n=>{if(n.k!=='tower')merge(n.group,n.id);});
 ZONES.forEach(z=>{if(z.group)merge(z.group,undefined);});
 const top=new THREE.Group();scene.children.slice().forEach(o=>{if(o.isMesh&&o.visible&&!ref.has(o)&&!o.userData.id&&!Array.isArray(o.material)){scene.remove(o);top.add(o);}});scene.add(top);merge(top,undefined);
})();
// ---------- interface ----------
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const link=u=>/^(https?:|[^:]*$)/i.test(u)?esc(u):'#';
const STC={open:'#d9731f',wip:'#3b6fd6',blocked:'#d1344b',done:'#1a9a5b'};
const LB={target:[S.lTarget,'#2f6fe0'],idea:[S.lIdea,'#8a4fd6']};
let cur=null,stepI=0,fly=null,mode='flow',marked=[],LAYER='now',MARKC=0xff2d2d,DIRTY=30,LASTR=0,T=0,ENV=ENVS.length?ENVS[0].id:null,CMP=null,HOLD=null,SEL=null,DIFF=[];
// ---------- environments: one at a time; a variant (`as`) stands in the place of its base node ----------
const envById={},VAR={},KIDS={};ENVS.forEach(e=>envById[e.id]=e);
NODES.forEach(n=>{if(n.as)(VAR[n.as]=VAR[n.as]||[]).push(n);if(n.of)(KIDS[n.of]=KIDS[n.of]||[]).push(n);});
const envName=e=>envById[e]?envById[e].n:e;
const replaced=(n,E)=>(VAR[n.id]||[]).some(v=>v.env.includes(E));
function exists(n,E){if(!E)return true;if(n.env&&!n.env.includes(E))return false;if(replaced(n,E))return false;
 if(n.of){const p=nodeById[n.of];if(!n.env&&replaced(p,E))return false;if(!exists(p,E))return false;}return true;}
const sure=(n,E)=>{if(!E||n.env)return true;const sn=n.seen||(n.of&&nodeById[n.of].seen)||zoneById[n.z].seen;return !sn||sn.includes(E);};
const res=(id,E)=>{const n=nodeById[id];if(!n)return null;return (VAR[id]||[]).find(v=>v.env.includes(E))||n;}; // who stands for this id on E
const SRC={open:0xd9731f,wip:0x3b6fd6,blocked:0xd1344b,done:0x1a9a5b},RANK=['done','open','wip','blocked'];
function stateOf(n,E){let best=null;BOARD.forEach(b=>{const c=b.env&&b.env[E];if(!c)return;if((b.nodes||[]).some(id=>res(id,E)===n)&&(!best||RANK.indexOf(c[0])>RANK.indexOf(best)))best=c[0];});return best;}
function diff(A,B){const out=[];if(!A||!B||A===B)return out;const occ=(s,E)=>(VAR[s.id]||[]).find(v=>v.env.includes(E))||(exists(s,E)?s:null);
 NODES.filter(n=>!n.as).forEach(s=>{const a=occ(s,A),b=occ(s,B);if(a===b)return;out.push(a&&b?{k:'d',a,b}:a?{k:'a',a}:{k:'b',b});});
 BOARD.forEach(r=>{const a=r.env&&r.env[A],b=r.env&&r.env[B];if((a&&a[0])!==(b&&b[0]))out.push({k:'s',r,ca:a,cb:b});});return out;}
const PALE=new THREE.Color(0xdde4ec);
function mats(n,fn){n.group.traverse(o=>{(o.material?(Array.isArray(o.material)?o.material:[o.material]):[]).forEach(fn);});}
// one place decides how a building looks: wireframe (planned), ghost (retiring, or only on the compared environment), pale (not confirmed here)
function look(n){const dg=n.degraded,fd=n.faded,pl=n.pale;
 mats(n,m=>{const u=m.userData;if(u.o0===undefined){u.o0=m.opacity;u.t0=m.transparent;u.w0=!!m.wireframe;u.c0=m.color?m.color.getHex():null;}
  m.transparent=fd||u.t0;m.opacity=fd?.22:dg?.3:u.o0;if('wireframe' in m)m.wireframe=dg?true:u.w0;
  if(m.color){m.color.setHex(u.c0);if(pl)m.color.lerp(PALE,m.map?.35:.62);}m.needsUpdate=true;});
 n.sign.material.color.setHex(fd?0xffb3b3:0xffffff);n.sign.material.opacity=dg?.72:pl?.7:1;}
function vis(){DIFF=diff(ENV,CMP);const df=new Map();DIFF.forEach(d=>{if(d.a)df.set(d.a,d.k);if(d.b&&d.k==='b')df.set(d.b,'b');});
 NODES.forEach(n=>{const dg=n.layer==='target'&&LAYER==='now',lh=!!n.layer&&n.layer!==LAYER&&!dg,on=exists(n,ENV),ghost=!on&&df.get(n)==='b';
  n.hidden=lh||(!on&&!ghost);n.group.visible=!n.hidden;n.ghost=ghost;n.degraded=dg;n.faded=ghost||(!!n.gone&&LAYER==='target');n.pale=on&&!sure(n,ENV);look(n);
  const k=df.get(n),st=on&&ENV?stateOf(n,ENV):null;n.sring.visible=!n.hidden&&!!(k||st);if(k)n.sring.material.color.setHex(k==='d'?0xe0409a:k==='a'?0x0b7a75:0xd1344b);else if(st)n.sring.material.color.setHex(SRC[st]);});
 if(renderer)renderer.shadowMap.needsUpdate=true;wake();}
const SETS={flow:FLOWS,inc:INCIDENTS},flowsEl=$('flows'),zonesEl=$('zones'),cardEl=$('card');
const wake=()=>{DIRTY=Math.max(DIRTY,20);};
const ticket=t=>{const u=META.issueUrl?META.issueUrl.replace('{id}',encodeURIComponent(t)):'';return u?'<a href="'+link(u)+'" target="_blank" rel="noopener">'+esc(t)+'</a>':esc(t);};
flowsEl.innerHTML='<div class="seg"><button id="mF"></button><button id="mI"></button></div><span id="chips" style="display:contents"></span>';$('mF').textContent=S.flows;$('mI').textContent=S.inc;
if(BOARD.length){const b=chip(S.status);b.id='mB';b.onclick=()=>{setFlow(null);showBoard();};flowsEl.insertBefore(b,$('chips'));}
if(!INCIDENTS.length)$('mI').style.display='none';
['now','target','idea'].forEach(l=>{if(l!=='now'&&!NODES.concat(FLOWS).some(n=>n.layer===l||(l==='target'&&n.gone)))return;const b=document.createElement('button');b.dataset.l=l;b.textContent=S[l];b.onclick=()=>setLayer(l);$('layers').appendChild(b);});
function chip(text,on,color){const b=document.createElement('button');b.className='chip'+(on?' on':'');if(color!==undefined){const i=document.createElement('i');i.style.background=hex(color);b.appendChild(i);}b.appendChild(document.createTextNode(text));return b;}
function chips(){const c=$('chips');c.innerHTML='';SETS[mode].filter(f=>!f.layer||f.layer===LAYER).forEach(f=>{const b=chip(f.n,cur===f,f.c);b.onclick=()=>setFlow(cur===f?null:f);c.appendChild(b);f.btn=b;});
 $('mF').classList.toggle('on',mode==='flow');$('mI').classList.toggle('on',mode==='inc');layout();}
function layout(){const b=Math.round($('top').getBoundingClientRect().bottom+8)+'px';zonesEl.style.top=b;cardEl.style.top=innerWidth>820?b:'';}
function setMode(m){mode=m;setFlow(null);chips();}
$('mF').onclick=()=>setMode('flow');$('mI').onclick=()=>setMode('inc');
function setLayer(L){LAYER=L;document.querySelectorAll('#layers button').forEach(b=>b.classList.toggle('on',b.dataset.l===L));
 vis();if(cur&&cur.layer&&cur.layer!==L)setFlow(null);chips();paint();}
function setEnv(E,C){if(!envById[E])return;ENV=E;CMP=C!==undefined?(envById[C]&&C!==E?C:null):(CMP===E?null:CMP);
 document.querySelectorAll('#envs button').forEach(b=>b.classList.toggle('on',b.dataset.e===E));const sel=$('cmp');if(sel){sel.value=CMP||'';[...sel.options].forEach(o=>o.disabled=o.value===E);}
 $('envnote').textContent=envById[E].note||'';vis();paint();layout();if(CMP)showDiff();}
if(ENVS.length){const el=$('envs');el.style.display='';let grp;ENVS.forEach(e=>{if(e.g&&e.g!==grp){grp=e.g;const s=document.createElement('span');s.className='g';s.textContent=grp;el.appendChild(s);}
  const b=document.createElement('button');b.dataset.e=e.id;b.textContent=e.n;b.onclick=()=>{HOLD=null;setEnv(e.id);};el.appendChild(b);});
 if(ENVS.length>1){const l=document.createElement('label');l.textContent=S.cmp+' ';const sel=document.createElement('select');sel.id='cmp';sel.innerHTML='<option value="">'+esc(S.none)+'</option>'+ENVS.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.n)+'</option>').join('');
  sel.onchange=()=>{HOLD=null;setEnv(ENV,sel.value||null);if(!sel.value)card(null);};l.appendChild(sel);el.appendChild(l);}
 const nt=document.createElement('div');nt.id='envnote';el.appendChild(nt);}
const nlink=n=>'<a href="#" data-node="'+esc(n.id)+'">'+esc(n.n)+'</a>';
function showDiff(){SEL=null;const A=envName(ENV),B=envName(CMP),li=(c,h)=>'<li><i style="background:'+c+'"></i>'+h+'</li>',dot=c=>c?'<b style="color:'+hex(SRC[c[0]])+'">'+esc(S[c[0]])+'</b> '+esc(c[1]||''):'<span>'+S.noWord+'</span>';
 const of=k=>DIFF.filter(d=>d.k===k);
 show('<div class="hd"><div><h2>'+S.diff+'</h2><div class="what">'+esc(A)+' ↔ '+esc(B)+'</div></div></div>'+(DIFF.length?'':'<p>'+S.noDiff+'</p>')
  +list(S.dDiff,of('d').map(d=>li('#e0409a',nlink(d.a)+'<span>'+esc(B)+': '+esc(d.b.n)+(d.b.s?' · '+esc(d.b.s):'')+'</span>')))
  +list(S.dOnly.replace('{e}',esc(A)),of('a').map(d=>li('#0b7a75',nlink(d.a)+'<span>'+esc(d.a.s)+'</span>')))
  +list(S.dOnly.replace('{e}',esc(B)),of('b').map(d=>li('#d1344b',nlink(d.b)+'<span>'+esc(d.b.s)+'</span>')))
  +list(S.dState,of('s').map(d=>li('#9aa6b6','<div><b>'+esc(d.r.n)+'</b><br>'+esc(A)+': '+dot(d.ca)+'<br>'+esc(B)+': '+dot(d.cb)+'</div>'))));}
function showBoard(row,E){SEL=null;const r=row&&BOARD.find(b=>b.id===row);if(r&&envById[E]){setEnv(E,null);HOLD=(r.nodes||[]).map(id=>res(id,E).id);paint();
   const pts=HOLD.map(i=>nodeById[i]).filter(n=>!n.hidden);if(pts.length){const bb=new THREE.Box3().setFromPoints(pts.map(n=>new THREE.Vector3(n.x,n.y0,n.zz))),c=bb.getCenter(new THREE.Vector3()),q=Math.max(52,bb.getSize(new THREE.Vector3()).length()*1.3);flyTo(c,c.clone().add(new THREE.Vector3(q*.12,q*.72+6,q*.9+8)));}}
 const c=r&&r.env&&r.env[E];
 show('<div class="hd"><div><h2>'+S.status+'</h2><div class="what">'+(r?esc(r.n)+' · '+esc(envName(E)):'')+'</div></div></div>'+(r?'<p>'+(c?'<b style="color:'+hex(SRC[c[0]])+'">'+esc(S[c[0]])+'</b> '+esc(c[1]||''):S.noWord)+'</p>':'')
  +'<table class="board"><tr><th></th>'+ENVS.map(e=>'<th>'+esc(e.n)+'</th>').join('')+'</tr>'+BOARD.map(b=>'<tr><td>'+esc(b.n)+(b.tk?'<br>'+[].concat(b.tk).map(ticket).join(' '):'')+'</td>'
   +ENVS.map(e=>{const v=b.env&&b.env[e.id];return '<td><a href="#" data-cell="'+esc(b.id)+'|'+esc(e.id)+'" class="cell'+(r===b&&e.id===E?' on':'')+'" title="'+esc(v?S[v[0]]+(v[1]?': '+v[1]:''):S.noWord)+'" style="background:'+(v?hex(SRC[v[0]]):'#e3e8ef')+'"></a></td>';}).join('')+'</tr>').join('')+'</table>'
  +'<div class="keys">'+['done','wip','open','blocked'].map(k=>'<span><i style="background:'+hex(SRC[k])+'"></i>'+S[k]+'</span>').join('')+'</div>');
 cardEl.querySelectorAll('a[data-cell]').forEach(a=>a.onclick=e=>{e.preventDefault();const p=a.dataset.cell.split('|');showBoard(p[0],p[1]);});}
function flyTo(t,p){fly={t0:performance.now(),ft:controls.target.clone(),fp:camera.position.clone(),tt:t.clone(),tp:p.clone()};}
function zoneCam(z){const t=new THREE.Vector3(z.x,z.y||0,z.z),r=Math.max(z.w,z.d);return [t,t.clone().add(new THREE.Vector3(r*.15,r*.95+14,r*1.05+16))];}
{const h=document.createElement('span');h.className='h';h.textContent=S.districts;zonesEl.appendChild(h);const all=chip(S.home);all.onclick=()=>{setFlow(null);card(null);flyTo(HOME_T,homeP());};zonesEl.appendChild(all);
 ZONES.forEach(z=>{const b=chip(z.bn);b.onclick=()=>goZone(z);zonesEl.appendChild(b);});}
function setFlow(f){cur=f;stepI=0;SETS[mode].forEach(x=>{if(x.btn)x.btn.classList.toggle('on',x===f);});$('step').style.display=f?'flex':'none';$('hint').style.display=f?'none':'';if(f)showStep();else paint();wake();}
function openSet(m,f,step){mode=m;cur=null;if(f.layer)setLayer(f.layer);setFlow(f);if(step){stepI=Math.max(0,Math.min(f.steps.length-1,step-1));showStep();}chips();}
function setMarks(ids){marked.forEach(n=>{n.mark=false;n.ring.visible=false;em(n);});marked=(ids||[]).map(i=>res(i,ENV)).filter(n=>n&&!n.hidden);marked.forEach(n=>{n.mark=true;n.ring.visible=true;n.ring.material.color.setHex(MARKC);});}
// overview: each flow is one faint piece while no flow is selected
FLOWS.forEach(f=>{const gs=[];f.steps.forEach(s=>{[s.tube,s.head].forEach(o=>{if(!o)return;o.updateMatrixWorld(true);const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());['uv','uv2'].forEach(a=>g.deleteAttribute(a));g.applyMatrix4(o.matrixWorld);gs.push(g);});});
 if(!gs.length)return;const G=new THREE.BufferGeometry();['position','normal'].forEach(a=>{const n=gs.reduce((t,g)=>t+g.attributes[a].array.length,0),arr=new Float32Array(n);let off=0;gs.forEach(g=>{arr.set(g.attributes[a].array,off);off+=g.attributes[a].array.length;});G.setAttribute(a,new THREE.BufferAttribute(arr,3));});
 gs.forEach(g=>g.dispose());G.computeBoundingSphere();const m=new THREE.Mesh(G,new THREE.MeshStandardMaterial({color:f.c,roughness:.4,transparent:true,opacity:.22,emissive:f.c,emissiveIntensity:0}));m.castShadow=false;m.receiveShadow=false;m.visible=false;scene.add(m);f.ov=m;});
function paint(){[FLOWS,INCIDENTS].forEach(set=>set.forEach(f=>f.steps.forEach((s,i)=>{if(!s.tube)return;const on=cur===f,act=on&&i===stepI;
 s.tube.material.opacity=act?1:.4;s.tube.material.emissiveIntensity=act?.55:0;s.tube.visible=s.head.visible=on;s.dots.forEach(d=>d.visible=act);})));
 FLOWS.forEach(f=>{if(f.ov)f.ov.visible=!cur&&(!f.layer||f.layer===LAYER);});
 MARKC=cur&&!cur.inc?cur.c:HOLD?0x17202e:0xff2d2d;setMarks(cur?cur.steps[stepI].nodes:HOLD);}
function showStep(){const s=cur.steps[stepI];HOLD=null;if(s.env&&s.env!==ENV)setEnv(s.env,null);$('sn').textContent=(stepI+1)+' / '+cur.steps.length;$('sn').style.background=hex(cur.c);$('st').textContent=s.t;
 {const sub=s.sub||(cur.inc?cur.lesson||'':'');$('ss').innerHTML=(s.env?'<b>'+esc(envName(s.env))+'</b>'+(sub?' · ':''):'')+esc(sub)+(cur.tk||[]).map(t=>' · '+ticket(t)).join('');}
 paint();const r=Math.max(52,s.size*1.3);flyTo(s.center,s.center.clone().add(new THREE.Vector3(r*.12,r*.72+6,r*.9+8)));wake();}
function move(d){if(!cur)return;stepI=(stepI+d+cur.steps.length)%cur.steps.length;showStep();}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);$('stop').onclick=()=>setFlow(null);$('stop').setAttribute('aria-label',S.close);
addEventListener('keydown',e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);if(e.key==='Escape'){HOLD=null;setFlow(null);card(null);}});
const row=(k,v)=>v?'<dt>'+k+'</dt><dd>'+v+'</dd>':'';
const list=(h,items)=>items.length?'<h3>'+h+'</h3><ul>'+items.join('')+'</ul>':'';
function show(html){cardEl.innerHTML='<button class="x" aria-label="'+S.close+'">×</button>'+html;cardEl.style.display='block';cardEl.scrollTop=0;cardEl.querySelector('.x').onclick=()=>card(null);
 const on=(a,fn)=>cardEl.querySelectorAll('a[data-'+a+']').forEach(el=>el.onclick=e=>{e.preventDefault();fn(el.dataset[a]);});
 on('node',i=>go(nodeById[i]));on('zone',i=>goZone(zoneById[i]));on('flow',i=>openSet('flow',FLOWS.find(f=>f.id===i)));on('inc',i=>openSet('inc',INCIDENTS.find(f=>f.id===i)));}
const passes=(f,n)=>f.steps.some(s=>(s.nodes||[]).includes(n.id)||(s.p||[]).includes(n.id)||(n.as&&(!s.env||n.env.includes(s.env))&&((s.nodes||[]).includes(n.as)||(s.p||[]).includes(n.as))));
function card(n){SEL=n;if(!n){cardEl.style.display='none';return;}const z=zoneById[n.z];const base=n.as&&nodeById[n.as],kids=(KIDS[n.id]||[]).filter(k=>!k.hidden);
 show((n.ghost?'<span class="badge" style="background:#d1344b">'+S.onlyThere.replace('{e}',esc(envName(CMP)))+'</span> ':n.pale?'<span class="badge" style="background:#8a96a8">'+S.unsure+'</span> ':'')
  +(n.layer?'<span class="badge" style="background:'+LB[n.layer][1]+'">'+LB[n.layer][0]+'</span>':n.gone?'<span class="badge" style="background:#d1344b">'+S.lGone+'</span>':'')
  +'<div class="hd"><canvas width="112" height="112"></canvas><div><h2>'+esc(n.n)+'</h2><div class="what">'+esc(n.s)+'</div></div></div><p>'+esc(n.what||'')+'</p><dl>'
  +row(S.of,n.of?nlink(nodeById[n.of]):'')+row(S.where,'<a href="#" data-zone="'+esc(z.id)+'">'+esc(z.bn)+'</a><br><span class="what">'+esc(z.s)+'</span>')
  +row(S.onEnv,n.env?n.env.map(e=>esc(envName(e))).join(' · '):'')+row(S.sameAs,base?esc(base.n)+' ('+ENVS.filter(e=>exists(base,e.id)).map(e=>esc(e.n)).join(' · ')+')':'')
  +(n.tech||[]).map(t=>row(S.name,'<code>'+esc(t[0])+'</code> '+esc(t[1]||''))).join('')+row(S.own,esc(n.own||''))+row(S.ops,esc(n.ops||''))+row(S.src,n.src?'<code>'+esc(n.src)+'</code>':'')+'</dl>'
  +list(S.has,kids.map(k=>'<li>'+nlink(k)+'<span>'+esc(k.s)+'</span></li>'))
  +list(S.incHere,INCIDENTS.filter(i=>passes(i,n)).map(i=>'<li><i style="background:'+hex(i.c)+'"></i><a href="#" data-inc="'+esc(i.id)+'">'+esc(i.n)+'</a></li>'))
  +list(S.flowsHere,FLOWS.filter(f=>passes(f,n)).map(f=>'<li><i style="background:'+hex(f.c)+'"></i><a href="#" data-flow="'+esc(f.id)+'">'+esc(f.n)+'</a></li>'))
  +list(S.tickets,(n.tk||[]).map(t=>'<li><i style="background:'+(STC[t[2]]||'#9aa6b6')+'"></i>'+ticket(t[0])+'<span>'+esc(t[1]||'')+'</span></li>'))
  +(n.doc?'<a class="more" href="'+link(n.doc)+'" target="_blank" rel="noopener">'+S.more+' →</a>':''));
 drawIcon(cardEl.querySelector('canvas').getContext('2d'),n.ic,8,8,96);}
function zcard(z){SEL=null;show('<div class="hd"><div><h2>'+esc(z.bn)+'</h2><div class="what">'+esc(z.t)+'</div></div></div><p>'+esc(z.what||'')+'</p><dl>'+row(S.name,z.s?'<code>'+esc(z.s)+'</code>':'')+row(S.own,esc(z.own||''))
  +row(S.part,z.in?'<a href="#" data-zone="'+esc(z.in)+'">'+esc(zoneById[z.in].bn)+'</a>':'')+'</dl>'
  +list(S.inside,ZONES.filter(c=>c.in===z.id).map(c=>'<li><a href="#" data-zone="'+esc(c.id)+'">'+esc(c.bn)+'</a><span>'+esc(c.s)+'</span></li>').concat(NODES.filter(n=>n.z===z.id&&!n.hidden&&!n.of).map(n=>'<li><a href="#" data-node="'+esc(n.id)+'">'+esc(n.n)+'</a><span>'+esc(n.s)+'</span></li>'))));}
function go(n){card(n);const t=new THREE.Vector3(n.x,n.y0+3,n.zz);flyTo(t,t.clone().add(n.of?new THREE.Vector3(2,12,15):n.sw<17?new THREE.Vector3(4,22,28):new THREE.Vector3(6,34,44)));wake();}
function goZone(z){const c=zoneCam(z);flyTo(c[0],c[1]);zcard(z);wake();}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),gp=new THREE.Vector3();let hov=null,down=null;
function aim(e){mouse.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(mouse,camera);}
function hit(e){aim(e);for(const h of ray.intersectObjects(pick,true)){const n=nodeById[h.object.userData.id];if(n&&!n.hidden&&h.object.visible)return n;}return null;}
function zoneAt(e){aim(e);let best=null;ZONES.forEach(z=>{ground.constant=-(z.y||0);if(ray.ray.intersectPlane(ground,gp)&&Math.abs(gp.x-z.x)<z.w/2&&Math.abs(gp.z-z.z)<z.d/2&&(!best||(z.y||0)>(best.y||0)||((z.y||0)===(best.y||0)&&z.w*z.d<best.w*best.d)))best=z;});return best;}
function em(n,pulse){if(!n)return;const col=n.mark?MARKC:(n.hov?0xffd27a:null),it=n.mark?(pulse!==undefined?pulse:.5):.35;
 n.group.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if(!m.emissive)return;if(m.userData.e0===undefined){m.userData.e0=m.emissive.getHex();m.userData.i0=m.emissiveIntensity;}
  if(col!==null){m.emissive.setHex(col);m.emissiveIntensity=it;}else{m.emissive.setHex(m.userData.e0);m.emissiveIntensity=m.userData.i0;}});});}
canvas.addEventListener('pointermove',e=>{const n=hit(e);if(n!==hov){if(hov){hov.hov=false;em(hov);}hov=n;if(hov){hov.hov=true;em(hov);}canvas.style.cursor=n?'pointer':'grab';}});
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];fly=null;});
canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const n=hit(e);if(n){if(cur)card(n);else go(n);return;}const z=!cur&&zoneAt(e);if(z)zcard(z);else card(null);});
addEventListener('resize',()=>{layout();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(renderer)renderer.setSize(innerWidth,innerHeight);});
['pointermove','pointerdown','pointerup','wheel','keydown','resize'].forEach(e=>addEventListener(e,wake,{passive:true}));controls.addEventListener('change',wake);
const clock=new THREE.Clock();
function tick(){T+=Math.min(clock.getDelta(),.05);
 if(fly){const k=Math.min(1,(performance.now()-fly.t0)/900),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;controls.target.lerpVectors(fly.ft,fly.tt,e);camera.position.lerpVectors(fly.fp,fly.tp,e);if(k>=1)fly=null;}
 if(cur){const s=cur.steps[stepI];if(s.dots)s.dots.forEach((d,i)=>d.position.copy(s.curve.getPoint((T*.22+i/s.dots.length)%1)));}
 marked.forEach(n=>{em(n,.35+.3*Math.sin(T*5));const k=1+.12*Math.sin(T*5);n.ring.scale.set(k,k,1);});
 NODES.forEach(n=>{const d=camera.position.distanceTo(n.sign.position);n.sign.visible=!n.hidden&&(!n.of||d<62||!!n.hov||!!n.mark||(!!SEL&&(SEL===n||SEL.id===n.of||SEL.of===n.of)));const k=Math.max(.42,Math.min(1.15,d/115))*(n.hov?1.12:1)*n.sw;n.sign.scale.set(k,k*250/820,1);});
 controls.update();const now=performance.now();
 if(renderer&&(fly||cur||DIRTY>0||now-LASTR>500)){renderer.render(scene,camera);LASTR=now;if(DIRTY>0)DIRTY--;}
 requestAnimationFrame(tick);}
// ---------- URL: ?layer= &env= &cmp= &zone= &flow= | &inc= &step= &node= &board=row,env ----------
const q=new URLSearchParams(location.search);
setLayer(['target','idea'].includes(q.get('layer'))?q.get('layer'):'now');
if(ENV)setEnv(envById[q.get('env')]?q.get('env'):envById[META.env]?META.env:ENV,q.get('cmp'));
if(zoneById[q.get('zone')])goZone(zoneById[q.get('zone')]);
{const f=FLOWS.find(x=>x.id===q.get('flow')),i=INCIDENTS.find(x=>x.id===q.get('inc')),st=+(q.get('step')||1);if(i)openSet('inc',i,st);else if(f)openSet('flow',f,st);}
if(q.get('board')!==null&&BOARD.length){const p=q.get('board').split(',');showBoard(p[0],p[1]);}
if(nodeById[q.get('node')]){const n=nodeById[q.get('node')];if(cur)card(n);else go(n);}
if(fly){controls.target.copy(fly.tt);camera.position.copy(fly.tp);fly=null;}
tick();console.log('CITY-OK '+ZONES.length+' zones, '+NODES.length+' nodes, '+FLOWS.length+' flows, '+INCIDENTS.length+' incidents'+(ENVS.length?', '+ENVS.length+' environments':''));
