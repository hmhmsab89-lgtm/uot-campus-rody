import assert from 'node:assert/strict';
import * as T from 'three';
import {passageWeight,hedgeWeight,wallWeight,applyPassageTints,localPaving} from '../src/passageAppearance.js';
assert.equal(passageWeight(-3,6.8),1);assert.equal(passageWeight(10,6.8),0);assert.equal(passageWeight(-3,20),0);
assert(hedgeWeight(-4,5)>0);assert.equal(hedgeWeight(14,5),0);
assert(wallWeight(-4,2,7)>0);assert.equal(wallWeight(-4,8,7),0);
const scene=new T.Scene(),cream=new T.MeshStandardMaterial(),stone=new T.MeshStandardMaterial(),other=new T.MeshStandardMaterial();
function mesh(name,material,vertices){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));g.setAttribute('normal',new T.Float32BufferAttribute(vertices.flatMap(()=>[1,0,0]),3));g.setAttribute('color',new T.Float32BufferAttribute(vertices.flatMap(()=>[1,1,1]),3));const m=new T.Mesh(g,material);m.name=name;scene.add(m);return m
}
const hedges=mesh('Hedges',other,[[-4,.8,5],[-4,.8,5.5],[14,.8,5]]);
const facade=mesh('',cream,[[-4,2,7],[-4,8,7],[-4,2,20]]);
const unrelated=mesh('',other,[[-4,2,7],[-4,2.2,7],[-4,2.5,7]]);
const positions=[...scene.children.flatMap(o=>[...o.geometry.attributes.position.array])];
const result=applyPassageTints(scene,{cream,stone});
assert.equal(result.foliage,2);assert.equal(result.stone,1);assert(hedges.geometry.attributes.color.getY(0)<1);assert.equal(hedges.geometry.attributes.color.getY(2),1);assert(facade.geometry.attributes.color.getZ(0)<1);assert.equal(facade.geometry.attributes.color.getZ(1),1);assert.equal(unrelated.geometry.attributes.color.getZ(0),1);
assert.deepEqual([...scene.children.flatMap(o=>[...o.geometry.attributes.position.array])],positions);assert.equal(scene.children.length,3);
const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};const warm=new T.Texture();localPaving(cream,warm);cream.onBeforeCompile(shader,null);
assert.equal(shader.uniforms.passageWarmMap.value,warm);assert(shader.vertexShader.includes('vPassageModel = position'));assert(shader.fragmentShader.includes('texture2D(passageWarmMap'));assert(shader.fragmentShader.includes('else{diffuseColor *= originalPaver;}'));
console.log('Localized surface mask and tints passed; unrelated vertices, world geometry and object counts unchanged');
