import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hudShortcuts,panelShortcuts,applyShortcutBadges,clickShortcut,walkShortcutButtons,pianoShortcutButtons,onlineShortcutButtons,instrumentShortcutButtons} from '../src/keyboardShortcuts.js'
const buttons=new Map()
for(const id of [...Object.keys(hudShortcuts),...Object.keys(panelShortcuts)])buttons.set(id,{id,dataset:{},attrs:{},hidden:false,disabled:false,textContent:id,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},click(){this.clicked=true}})
const doc={getElementById:id=>buttons.get(id),querySelectorAll:()=>[]}
applyShortcutBadges(doc)
for(const [id,[code,label]] of Object.entries({...hudShortcuts,...panelShortcuts}))assert.equal(buttons.get(id).dataset.shortcut,label)
for(const [code,id] of Object.entries({...walkShortcutButtons,...pianoShortcutButtons,...onlineShortcutButtons,...instrumentShortcutButtons}))assert.ok(clickShortcut(doc,id))
assert.equal(buttons.get('onlineOpen').clicked,true)
buttons.get('pianoStand').hidden=true;assert.equal(clickShortcut(doc,'pianoStand'),false)
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
const phone=readFileSync(new URL('../src/phone.js',import.meta.url),'utf8')
for(const id of Object.keys({...hudShortcuts,...panelShortcuts}))assert.ok(html.includes('id="'+id+'"'),id)
assert(!html.includes('id="arcade"'));assert(!html.includes('id="arcadeOpen"'));assert(!html.includes('id="arcadeLaunch"'))
assert(!main.includes('createArcade('));assert(!phone.includes("['car','🚘'"));assert(main.includes('traffic=buildStreet(scene,solid)'))
console.log('PASS: all visible keyboard shortcuts reference controls, hidden controls ignored, playable vehicles removed, ambient traffic remains')
