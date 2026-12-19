/* Scène 3D de l'accueil : le « 3 vivant » en volume.
   Le 3 se transforme en joueur, le joueur fait un geste de frappe, puis redevient le 3. Fond transparent :
   la scène se pose sur le fond de l'accueil, seule une ombre douce reste au sol.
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
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});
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

 /* sol invisible : seule l'ombre douce du personnage reste, posée sur le fond de la page */
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(64,64),new THREE.ShadowMaterial({opacity:0.32}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);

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
  scene.background=null;
  mBody.color.set(paper);mAcc.color.set(acc);mSup.color.set(sup);
  rim.color.set(sup);fill.color.set(acc);
 }

 /* ---------- temps : intro, puis cycle de 6,4 s ---------- */
 const CY=6400;
 let baseDist=29;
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
  let m=1,sw=0;
  if(anim&&T>1400){const c=(T-1400)%CY;
   if(c<2200)m=1;else if(c<3100)m=1-(c-2200)/900;else if(c<4700)m=0;else if(c<5600)m=(c-4700)/900;else m=1;
   /* frappe pendant la pose du joueur */
   if(c>=3100&&c<4700){const k=c-3100;
    if(k<650)sw=-0.5*ss(k/650);else if(k<820)sw=-0.5+0.85*eo((k-650)/170);else sw=0.35*(1-ss((k-820)/780));}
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
  const yaw=(anim?Math.sin(T*0.00022)*0.26:0.18)+ptr.x*0.2,pitch=0.12+ptr.y*0.05,dist=baseDist+k*14;
  camera.position.set(target.x+Math.sin(yaw)*Math.cos(pitch)*dist,target.y+Math.sin(pitch)*dist+k*6,Math.cos(yaw)*Math.cos(pitch)*dist);
  camera.lookAt(target);
  renderer.render(scene,camera);
  if(first){first=false;host.classList.add('is3d')}
  if(anim||intro<1)requestAnimationFrame(frame);else run=false;
 }

 function kick(){if(!run&&mounted){run=true;last=performance.now();requestAnimationFrame(frame)}}
 function size(){const r=host.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;
  /* sur un cadre étroit, on recule pour garder tout le 3 */
  /* recule juste assez pour que tout le personnage tienne dans le cadre, avec une marge */
  const tf=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));baseDist=Math.max(6.9/tf,4.6/(tf*camera.aspect));camera.updateProjectionMatrix();kick();if(!run)requestAnimationFrame(frame)}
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
