import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
const b2u=(b)=>{const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
const parse=(b)=>new Promise((res,rej)=>new GLTFLoader().parse(b2u(b),"",res,rej));
function rest(g){const m={};g.scene.traverse(o=>{if(o.isBone)m[o.name]={q:o.quaternion.clone(),p:o.position.clone()};});return m;}
function i16b64(arr){const a=new Int16Array(arr.length);for(let i=0;i<arr.length;i++)a[i]=Math.max(-32767,Math.min(32767,Math.round(arr[i])));const u=new Uint8Array(a.buffer);let s="";for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s);}
async function main(){
  const J=window.__JOB;const base=await parse(J.base);const RT=rest(base);
  const out={type:J.type,clips:[]};
  const FPS=15;
  for(const d of J.donors){
    const g=await parse(d.b64);const RD=rest(g);const clip=g.animations[0];
    let dur=clip.duration; let t0=0;
    if(d.cut){t0=d.cut[0]*dur;dur=(d.cut[1]-d.cut[0])*dur;}
    const n=Math.max(2,Math.round(dur*FPS)+1);
    const tracks=[];
    for(const tr of clip.tracks){
      const [bone,prop]=tr.name.split(".");if(!RT[bone]||!RD[bone])continue;
      const it=tr.createInterpolant();
      if(prop==="quaternion"){
        const inv=RD[bone].q.clone().invert();const rt=RT[bone].q;const v=[];const q=new THREE.Quaternion();
        let prev=null;
        for(let k=0;k<n;k++){const t=t0+Math.min(dur,k/FPS);const r=it.evaluate(t);q.set(r[0],r[1],r[2],r[3]);const o=rt.clone().multiply(inv.clone().multiply(q)).normalize();
          if(prev&&prev.dot(o)<0)o.set(-o.x,-o.y,-o.z,-o.w);prev=o.clone();v.push(o.x*10000,o.y*10000,o.z*10000,o.w*10000);}
        tracks.push({b:bone,k:"q",v:i16b64(v)});
      } else if(prop==="position"&&bone==="Hips"){
        const ys=[];for(let k=0;k<n;k++){const t=t0+Math.min(dur,k/FPS);ys.push(it.evaluate(t)[1]);}
        const ratio=RT.Hips.p.y/RD.Hips.p.y;let off=ys.map(y=>(y-ys[0])*ratio);
        const lim=Math.abs(RT.Hips.p.y)*0.06;
        if(d.loop&&Math.abs(off[off.length-1])>Math.abs(RT.Hips.p.y)*0.03)off=off.map(()=>0);
        if(!d.keepDrop)off=off.map(o=>Math.max(-lim,Math.min(lim,o)));
        const v=[];for(const o of off){v.push(RT.Hips.p.x,RT.Hips.p.y+o,RT.Hips.p.z);}
        // positions in bone units: store as float array rounded (scale may be large)
        tracks.push({b:"Hips",k:"p",f:v.map(x=>+x.toFixed(4))});
      }
    }
    out.clips.push({name:d.name,fps:FPS,n,tracks});
  }
  out.hipsY=RT.Hips.p.y;
  window.__OUT=JSON.stringify(out);window.__done=true;
}
main().catch(e=>{window.__err=String(e.stack||e);window.__done=true;});
