import './registration.css'
import {findItem} from './secrets.js'

const tracks = [
  { id: 'software', label: 'البرمجيات', room: '101' },
  { id: 'systems', label: 'نظم المعلومات', room: '102' },
  { id: 'ai', label: 'الذكاء الاصطناعي', room: '103' }
]
const documents = ['البطاقة الوطنية', 'وثيقة التخرّج', 'صورة شخصية']
const student = 'طالب الحرم'
const initialBalance = 75000
const fees = [['تسجيل المرحلة الأولى', 20000], ['إصدار هوية الطالب', 5000]]
const total = fees.reduce((sum, [, price]) => sum + price, 0)
const amount = value => value.toLocaleString('en-US') + ' د.ع'
const storageKey = 'uot-campus.registration.v1'
const stages = ['register', 'pay', 'collect', 'return', 'enrolled']
const empty = () => ({ state: 'register', id: '', docs: [], serial: '', paidAt: 0, cafeSpent: 0, tea: 'idle', gear: [] })

const gearCost = gear => gear.reduce((sum,item) => sum+findItem(item).price,0)
function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (!data || !stages.includes(data.state)) return empty()
    const { state, id, docs, serial, paidAt } = data
    if (id !== '' && !tracks.some(track => track.id === id)) return empty()
    if (!Array.isArray(docs) || !docs.every(i => Number.isInteger(i) && documents[i])) return empty()
    if (state !== 'register' && (!id || typeof serial !== 'string' || !/^CS-[0-9]{6}$/.test(serial))) return empty()
    if (stages.indexOf(state) >= 2 && (!Number.isSafeInteger(paidAt) || paidAt <= 0 || paidAt > 8640000000000000)) return empty()
    const cafeSpent = Number.isInteger(data.cafeSpent) && data.cafeSpent >= 0 &&
      data.cafeSpent <= initialBalance-total ? data.cafeSpent : 0
    const tea = ['ordered','carrying','finished'].includes(data.tea) ? data.tea : 'idle'
    const gear = Array.isArray(data.gear) ? [...new Set(data.gear.filter(findItem))] : []
    if (gearCost(gear)+cafeSpent>initialBalance-total) gear.length=0
    return { state, id, gear, docs: [...new Set(docs)], serial: state === 'register' ? '' : serial, paidAt, cafeSpent, tea }
  } catch { return empty() }
}

