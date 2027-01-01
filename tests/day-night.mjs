import assert from 'node:assert/strict'
import * as T from 'three'
import {campusTime,createCampusLighting,CAMPUS_DAY_MS} from '../src/dayNight.js'
const at=h=>campusTime(h*60000)
assert.equal(at(0).night,1);assert.equal(at(12).day,1);assert.equal(at(23.99).night,1)
assert.equal(at(24).label,'00:00');assert.equal(at(12.5).label,'12:30')
assert(at(6).day>0&&at(6).day<1);assert(at(19).night>0&&at(19).night<1)
assert.equal(campusTime(9*60000+CAMPUS_DAY_MS).label,at(9).label)
const sky={material:{uniforms:{night:{value:0},twilight:{value:0}}}},sun=new T.DirectionalLight(),ambient=new T.HemisphereLight(),nightFill=new T.DirectionalLight(),fog=new T.FogExp2(),materials={lit:new T.MeshBasicMaterial()}
let night;const clock={textContent:'',setAttribute(){}}
const l=createCampusLighting({sky,sun,ambient,nightFill,fog,building:{setNight(n){night=n}},materials,clock})
l.update(12*60000);const daySun=sun.intensity,dayAmbient=ambient.intensity,dayLamp=materials.lit.color.r,dayFog=fog.color.getHex()
l.update(0);assert.equal(night,1);assert.equal(sky.material.uniforms.night.value,1);assert(sun.intensity<daySun);assert(nightFill.intensity>1);assert(ambient.intensity>=1.4);assert(ambient.intensity<dayAmbient);assert(materials.lit.color.r>dayLamp);assert.notEqual(dayFog,fog.color.getHex());assert.match(clock.textContent,/00:00/)
for(let h=0;h<24;h+=.25){const t=l.update(h*60000);assert(Number.isFinite(sun.intensity));assert(t.night>=0&&t.night<=1)}
console.log('PASS: shared 24-minute day-night clock, gradual light, decorative building illumination, visible clock')
