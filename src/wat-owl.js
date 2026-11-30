import * as THREE from 'three';
// Small local 3D mascot; no network assets, camera or microphone.
export function mountOwl(host){
 let renderer;
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null}
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,30);camera.position.set(0,.25,5.8);camera.lookAt(0,.12,0);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor(0,0);renderer.setSize(140,140,false);renderer.domElement.style.cssText='width:100%;height:100%;display:block';renderer.domElement.setAttribute('aria-hidden','true');
 const owl=new THREE.Group();scene.add(owl);
 const sphere=new THREE.SphereGeometry(1,24,16),materials=new Map();
 function mat(c){if(!materials.has(c))materials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.58}));return materials.get(c)}
 function ell(parent,c,x,y,z,sx,sy,sz){const m=new THREE.Mesh(sphere,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
 ell(owl,0xb47b48,0,-.39,0,.72,.83,.55);ell(owl,0xffdfa3,0,-.43,.39,.52,.60,.24);
 const head=new THREE.Group();head.position.y=.47;owl.add(head);ell(head,0xdca76d,0,0,0,.84,.72,.57);
 const eyes=[],wings=[];
 for(const s of [-1,1]){
  const ear=ell(head,0xb47b48,s*.57,.52,-.03,.18,.34,.18);ear.rotation.z=-s*.32;
  ell(head,0xfff1d6,s*.34,.03,.43,.34,.39,.15);const eye=ell(head,0x493342,s*.34,.04,.56,.18,.23,.08);eyes.push(eye);
  ell(head,0xffffff,s*.34-.055,.12,.63,.045,.055,.025);
  ell(head,0xee9d93,s*.57,-.24,.44,.11,.06,.035);
  const wing=ell(owl,0xa97043,s*.65,-.39,0,.23,.50,.26);wing.rotation.z=s*.18;wings.push(wing);
  ell(owl,0xefad45,s*.29,-1.10,.28,.24,.13,.23);
 }
 const beak=new THREE.Mesh(new THREE.ConeGeometry(.15,.28,24),mat(0xf3a735));beak.rotation.x=Math.PI;beak.position.set(0,-.19,.61);head.add(beak);
 scene.add(new THREE.HemisphereLight(0xfff5e3,0xa19aba,2.5));const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(3,4,5);scene.add(light);
 let frame=0,start=0,mood='neutral',disposed=false;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 function draw(t=0){const elapsed=Math.min(1,(t-start)/650);const jump=elapsed>=0&&elapsed<1?Math.sin(elapsed*Math.PI):0;owl.position.y=reduced.matches?0:jump*.16;head.rotation.z=reduced.matches?0:(mood==='retry'?-.09:0)+Math.sin(elapsed*Math.PI*2)*jump*.10;wings.forEach((w,i)=>w.rotation.z=(i===0?-1:1)*(.18+(mood==='correct'?jump*.65:0)));renderer.render(scene,camera);if(elapsed<1&&!reduced.matches&&!disposed)frame=requestAnimationFrame(draw)}
 try{renderer.render(scene,camera);host.replaceChildren(renderer.domElement)}catch{renderer.dispose();return null}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;cancelAnimationFrame(frame);host.textContent='🦉'});
 return {react(kind){if(disposed)return;mood=kind;cancelAnimationFrame(frame);start=performance.now();draw(start)},dispose(){disposed=true;cancelAnimationFrame(frame);scene.traverse(o=>{if(o.geometry&&o.geometry!==sphere)o.geometry.dispose()});sphere.dispose();materials.forEach(m=>m.dispose());renderer.dispose()}};
}
