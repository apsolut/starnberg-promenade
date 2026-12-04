import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
function b64ToBuf(b64){const s=atob(b64);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
async function main(){
  const opts=window.__OPTS||{};
  const W=opts.cell||256, views=opts.views||[0,90,180,270], rows=opts.rows||1;
  const cols=Math.ceil(views.length/rows);
  const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  r.setSize(W*cols,W*rows);r.setScissorTest(true);r.outputColorSpace=THREE.SRGBColorSpace;
  document.body.appendChild(r.domElement);
  const loader=new GLTFLoader();
  const gltf=await new Promise((res,rej)=>loader.parse(b64ToBuf(window.__GLB),"",res,rej));
  const root=gltf.scene;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xdde3ea);
  scene.add(new THREE.HemisphereLight(0xffffff,0x667788,2.2));
  const dl=new THREE.DirectionalLight(0xffffff,1.5);dl.position.set(2,4,5);scene.add(dl);
  const holder=new THREE.Group();holder.add(root);scene.add(holder);
  let mixer=null,clips=gltf.animations||[];
  if(clips.length&&opts.anim){mixer=new THREE.AnimationMixer(root);}
  const box=new THREE.Box3().setFromObject(root);const size=box.getSize(new THREE.Vector3());const c=box.getCenter(new THREE.Vector3());
  root.position.sub(c);root.position.y+=size.y/2;
  const H=Math.max(size.y,size.x,size.z);
  const cam=new THREE.PerspectiveCamera(30,1,0.01,100);
  cam.position.set(0,H*0.55,H*2.3);cam.lookAt(0,H*0.45,0);
  // axis marker: red stick toward +Z at feet
  const m=new THREE.Mesh(new THREE.BoxGeometry(H*0.03,H*0.01,H*0.4),new THREE.MeshBasicMaterial({color:0xff0000}));m.position.set(0,0,H*0.2);holder.add(m);
  views.forEach((v,i)=>{
    const col=i%cols,row=Math.floor(i/cols);
    if(typeof v==="object"){ holder.rotation.y=(v.yaw||0)*Math.PI/180; if(mixer){mixer.stopAllAction();const cl=clips[v.clip||0];const a=mixer.clipAction(cl);a.play();mixer.setTime(Math.min(cl.duration*0.999,(v.t||0)*cl.duration));} }
    else holder.rotation.y=v*Math.PI/180;
    root.updateMatrixWorld(true);
    r.setViewport(col*W,(rows-1-row)*W,W,W);r.setScissor(col*W,(rows-1-row)*W,W,W);r.render(scene,cam);
  });
  window.__INFO={size:[size.x,size.y,size.z],clips:clips.map(c=>[c.name,+c.duration.toFixed(2),c.tracks.length]),bones:(()=>{let n=[];root.traverse(o=>{if(o.isBone)n.push(o.name)});return n})()};
  window.__done=true;
}
main().catch(e=>{window.__err=String(e&&e.stack||e);window.__done=true;});
