import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const css=readFileSync(new URL('../src/smartScreen.css',import.meta.url),'utf8')
const rule=css.match(/#worldVideoLayer\.board-fill:not\(\.viewer\):not\(\.mini\) #worldVideoSurface iframe\{([^}]+)\}/)?.[1]
assert(rule)
for(const physical of ['position:absolute','left:0','right:auto','top:0','bottom:auto','margin:0','transform-origin:left center'])assert(rule.includes(physical),physical)
const width=Number(rule.match(/width:([\d.]+)px/)?.[1]),scale=Number(rule.match(/scaleX\(([\d.]+)\)/)?.[1])
assert(Math.abs(width*scale-960)<.001,'player exactly spans the projector from x=0 to x=960')
assert(rule.includes('height:339px'))
console.log('PASS: RTL-independent physical left anchor; transformed player spans 0–960 pixels')
