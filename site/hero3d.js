/* Scène 3D de l'accueil : le « 3 vivant » en volume.
   Le 3 se transforme en joueur, le joueur frappe une balle qui part vers l'écran, puis redevient le 3.
   Chargé seulement si WebGL marche ; sinon l'image SVG reste. Calme si l'animation est coupée
   ou si l'appareil demande moins de mouvement. */
import * as THREE from './vendor/three.module.min.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

const host = document.getElementById('scene');
const VVd = window.VV3 || null;
const verOk=()=>['vivant','spa','sport'].includes(document.documentElement.dataset.ver||'vivant');
if (host && VVd && webgl()) start();

function webgl(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}

function start(){
 const {TF,T3,ease}=VVd;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||null;

 /* ---------- rendu ---------- */
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.NeutralToneMapping;
 renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const cv=renderer.domElement;cv.className='s3d';cv.setAttribute('aria-hidden','true');

 const scene=new THREE.Scene();
 const pm=new THREE.PMREMGenerator(renderer);
 scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
 scene.environmentIntensity=0.55;

 const camera=new THREE.PerspectiveCamera(28,1,0.1,200);
 const target=new THREE.Vector3(0.45,5.2,0);

 /* lumières : clé chaude en haut à gauche, contre-jour turquoise, ciel doux */
 const hemi=new THREE.HemisphereLight(0xffffff,0x10262e,0.55);scene.add(hemi);
 const key=new THREE.DirectionalLight(0xfff2e2,2.6);key.position.set(-7,16,11);key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);key.shadow.radius=6;key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;
 Object.assign(key.shadow.camera,{left:-12,right:12,top:14,bottom:-6,near:1,far:50});scene.add(key);
 const rim=new THREE.DirectionalLight(0x5fb3b0,2.2);rim.position.set(9,9,-10);scene.add(rim);
 const fill=new THREE.PointLight(0xe8793f,18,30,2);fill.position.set(6,2.5,6);scene.add(fill);

 /* matières de marque */
 const mBody=new THREE.MeshPhysicalMaterial({roughness:0.45,clearcoat:0.35,clearcoatRoughness:0.3});
 const mAcc=new THREE.MeshPhysicalMaterial({roughness:0.26,clearcoat:1,clearcoatRoughness:0.12});
 const mSup=new THREE.MeshPhysicalMaterial({roughness:0.18,clearcoat:1,clearcoatRoughness:0.08});
 const mBall=new THREE.MeshPhysicalMaterial({roughness:0.5,emissiveIntensity:0.6});
 const mFloor=new THREE.MeshStandardMaterial({roughness:0.82,metalness:0});

 /* sol : un terrain de padel en perspective, qui se fond dans le fond */
 let floorTex=null;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(64,64),mFloor);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);

 /* ---------- le 3 vivant en volume ---------- */
 const U=100,X0=200,Y0=871;          // 1 unité = 100 px du dessin ; le pied touche le sol
 const P=(p,z=0)=>new THREE.Vector3((p[0]-X0)/U,(Y0-p[1])/U,z);
 const R=0.52,R0=0.08,NS=96,RAD=28;

 const fig=new THREE.Group();scene.add(fig);
 const swing=new THREE.Group();fig.add(swing);   // l'élan tourne autour de l'épaule pendant la frappe
 const lean=fig;
 const body=tube(mBody),leg=tube(mBody),arc=tube(mAcc,true);
 fig.add(body.mesh,leg.mesh);swing.add(arc.mesh);
 const cap=(m,r)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),m);s.scale.setScalar(r);s.castShadow=true;return s};
 const bA=cap(mBody,R),bB=cap(mBody,R),lA=cap(mBody,R),lB=cap(mBody,R),tA=cap(mAcc,R0),tE=cap(mAcc,R);
 fig.add(bA,bB,lA,lB);swing.add(tA,tE);
 const head=cap(mSup,0.82);head.position.copy(P([250,-136],0.05));fig.add(head);

 /* balle et sa traînée */
 const ball=cap(mBall,0.4);scene.add(ball);
 const trail=[];for(let i=0;i<26;i++){const g=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));g.visible=false;scene.add(g);trail.push(g)}
 /* halo turquoise au fond, pour la profondeur */
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),transparent:true,depthWrite:false,opacity:0.32}));glow.position.set(9,13,-26);glow.scale.setScalar(26);scene.add(glow);

 /* tube à rayon variable, recalculé à chaque image (même logique que le dessin 2D) */
 function tube(mat,taper){
  const g=new THREE.BufferGeometry(),n=(NS+1)*(RAD+1);
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const idx=[];for(let i=0;i<NS;i++)for(let j=0;j<RAD;j++){const a=i*(RAD+1)+j,b=a+RAD+1;idx.push(a,a+1,b,b,a+1,b+1)}
  g.setIndex(idx);
  const mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
  return {mesh,taper,set(pts,scale=1){
   const c=new THREE.CatmullRomCurve3(pts.map(p=>P(p)),false,'centripetal'),q=c.getSpacedPoints(NS);
   const pos=g.attributes.position.array,nor=g.attributes.normal.array;
   for(let i=0;i<=NS;i++){const a=q[Math.max(i-1,0)],b=q[Math.min(i+1,NS)];let tx=b.x-a.x,ty=b.y-a.y;const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    const t=i/NS,r=(taper?R0+(R-R0)*(t*t*(3-2*t)):R)*scale;
    for(let j=0;j<=RAD;j++){const th=j/RAD*Math.PI*2,cs=Math.cos(th),sn=Math.sin(th),nx=-ty*cs,ny=tx*cs,nz=sn,k=(i*(RAD+1)+j)*3;
     pos[k]=q[i].x+nx*r;pos[k+1]=q[i].y+ny*r;pos[k+2]=q[i].z+nz*r;nor[k]=nx;nor[k+1]=ny;nor[k+2]=nz}}
   g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;
   return [q[0],q[NS]];
  }};
 }

 const lerp=(A,B,e)=>A.map((p,i)=>[p[0]+(B[i][0]-p[0])*e,p[1]+(B[i][1]-p[1])*e]);
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const ss=u=>{u=clamp(u);return u*u*(3-2*u)};
 const eo=u=>{u=clamp(u);return 1-Math.pow(1-u,4)};
 const pivot=P([205,60]);

 /* pose : m = 1 le 3, 0 le joueur ; sw = rotation de l'élan (radians) */
 function pose(m,sw){
  const e=ease(clamp(m));
  const [b0,b1]=body.set(lerp(TF.b,T3.b,e));bA.position.copy(b0);bB.position.copy(b1);
  const lo=1-ss((e-.06)/.2);
  const [l0,l1]=leg.set(lerp(TF.l,T3.l,e),Math.max(lo,0.001));lA.position.copy(l0);lB.position.copy(l1);lA.scale.setScalar(R*lo);lB.scale.setScalar(R*lo);leg.mesh.visible=lA.visible=lB.visible=lo>0.01;
  const [t0,t1]=arc.set(lerp(TF.t,T3.t,e));tA.position.copy(t0);tE.position.copy(t1);
  swing.position.copy(pivot);
  arc.mesh.position.copy(pivot).negate();tA.position.sub(pivot);tE.position.sub(pivot);
  swing.rotation.z=-sw;
 }

 /* ---------- couleurs depuis la palette du site ---------- */
 function colors(){
  const ink=css('--ink')||'#10262E',acc=css('--acc')||'#E8793F',sup=css('--sup')||'#5FB3B0',paper=css('--paper')||'#F5F0E6';
  scene.background=new THREE.Color(ink);scene.fog=new THREE.Fog(new THREE.Color(ink),26,58);
  mBody.color.set(paper);mAcc.color.set(acc);mSup.color.set(sup);
  mBall.color.set(paper);mBall.emissive.set(paper);
  floorTex?.dispose();floorTex=courtTexture('#'+new THREE.Color(ink).lerp(new THREE.Color(sup),0.1).getHexString(),paper);
  floorTex.anisotropy=renderer.capabilities.getMaxAnisotropy();mFloor.map=floorTex;mFloor.color.set('#ffffff');mFloor.needsUpdate=true;
  trail.forEach(g=>g.material.color.set(acc));glow.material.color.set(sup);rim.color.set(sup);fill.color.set(acc);
 }

 /* ---------- temps : intro, puis cycle de 6,4 s ---------- */
 const CY=6400;
 let t0=performance.now(),last=t0,run=false,visible=true,mounted=false,first=true;
 const ptr={x:0,y:0,tx:0,ty:0};
 addEventListener('pointermove',ev=>{const r=host.getBoundingClientRect();ptr.tx=clamp(((ev.clientX-r.left)/r.width)*2-1,-1.4,1.4);ptr.ty=clamp(((ev.clientY-r.top)/r.height)*2-1,-1.4,1.4)},{passive:true});

 function moving(){return !!window.vvOn&&!reduce.matches&&visible&&!document.hidden&&mounted}

 function frame(now){
  if(first)t0=now;
  const dt=Math.min(now-last,50);last=now;
  const anim=moving(),T=now-t0;
  const intro=anim?eo(T/1800):1;
  /* cycle */
  let m=1,sw=0,bp=null,cNow=0;
  if(anim&&T>1400){const c=(T-1400)%CY;
   if(c<2200)m=1;else if(c<3100)m=1-(c-2200)/900;else if(c<4700)m=0;else if(c<5600)m=(c-4700)/900;else m=1;
   /* frappe pendant la pose du joueur */
   if(c>=3100&&c<4700){const k=c-3100;
    if(k<650)sw=-0.5*ss(k/650);else if(k<820)sw=-0.5+0.85*eo((k-650)/170);else sw=0.35*(1-ss((k-820)/780));}
   /* balle : arrive du fond, rebondit, frappée vers la caméra */
   bp=ballAt(c);cNow=c;
  }
  pose(m,sw);
  /* le corps accompagne la frappe */
  lean.rotation.z=sw*0.06;lean.rotation.y=sw*0.12;
  /* intro : les pièces s'assemblent */
  const k=1-intro;
  fig.position.set(0,k*0.6,0);
  head.position.copy(P([250,-136],0.05)).add(new THREE.Vector3(k*-2.5,k*3,k*2));
  swing.position.add(new THREE.Vector3(k*3.5,k*1.5,-k*3));swing.rotation.z+=k*1.2;
  body.mesh.position.set(0,0,k*-1.5);
  /* respiration douce */
  if(anim)fig.position.y+=Math.sin(T*0.0016)*0.05;
  /* caméra : flotte lentement et suit la souris */
  ptr.x+=(ptr.tx-ptr.x)*Math.min(dt*0.004,1);ptr.y+=(ptr.ty-ptr.y)*Math.min(dt*0.004,1);
  const yaw=(anim?Math.sin(T*0.00022)*0.32:0.18)+ptr.x*0.22,pitch=0.16+ptr.y*0.06,dist=29+k*16;
  camera.position.set(target.x+Math.sin(yaw)*Math.cos(pitch)*dist,target.y+Math.sin(pitch)*dist+k*6,Math.cos(yaw)*Math.cos(pitch)*dist);
  camera.lookAt(target);
  /* balle et traînée */
  if(bp){ball.visible=true;ball.position.copy(bp.p);ball.scale.setScalar(0.4)}else ball.visible=false;
  /* traînée calculée sur la trajectoire elle-même : lisse quelle que soit la cadence */
  trail.forEach((g,i)=>{const h=bp&&bp.fast?ballAt(cNow-(i+1)*9):null;g.visible=!!(h&&h.fast);if(g.visible){g.position.copy(h.p);const f=1-i/trail.length;g.scale.setScalar(0.36*f);g.material.opacity=0.4*f}});
  renderer.render(scene,camera);
  if(first){first=false;host.classList.add('is3d')}
  if(anim||intro<1)requestAnimationFrame(frame);else run=false;
 }

 /* trajectoire de la balle sur le cycle (ms) */
 const hitPt=()=>tE.getWorldPosition(new THREE.Vector3());
 function ballAt(c){
  const tIn=2700,tBounce=3500,tHit=3850,tOut=4700;
  if(c<tIn||c>tOut)return null;
  if(c<tBounce){const u=(c-tIn)/(tBounce-tIn);   // arrive du fond, en cloche
   return {p:new THREE.Vector3(8-3*u,0.3+(1-u)*3.5+Math.sin(Math.PI*u)*3,-34+30*u),fast:false}}
  if(c<tHit){const u=(c-tBounce)/(tHit-tBounce),h=hitPt();   // rebond, monte vers la raquette
   const a=new THREE.Vector3(5,0.3,-4);return {p:a.lerp(h,u).add(new THREE.Vector3(0,Math.sin(Math.PI*u)*1.2,0)),fast:false}}
  const u=(c-tHit)/(tOut-tHit),h=hitPt(),e=eo(u);              // frappée : file vers la caméra
  const p=new THREE.Vector3(h.x+e*9,h.y+e*3.5+Math.sin(Math.PI*e)*1.5,h.z+e*24);return {p,fast:true};
 }

 function kick(){if(!run&&mounted){run=true;last=performance.now();requestAnimationFrame(frame)}}
 function size(){const r=host.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;
  /* sur un cadre étroit, on recule pour garder tout le 3 */
  camera.fov=camera.aspect<1?36:28;camera.updateProjectionMatrix();kick();if(!run)requestAnimationFrame(frame)}
 function mount(){
  const want=verOk();
  if(!want){cv.remove();host.classList.remove('is3d');mounted=false;return}
  if(cv.parentNode!==host)host.appendChild(cv);
  mounted=true;colors();size();kick();
 }
 new ResizeObserver(size).observe(host);
 new IntersectionObserver(es=>{visible=es[0].isIntersecting;kick()}).observe(host);
 document.addEventListener('visibilitychange',kick);
 reduce.addEventListener?.('change',kick);
 addEventListener('scenechange',mount);
 addEventListener('animchange',()=>{if(window.vvOn)t0=performance.now()-1800;kick()});
 mount();
}

