import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas=document.getElementById('game'), scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x082e43,.018);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,500); camera.position.set(0,13,42); camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.background=new THREE.Color(0x071f31);

scene.add(new THREE.HemisphereLight(0x91ddea,0x082130,2.2));
const sun=new THREE.DirectionalLight(0xccefff,3);sun.position.set(-15,30,20);sun.castShadow=true;scene.add(sun);

const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,70,1,1),new THREE.MeshStandardMaterial({color:0x1a4e58,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-12;scene.add(floor);
for(let i=0;i<35;i++){let r=.25+Math.random()*1.1,s=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),new THREE.MeshStandardMaterial({color:i%3?0x2d6265:0x587168,roughness:1}));s.position.set((Math.random()-.5)*80,-11.4,(-Math.random()*48)+8);s.rotation.set(Math.random()*3,Math.random()*3,0);scene.add(s)}

const sub=new THREE.Group();scene.add(sub);
function mesh(g,m){let x=new THREE.Mesh(g,m);x.castShadow=true;x.receiveShadow=true;return x}
sub.add(mesh(new THREE.SphereGeometry(2.1,24,12),new THREE.MeshStandardMaterial({color:0xc69d55,roughness:.35,metalness:.45})));
let windowMesh=mesh(new THREE.SphereGeometry(1.18,20,12),new THREE.MeshPhysicalMaterial({color:0x74bbca,roughness:.1,metalness:.1,transmission:.25,transparent:true,opacity:.9}));windowMesh.scale.set(.35,1,1);windowMesh.position.set(0,0,1.65);sub.add(windowMesh);
let prop=mesh(new THREE.CylinderGeometry(.35,.35,2.5,12),new THREE.MeshStandardMaterial({color:0x9b7e48,metalness:.55,roughness:.35}));prop.rotation.z=Math.PI/2;prop.position.x=-2.6;sub.add(prop);
for(let y of [-1.7,1.7]){let fin=mesh(new THREE.ConeGeometry(.7,2.2,3),new THREE.MeshStandardMaterial({color:0xa98d52,roughness:.5}));fin.position.set(-2.2,y,0);fin.rotation.z=Math.PI/2;sub.add(fin)}
sub.position.set(0,-2,3);

const fish=[];
function makeFish(type='silver'){
 let g=new THREE.Group();let silver=type==='silver';
 let bodyMat=new THREE.MeshStandardMaterial({color:silver?0xd8e8ed:0xff3b4b,roughness:.45,metalness:silver?.7:.15});
 let body=mesh(new THREE.SphereGeometry(1,16,10),bodyMat);body.scale.set(1.55,.72,.72);g.add(body);
 let tail=mesh(new THREE.ConeGeometry(.75,1.2,3),bodyMat);tail.position.x=-1.45;tail.rotation.z=Math.PI/2;g.add(tail);
 if(silver){for(let z of [-.45,.45]){let fin=mesh(new THREE.ConeGeometry(.38,.9,3),new THREE.MeshStandardMaterial({color:0xaabdc2,metalness:.5,roughness:.4}));fin.position.set(.1,.45,z);fin.rotation.z=-.7;g.add(fin)}}
 else{for(let i=0;i<7;i++){let tent=mesh(new THREE.CylinderGeometry(.04,.08,1.4+i*.08,5),new THREE.MeshStandardMaterial({color:0xff5566,roughness:.5,emissive:0x55111d,emissiveIntensity:.25}));tent.position.set(-.7+i*.22,-.8-(i%2)*.25,.2*(i%2-.5));tent.rotation.z=(i-3)*.13;g.add(tent)}}
 g.userData={type,speed:.018+Math.random()*.018,dir:Math.random()<.5?-1:1,phase:Math.random()*6};g.scale.setScalar(silver?1:1.15);return g
}
for(let i=0;i<7;i++)spawnFish(i<3?'silver':'jelly');
function spawnFish(type){let f=makeFish(type);f.position.set((Math.random()*2-1)*19, -7+Math.random()*12, -8-Math.random()*25);f.userData.dir=Math.random()<.5?-1:1;f.scale.setScalar(type==='silver'?(.8+Math.random()*.35):1.1);scene.add(f);fish.push(f)}

