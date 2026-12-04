import { NodeIO } from "/opt/npm-tools/node_modules/@gltf-transform/core/dist/index.js";
const [inp,out,degS]=process.argv.slice(2);const deg=+degS;const th=deg*Math.PI/180,c=Math.cos(th),s=Math.sin(th);
const io=new NodeIO();const doc=await io.read(inp);
let min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
const prims=[];for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())prims.push(p);
// assume node transforms identity (Tripo); bake rotation
for(const p of prims){for(const name of ["POSITION","NORMAL"]){const a=p.getAttribute(name);if(!a)continue;const arr=a.getArray().slice();for(let i=0;i<arr.length;i+=3){const x=arr[i],z=arr[i+2];arr[i]=x*c+z*s;arr[i+2]=-x*s+z*c;}a.setArray(arr);}
  const a=p.getAttribute("POSITION").getArray();for(let i=0;i<a.length;i+=3){for(let k=0;k<3;k++){min[k]=Math.min(min[k],a[i+k]);max[k]=Math.max(max[k],a[i+k]);}}}
const cx=(min[0]+max[0])/2,cz=(min[2]+max[2])/2,my=min[1];
for(const p of prims){const a=p.getAttribute("POSITION");const arr=a.getArray().slice();for(let i=0;i<arr.length;i+=3){arr[i]-=cx;arr[i+1]-=my;arr[i+2]-=cz;}a.setArray(arr);}
for(const n of doc.getRoot().listNodes()){n.setTranslation([0,0,0]);n.setRotation([0,0,0,1]);n.setScale([1,1,1]);}
await io.write(out,doc);console.log("ok",out,"h",(max[1]-min[1]).toFixed(3));