const icons = {
  registration: 'M4 5h4m8 0h4v16H4V5m5-2h6v4H9zM8 12h8m-8 4h5',
  finance: 'M2 9h20L12 3 2 9Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  wallet: 'M20 8H5a2 2 0 0 1-.4-4L17 2v6M3 6v12q0 2 2 2h15V8m1 5h-5v3h5z',
  software: 'm7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  systems: 'M4 6c0-4 16-4 16 0S4 10 4 6Zm0 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  ai: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
  close: 'm6 6 12 12M18 6 6 18',
  tick: 'm4 12 5 5L20 6',
  arrow: 'M21 12H3m7-7-7 7 7 7',
  print: 'M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6z',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  card: 'M2 5h20v14H2zM7 9a1.5 1.5 0 1 0 .01 0M5 15q2-3 4 0m4-5h5m-5 4h3',
  receipt: 'M5 22V2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2Zm4-13h6m-6 5h4'
}
const icon = key => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`
const row = (key, value) => `<div class="reg-row"><span>${key}</span><b>${value}</b></div>`
const button = (action, text, symbol = 'arrow', primary = true) =>
  `<button type="button" class="${primary ? 'reg-primary' : 'reg-secondary'}" data-action="${action}">${text}${icon(symbol)}</button>`

// The same self-contained vector artwork is displayed, downloaded and printed.
function receipt({ serial, paidAt }, course) {
  const date = new Date(paidAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Baghdad' })
  return `<svg class="reg-receipt" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 275"
      role="img" aria-label="وصل دفع ${serial} بقيمة ${amount(total)}، محاكاة داخل اللعبة"
      direction="rtl" font-family="Vazirmatn, Arial, sans-serif" font-weight="700" fill="#1f3442">
    <rect width="480" height="275" fill="#fbf8ec" rx="10"/>
    <path d="M0 86H480M0 231H480" stroke="#a89f89" stroke-dasharray="5 4"/>
    <text x="456" y="39" font-size="24">وصل قبض</text>
    <text x="456" y="65" font-size="15">شعبة المالية • علوم الحاسوب</text>
    <g direction="ltr" font-family="monospace" font-size="17">
      <text x="23" y="38">${serial}</text><text x="23" y="64" font-size="15">${date}</text>
    </g>
    <g font-size="16">
      <text x="456" y="118">استلمنا من</text><text x="345" y="118">${student}</text>
      <text x="456" y="148">الفرع</text><text x="345" y="148">${course.label}</text>
      <text x="456" y="178">عن</text><text x="345" y="178">التسجيل والهوية</text>
      <text x="456" y="211">المبلغ</text><text x="345" y="211" font-size="21">${amount(total)}</text>
    </g>
    <g transform="translate(87 158) rotate(-13)" fill="#177567" opacity=".92" text-anchor="middle">
      <circle r="55" stroke="#177567" stroke-width="2.5" fill="none"/>
      <circle r="50" stroke="#177567" fill="none" stroke-dasharray="2 2"/>
      <path d="M-45 -15H45M-45 17H45" stroke="#177567" stroke-width="2"/>
      <text y="-23" font-size="13">المالية</text><text y="9" font-size="24">مدفوع</text>
      <text y="36" font-size="12">محاكاة</text>
    </g>
    <text x="240" y="259" font-size="15" text-anchor="middle">وصل افتراضي داخل اللعبة • غير صالح للمعاملات</text>
  </svg>`
}

export function createRegistration({ onClose, onChange } = {}) {
  const dialog = document.createElement('dialog')
  dialog.className = 'reg-dialog'
  dialog.dir = 'rtl'
  dialog.setAttribute('aria-labelledby', 'reg-title')
  document.body.append(dialog)
  let data = restore()
  let desk = 'registration'
  let viewingReceipt = false
  const course = () => data.state === 'register' ? null : tracks.find(item => item.id === data.id)
  const hasReceipt = () => ['return', 'enrolled'].includes(data.state)
  const balance = () => initialBalance - data.cafeSpent - gearCost(data.gear) - (data.state === 'collect' || hasReceipt() ? total : 0)
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(data)) } catch { /* Allow session-only play. */ }
  }
  function advance(next) {
    data.state = next
    save()
    if (dialog.open) render()
    onChange?.(next)
  }
  function close() {
    if (!dialog.open) return
    dialog.close()
    onClose?.()
  }
  function application() {
    return `<div class="reg-form">
      <div><div class="reg-label">اختَر فرعك</div><div class="reg-tracks">
        ${tracks.map(track => `<label>
          <input type="radio" name="track" value="${track.id}" ${data.id === track.id ? 'checked' : ''}>
          ${icon(track.id)}<span>${track.label}</span>
        </label>`).join('')}
      </div></div>
      <div><div class="reg-label">أرفق المستمسكات الافتراضية <b dir="ltr" id="reg-count"></b></div>
      <div class="reg-documents">
        ${documents.map((name, i) => `<label><input type="checkbox" value="${i}" ${data.docs.includes(i) ? 'checked' : ''}>${name}</label>`).join('')}
      </div></div>
    </div>`
  }
  function updateForm() {
    dialog.querySelector('#reg-count').textContent = data.docs.length + ' / ' + documents.length
    dialog.querySelector('[data-action=register]').disabled = !data.id || data.docs.length !== documents.length
  }
  function slip() {
    return `<div class="reg-ticket">
      <div class="reg-ticket-head"><b>أمر دفع</b><strong dir="ltr">${data.serial}</strong></div>
      ${row(student, course().label)}
      ${fees.map(([name, value]) => row(name, amount(value))).join('')}
      <div class="reg-total">${row('المجموع', amount(total))}</div>
    </div>`
  }
  function card() {
    return `<div class="reg-card">
      <div class="reg-ticket-head"><b>هوية الطالب</b><strong dir="ltr">UOT • CAMPUS</strong></div>
      <div class="reg-id">${icon('card')}<div><strong>${student}</strong><div>${course().label} • المرحلة الأولى</div></div></div>
      <div class="reg-row"><span>القاعة <b>${course().room}</b></span><b dir="ltr">${data.serial}</b></div>
    </div>`
  }

  function render() {
    const { state } = data
    const registering = desk === 'registration'
    const financing = desk === 'finance'
    const wallet = desk === 'wallet'
    const deskName = { registration: 'شعبة التسجيل', finance: 'شعبة المالية', wallet: 'محفظة الطالب' }[desk]
    const funds = `<div class="reg-balance">${icon('wallet')} رصيد اللعبة <strong>${amount(balance())}</strong></div>`
    const actionable = registering && state === 'register'
    const showReceipt = (state === 'collect' && financing) || (hasReceipt() && (viewingReceipt || state === 'return'))
    let title, content, hint
    let actions = button('close', 'متابعة التجوّل')
    let tools = ''
    if (showReceipt) {
      title = state === 'collect' ? 'تمّ الدفع بنجاح' : 'وصل الدفع'
      content = receipt(data, course())
      if (state === 'collect') {
        hint = 'استلم الوصل حتى تكمل معاملتك بشعبة التسجيل.'
        actions = button('collect', 'استلام الوصل', 'receipt')
      } else {
        tools = button('save', 'حفظ الوصل', 'save', false) + button('print', 'طباعة', 'print', false)
        if (state === 'return') {
          hint = registering ? 'سلّم الوصل حتى تستلم هويتك وتعرف قاعتك.' : 'ارجع لشعبة التسجيل وسلّم الوصل.'
          actions = registering ? button('submit', 'تسليم الوصل واستلام الهوية', 'card') : button('close', 'العودة إلى التسجيل')
        } else {
          actions = button('card', 'عرض الهوية', 'card')
        }
      }
    } else if (state === 'enrolled') {
      title = 'اكتمل تسجيلك'
      content = card()
      hint = `محاضرتك بقاعة ${course().room}، فرع ${course().label}.`
      tools = button('receipt', 'عرض الوصل', 'receipt', false)
    } else if (actionable) {
      title = 'تسجيل طالب جديد'
      content = application()
      actions = button('register', 'تأكيد الطلب واستلام أمر الدفع', 'tick')
    } else if (state === 'pay') {
      title = financing ? 'مراجعة الرسوم' : 'أمر الدفع جاهز'
      content = slip()
      if (financing) {
        hint = `بعد الدفع يبقى بمحفظتك ${amount(balance() - total)}`
        actions = button('pay', 'تأكيد دفع ' + amount(total), 'wallet')
      } else {
        hint = 'خذ أمر الدفع إلى شعبة المالية حتى تسدّد الرسوم.'
        actions = button('close', 'التوجّه إلى المالية')
      }
    } else if (state === 'collect') {
      title = 'وصل بانتظار الاستلام'
      content = ''
      hint = 'سدّدت الرسوم. استلم وصلك من شعبة المالية.'
    } else {
      title = 'ما عندك أمر دفع بعد'
      content = ''
      hint = 'راجع شعبة التسجيل واختَر فرعك حتى تحصل على أمر الدفع.'
    }
    dialog.innerHTML = `
      <div class="reg-top">
        <div class="reg-icon">${icon(desk)}</div>
        <div><div class="reg-kicker">${deskName} • علوم الحاسوب</div>
        <h2 id="reg-title" tabindex="-1">${title}</h2></div>
        <button data-action="close" aria-label="إغلاق" class="reg-close">${icon('close')}</button>
      </div>
      <div class="reg-body">
        <div class="reg-content">${content}</div>
        <div class="reg-aside">
          ${wallet || financing ? funds : ''}
          ${hint ? `<p>${hint}</p>` : ''}
          ${tools ? `<div class="reg-tools">${tools}</div>` : ''}
          ${actions}
          <div class="reg-note">محاكاة داخل اللعبة • المستمسكات والمبالغ افتراضية</div>
        </div>
      </div>`
    if (actionable) updateForm()
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('#reg-title').focus({ preventScroll: true })
    dialog.scrollTop = 0
  }

  dialog.addEventListener('change', () => {
    data.id = dialog.querySelector('[name=track]:checked')?.value || ''
    data.docs = [...dialog.querySelectorAll('input[type=checkbox]:checked')].map(input => Number(input.value))
    save()
    updateForm()
  })
  dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
  dialog.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.action
    const { state } = data
    if (action === 'close') close()
    if (action === 'register' && desk === 'registration' && state === 'register' && data.id && data.docs.length === documents.length) {
      data.serial = 'CS-' + Math.floor(100000 + Math.random() * 900000)
      advance('pay')
    }
    if (action === 'pay' && desk === 'finance' && state === 'pay') {
      data.paidAt = Date.now()
      advance('collect')
    }
    if (action === 'collect' && desk === 'finance' && state === 'collect') advance('return')
    if (action === 'submit' && desk === 'registration' && state === 'return') advance('enrolled')
    if ((action === 'receipt' || action === 'card') && state === 'enrolled') {
      viewingReceipt = action === 'receipt'
      render()
    }
    if (action === 'print' && hasReceipt()) window.print()
    if (action === 'save' && hasReceipt()) {
      const link = document.createElement('a')
      link.download = 'UOT-game-' + data.serial + '.svg'
      link.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(receipt(data, course()))
      link.click()
    }
  })
  return {
    open(kind) {
      desk = kind
      viewingReceipt = kind === 'finance'
      render()
    },
    close,
    reset() {
      data = empty()
      viewingReceipt = false
      advance('register')
    },
    get balance() { return balance() },
    get cafeCredit() { return initialBalance-total-data.cafeSpent-gearCost(data.gear) },
    owns(item) { return data.gear.includes(item) },
    get gearCount() { return data.gear.length },
    buy(item) {
      const offer=findItem(item)
      if(!offer || this.owns(item) || offer.price>this.cafeCredit)return false
      data.gear.push(item)
      save()
      onChange?.()
      return true
    },
    get hasExtras() { return data.gear.length>0||data.cafeSpent>0||data.tea!=='idle' },
    spend(price) {
      if (![500,1000,1500].includes(price)||price>this.cafeCredit) return false
      data.cafeSpent += price
      save()
      onChange?.()
      return true
    },
    get tea() { return data.tea },
    set tea(value) {
      data.tea=value
      save()
      onChange?.()
    },
    get state() { return data.state },
    get course() { return course() },
    get hasReceipt() { return hasReceipt() },
    get done() { return data.state === 'enrolled' }
  }
}
