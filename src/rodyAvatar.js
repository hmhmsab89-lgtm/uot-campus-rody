import * as T from 'three';
import {createRodyPianist,createOnlinePianist} from './people.js';
import {rody} from './layout.js';
// Screen reticle detects only this seated NPC, not persistent floating labels.
export function aimRody(camera,position){
 camera.updateMatrixWorld(true);const origin=new T.Vector3(),dir=new T.Vector3(),hit=new T.Vector3();camera.getWorldPosition(origin);camera.getWorldDirection(dir);
 if(Math.hypot(origin.x-position.x,origin.z-position.z)>9)return null;
 const bounds=new T.Box3(new T.Vector3(position.x-.32,.42,position.z-.32),new T.Vector3(position.x+.32,1.48,position.z+.32));
 if(!new T.Ray(origin,dir).intersectBox(bounds,hit))return null;
 const p=new T.Vector3(position.x,1.61,position.z).project(camera);if(p.z<-1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return null;return {x:(p.x+1)/2,y:(1-p.y)/2};
}
export function createRody(scene,solid){
 const root=new T.Group();root.name='Rody piano lounge';root.position.set(rody.x,.024,rody.z);root.rotation.y=rody.yaw;scene.add(root);const original=createRodyPianist(),{mesh}=original;root.add(mesh);let current=null,holder=null;
 const mat=(color,roughness=.5,metalness=.15)=>new T.MeshStandardMaterial({color,roughness,metalness});const wood=mat(0x1a191c,.43,.27),black=mat(0x17191b,.6),white=mat(0xe9e7e0,.38),ebony=mat(0x171921,.3),metal=mat(0x53555a,.48,.7),leather=mat(0x222026,.82),accent=mat(0x929c98,.45);
 const box=(x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o};
 // Piano sits in front of the artist. A small bench and crossed stand are game scenery.
 box(0,.465,-.04,.48,.10,.37,leather);for(const x of [-.19,.19])for(const z of [-.16,.10])box(x,.24,z,.037,.43,.037,metal);
 box(0,.755,.48,1.45,.105,.33,wood);box(0,.815,.57,1.44,.046,.14,black);box(0,.814,.39,1.40,.042,.18,white);
 const keys=[];for(let i=0;i<36;i++){const x=(i-17.5)*.0382;keys.push({mesh:box(x,.841,.385,.035,.028,.175,white),y:.841,x});if(![2,6].includes(i%7))keys.push({mesh:box(x+.019,.857,.444,.022,.032,.095,ebony),y:.857,x:x+.019})}
 box(0,.85,.55,.29,.014,.07,accent);for(const x of [-.45,.45]){const f=box(x,.38,.52,.035,.71,.045,metal);f.rotation.z=x>0?.38:-.38;box(x*.78,.04,.52,.30,.055,.25,black)}
 box(0,.047,.44,.13,.025,.12,metal);box(.49,.83,.55,.10,.011,.043,accent);const shadow=new T.Mesh(new T.CircleGeometry(.75,24),new T.MeshBasicMaterial({color:0x1b2122,transparent:true,opacity:.12,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.007;shadow.scale.set(1.5,.8,1);root.add(shadow);
 solid(rody.x,rody.z,.72,.62);const px=rody.x+Math.sin(rody.yaw)*.48,pz=rody.z+Math.cos(rody.yaw)*.48;solid(px,pz,1.05,.7);
 function setHolder(person,self=false){if(holder?.id===person?.id){if(current)current.mesh.visible=!self;return}current?.dispose();current=null;holder=person||null;mesh.visible=!holder;if(holder){current=createOnlinePianist(holder.id,holder.avatar);root.add(current.mesh);current.mesh.visible=!self}}
 function animate(t,playing,beat,pulse=0){(current||original).update(t,playing,beat,pulse);const phase=playing?beat:t*.25;for(const k of keys){const near=Math.min(Math.abs(k.x-(.18+.075*Math.sin(phase*2.1+1))),Math.abs(k.x+(.18+.075*Math.sin(phase*2.1-1))));k.mesh.position.y=k.y-(playing&&near<.022?.015*(.25+.75*pulse)*Math.max(0,Math.sin(phase*Math.PI*3)):0)}}
 animate(0,false,0);return {root,mesh,setHolder,update:animate,aim:camera=>aimRody(camera,rody)};
}
