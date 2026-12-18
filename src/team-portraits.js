import * as T from 'three';

// Share one WebGL context, then animate lightweight portraits with CSS.
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setSize(224,224);
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1.45,1.45,1.45,-1.45,.1,20);
camera.position.set(0,.18,6);
scene.add(new T.HemisphereLight(0xfff9ff,0xffdeed,2));
const key=new T.DirectionalLight(0xfffaff,2.4);
key.position.set(-3,5,4);scene.add(key);
const rim=new T.DirectionalLight(0xbfefff,2);
rim.position.set(3,2,-2);scene.add(rim);
const sphere=new T.SphereGeometry(1,32,24), materials=new Map(),cache=new Map();
function portrait(color,sad){
 const id=color+sad;
 if(cache.has(id))return cache.get(id);
 const doll=new T.Group();
 function ball(c,x,y,z,w,h,d,angle=0){
   if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.38}));
   const m=new T.Mesh(sphere,materials.get(c));
   m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;doll.add(m);
 }
 ball(color,0,0,0,1.04,1,.9);
 const ink=0x302145;
 for(const s of [-1,1]){
   ball(color,s*.56,-.88,.18,.35,.22,.42,.14*s);
   ball(color,s*1.04,sad?-.35:.04,0,.22,.39,.23,(sad?1:-1)*s*.78);
   ball(ink,s*.39,.1,.83,.125,.18,.09);
   ball(0xffffff,s*.39-.035,.16,.918,.043,.05,.025);
   ball(0xff8098,s*.64,-.14,.707,.155,.082,.046);
   if(sad)ball(0x57bdff,s*.4,-.23,.86,.077,.19,.055);
 }
 for(let j=-10;j<=10;j++){
   const x=j*.019;
   ball(ink,x,-.21+(sad?-1:1)*(x*x*3-.05),.895,.036,.037,.027);
 }
 doll.rotation.y=-.09;scene.add(doll);renderer.render(scene,camera);
 const url=renderer.domElement.toDataURL();scene.remove(doll);cache.set(id,url);return url;
}
function paint(){
 for(const el of document.querySelectorAll('.mascot-wrap:not(.painted)')){
   const img=new Image();img.alt='';img.className='portrait';
   img.src=portrait(el.style.getPropertyValue('--team'),!!el.closest('.sad'));
   el.querySelector('.mascot').prepend(img);el.classList.add('painted');
 }
}
paint();
document.addEventListener('portraits',paint);

