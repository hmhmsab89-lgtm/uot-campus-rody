import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DEFAULT_FOOTSTEP_VOLUME} from '../src/footsteps.js'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8'),sound=readFileSync(new URL('../src/ambience.js',import.meta.url),'utf8')
assert.equal(DEFAULT_FOOTSTEP_VOLUME,.18)
assert(!html.includes('id="footstepVolume"'))
assert(!main.includes('footstepVolume'))
assert(sound.includes('footstepPlayer(surface,step,DEFAULT_FOOTSTEP_VOLUME)'))
console.log('PASS: quiet footsteps are automatic; no added settings and no dependence on saved sliders')
