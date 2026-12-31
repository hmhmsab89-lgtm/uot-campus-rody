// A single list of shortcuts used by the visible badges and keyboard dispatcher.
export const hudShortcuts=Object.freeze({
 pause:['Escape','Esc'],wallet:['KeyB','B'],volume:['KeyU','U'],fullscreen:['KeyF','F'],
 phoneOpen:['KeyN','N'],locationMarkerOpen:['KeyL','L'],onlineOpen:['KeyO','O'],
 onlineVoiceHud:['KeyV','V'],socialWave:['KeyZ','Z'],socialClap:['KeyX','X'],colorPrank:['KeyY','Y'],onlineDuckPaint:['KeyT','T'],pianoStand:['KeyG','G'],
 play:['Enter','Enter'],run:['ShiftLeft','Shift'],jump:['Space','Space'],
 onlineLaunch:['KeyO','O'],offlineLaunch:['KeyI','I']
})
export const panelShortcuts=Object.freeze({
 onlineVoice:['KeyJ','J'],onlineTalk:['KeyV','V'],pianoSeat:['KeyJ','J'],pianoLiveOpen:['KeyK','K'],
 pianoStop:['KeyR','R'],livePianoClose:['Escape','Esc'],livePianoLower:['BracketLeft','['],
 livePianoHigher:['BracketRight',']'],livePianoFinish:['Backspace','⌫'],resume:['Escape','Esc'],
 viewMap:['KeyM','M'],showWallet:['KeyB','B']
})
// Numeric keys are scoped to the football HUD so walking and other panels keep their controls.
export const footballShortcuts=Object.freeze({
 footballBlue:['Digit1','1'],footballRed:['Digit2','2'],footballSpectate:['Digit3','3'],
 footballExit:['Digit4','4'],footballRestart:['Digit5','5']
})
export const footballShortcutButtons=Object.freeze(Object.fromEntries(Object.entries(footballShortcuts).flatMap(([id,[code,label]])=>[[code,id],['Numpad'+label,id]])))
export const walkShortcutButtons=Object.freeze({KeyU:'volume',KeyO:'onlineOpen',KeyY:'colorPrank',KeyG:'pianoStand',KeyZ:'socialWave',KeyX:'socialClap'})
export const pianoShortcutButtons=Object.freeze({KeyJ:'pianoSeat',KeyK:'pianoLiveOpen',KeyR:'pianoStop'})
export const onlineShortcutButtons=Object.freeze({KeyJ:'onlineVoice',KeyV:'onlineTalk'})
export const instrumentShortcutButtons=Object.freeze({BracketLeft:'livePianoLower',BracketRight:'livePianoHigher',Backspace:'livePianoFinish'})
export function applyShortcutBadges(doc=document){
 for(const map of [hudShortcuts,panelShortcuts,footballShortcuts])for(const [id,[code,label]] of Object.entries(map)){
  const button=doc.getElementById(id);if(!button)continue;button.dataset.shortcut=label
  button.setAttribute('aria-keyshortcuts',/^(Key|Digit)/.test(code)?label:code==='ShiftLeft'?'Shift':code==='BracketLeft'?'[':code==='BracketRight'?']':code)
  if(!button.title)button.title=(button.getAttribute('aria-label')||button.textContent.trim())+' ('+label+')'
 }
 for(const btn of doc.querySelectorAll('.overlay [data-close]')){btn.dataset.shortcut='Esc';btn.setAttribute('aria-keyshortcuts','Escape')}
}
export function clickShortcut(doc,id){
 const button=doc.getElementById(id);if(!button||button.hidden||button.disabled)return false
 button.click();return true
}