/* halo doux */
function glowTexture(){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}

/* texture du sol : lignes d'un terrain de padel (10 × 20 m) */
function courtTexture(base,line){
 const S=2048,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
 x.fillStyle=base;x.fillRect(0,0,S,S);
 const u=S/64,cx=S/2,cy=S/2;          // 1 unité = 1 case ; terrain 20 × 40 unités
 x.strokeStyle='rgba(16,38,46,.0)';
 x.save();x.translate(cx,cy+4*u);
 x.strokeStyle='rgba(255,255,255,1)';x.globalAlpha=1;
 x.fillStyle='rgba(0,0,0,.10)';x.fillRect(-10*u,-30*u,20*u,40*u);
 x.lineWidth=u*0.14;x.strokeStyle=line;x.globalAlpha=.55;
 x.strokeRect(-10*u,-30*u,20*u,40*u);
 x.beginPath();x.moveTo(-10*u,-10*u);x.lineTo(10*u,-10*u);x.moveTo(-10*u,-23*u);x.lineTo(10*u,-23*u);x.moveTo(-10*u,3*u);x.lineTo(10*u,3*u);
 x.moveTo(0,-23*u);x.lineTo(0,3*u);x.stroke();
 x.lineWidth=u*0.22;x.globalAlpha=.35;x.beginPath();x.moveTo(-10*u,-10*u);x.lineTo(10*u,-10*u);x.stroke();
 x.restore();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