let running=false,caught=0,score=0,timeLeft=60,last=performance.now(),keys={},touch={left:false,right:false};
function updateHUD(){document.getElementById('caught').textContent=caught;document.getElementById('progress').style.width=(caught/3*100)+'%';document.getElementById('score').textContent=score;document.getElementById('time').textContent=Math.max(0,Math.ceil(timeLeft))}
updateHUD();
function flash(txt){let m=document.getElementById('message');m.textContent=txt;m.classList.add('show');setTimeout(()=>m.classList.remove('show'),700)}
function reset(){caught=0;score=0;timeLeft=60;sub.position.set(0,-2,3);for(const f of fish){f.position.set((Math.random()*2-1)*19,-7+Math.random()*12,-8-Math.random()*25);f.userData.dir=Math.random()<.5?-1:1}updateHUD()}
document.getElementById('start').onclick=()=>{reset();running=true;last=performance.now();document.getElementById('overlay').classList.add('hidden')};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' ')e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
for(let id of ['left','right']){let el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();touch[id]=true});el.addEventListener('pointerup',()=>touch[id]=false);el.addEventListener('pointercancel',()=>touch[id]=false)}

function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.05);last=now;
 if(running){timeLeft-=dt;if(timeLeft<=0){running=false;flash(caught>=3?'Dive Complete!':'Time!');setTimeout(()=>{let card=document.querySelector('.card');card.querySelector('h1').innerHTML=caught>=3?'Expedition<br>Complete':'Dive<br>Over';card.querySelector('p').textContent=caught>=3?'All three silver spinyfin were safely recovered.':'The silver spinyfin slipped away. Try another dive.';card.querySelector('button').textContent='Dive Again';document.getElementById('overlay').classList.remove('hidden')},800)}
  let move=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0)+(touch.right?1:0)-(touch.left?1:0);sub.position.x+=move*13*dt;sub.position.x=Math.max(-21,Math.min(21,sub.position.x));sub.rotation.z+=((move*-0.18)-sub.rotation.z)*6*dt;
 }
 for(const f of fish){f.position.x+=f.userData.dir*f.userData.speed*60*dt;f.position.y+=Math.sin(now*.001+f.userData.phase)*.008;f.rotation.y=f.userData.dir>0?-.15:Math.PI+.15;if(f.position.x>23)f.userData.dir=-1;if(f.position.x<-23)f.userData.dir=1;
  if(running&&f.position.distanceTo(sub.position)<(f.userData.type==='silver'?2.6:2.8)){if(f.userData.type==='silver'){caught++;score+=100+Math.ceil(timeLeft);flash('Catch!');f.position.set((Math.random()*2-1)*19,-7+Math.random()*12,-15-Math.random()*15);updateHUD();if(caught>=3){running=false;flash('All caught!');setTimeout(()=>{let card=document.querySelector('.card');card.querySelector('h1').innerHTML='Expedition<br>Complete';card.querySelector('p').textContent='All three silver spinyfin were safely recovered.';card.querySelector('button').textContent='Dive Again';document.getElementById('overlay').classList.remove('hidden')},850)}}else{timeLeft=Math.max(0,timeLeft-5);score=Math.max(0,score-50);flash('Jellyfish!');f.position.set((Math.random()*2-1)*19,-7+Math.random()*12,-15-Math.random()*15);updateHUD()}}
 }
 sub.rotation.y=Math.sin(now*.002)*.06;camera.position.x+=(sub.position.x*.18-camera.position.x)*dt*1.5;camera.lookAt(sub.position.x*.12,-1,0);updateHUD();renderer.render(scene,camera)
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
