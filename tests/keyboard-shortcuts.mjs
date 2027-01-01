import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hudShortcuts,panelShortcuts,applyShortcutBadges,clickShortcut,walkShortcutButtons,pianoShortcutButtons,onlineShortcutButtons,instrumentShortcutButtons,footballShortcuts,footballShortcutButtons} from '../src/keyboardShortcuts.js'
const buttons=new Map()
for(const id of [...Object.keys(hudShortcuts),...Object.keys(panelShortcuts),...Object.keys(footballShortcuts)])buttons.set(id,{id,dataset:{},attrs:{},hidden:false,disabled:false,textContent:id,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},click(){this.clicked=true}})
const doc={getElementById:id=>buttons.get(id),querySelectorAll:()=>[]}
applyShortcutBadges(doc)
for(const [id,[code,label]] of Object.entries({...hudShortcuts,...panelShortcuts,...footballShortcuts}))assert.equal(buttons.get(id).dataset.shortcut,label)
for(const [code,id] of Object.entries({...walkShortcutButtons,...pianoShortcutButtons,...onlineShortcutButtons,...instrumentShortcutButtons,...footballShortcutButtons}))assert.ok(clickShortcut(doc,id))
assert.equal(buttons.get('onlineOpen').clicked,true)
buttons.get('pianoStand').hidden=true;assert.equal(clickShortcut(doc,'pianoStand'),false)
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
const phone=readFileSync(new URL('../src/phone.js',import.meta.url),'utf8')
for(const id of Object.keys({...hudShortcuts,...panelShortcuts,...footballShortcuts}))assert.ok(html.includes('id="'+id+'"'),id)
assert(!html.includes('id="arcade"'));assert(!html.includes('id="arcadeOpen"'));assert(!html.includes('id="arcadeLaunch"'))
assert(!main.includes('createArcade('));assert(!phone.includes("['car','🚘'"));assert(main.includes('traffic=buildStreet(scene,solid)'))
for(const [id,[code,label]] of Object.entries(footballShortcuts)){assert.equal(buttons.get(id).attrs['aria-keyshortcuts'],label);assert.equal(footballShortcutButtons[code],id);assert.equal(footballShortcutButtons['Numpad'+label],id)}
assert(main.includes('if(!dialog&&active&&football?.active){\n      const footballButton=footballShortcutButtons[c]'))
assert(main.includes('if(footballButton){e.preventDefault();if(!e.repeat)clickShortcut(document,footballButton);return}'))
buttons.get('footballBlue').disabled=true;assert(!clickShortcut(doc,'footballBlue'))
buttons.get('footballRestart').hidden=true;assert(!clickShortcut(doc,'footballRestart'))
console.log('PASS: all visible keyboard shortcuts reference controls, hidden controls ignored, playable vehicles removed, ambient traffic remains')

assert(html.includes('id="studentBag"'))
assert(main.includes("active&&multiplayer?.connected&&c==='KeyQ'"))
assert(main.includes("if(dialog==='studentBag'){if(c==='Escape'||c==='KeyQ')"))
assert(main.includes("if(active&&!dialog&&multiplayer?.connected&&!football?.active)showPanel('studentBag')"))
const studentBag=html.split('id="studentBag"')[1].split('id="satchel"')[0]
for(const id of ['studentBagPhone','studentBagWallet','studentBagMap'])assert(studentBag.includes(id))
console.log('PASS: Q opens and closes online student bag, with study tools and noncombat controls')

const voiceCss=readFileSync(new URL('../src/multiplayer.css',import.meta.url),'utf8')
assert.equal((html.match(/class="voiceMuteSlash"/g)||[]).length,2)
assert(html.includes('</svg><kbd>V</kbd></button>')&&html.includes('</svg><kbd>J</kbd></button>'))
assert(voiceCss.includes('button[aria-pressed=false] .voiceMuteSlash{display:block}'))
assert(voiceCss.includes('button[data-shortcut]::after{content:none!important;display:none!important}'))
assert(!voiceCss.includes('#onlineVoiceControls button kbd{display:none}'))
console.log('PASS: voice mute marks confined to icons, separate visible keyboard badges')
assert(voiceCss.includes('top:calc(var(--pad) + 158px);bottom:auto'))
assert(voiceCss.includes('top:calc(var(--pad) + 136px);max-width:47vw'))
assert(voiceCss.includes('not(:has(#onlineVoiceControls:not([hidden]))) .objective'))
console.log('PASS: mobile/tablet mission reserves room below voice controls')

assert(main.includes("mode==='seat'&&loungeSeatId||mode==='full'&&canFullWatch()"))
assert(main.includes("$('loungeWatch').hidden=!loungeSeatId;$('loungeFullWatch').hidden=!canFullWatch()"))
assert(main.includes("loungeSeatId===LECTURER?'إخفاء الأزرار':'مشاهدة من المقعد'"))
assert(main.includes("if(!dialog&&active&&!e.repeat&&loungeSeatId&&c==='KeyH')"))
console.log('PASS: lecturer and student can both hide HUD and view full screen while seated')
