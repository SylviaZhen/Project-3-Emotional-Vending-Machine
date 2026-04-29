const qs = (s) => document.querySelector(s);
const qsa = (s) => [...document.querySelectorAll(s)];

const productLibrary = {
  sadness: { art: 'bag', warning: 'A bag can hold objects, but it cannot hold you.' },
  loneliness: { art: 'ring', warning: 'A ring can circle the finger, but it cannot become a hand.' },
  insecurity: { art: 'pouch', warning: 'A pouch can carry makeup, but it cannot repair self-worth.' },
  silence: { art: 'lipstick', warning: 'Color can change the mouth, not the thing you could not say.' },
  fatigue: { art: 'perfume', warning: 'Scent fades. The reason you needed it may not.' },
  forgiveness: { art: 'earrings', warning: 'Jewelry can shine where an apology never arrived.' }
};

const defaultState = {
  capacity: 72,
  item: 'Temporary Beauty',
  cost: 38,
  pay: 'sadness',
  effect: 'You will feel chosen for a moment.'
};

let audioCtx;
let soundOn = localStorage.getItem('soundOn') === 'true';
let loopTimer;

function getState(){
  return {
    capacity: Number(localStorage.getItem('capacity') || defaultState.capacity),
    item: localStorage.getItem('item') || defaultState.item,
    cost: Number(localStorage.getItem('cost') || defaultState.cost),
    pay: localStorage.getItem('pay') || defaultState.pay,
    effect: localStorage.getItem('effect') || defaultState.effect
  };
}

function savePurchase(data){
  const state = getState();
  const newCapacity = Math.max(0, state.capacity - Number(data.cost));
  localStorage.setItem('item', data.name);
  localStorage.setItem('cost', data.cost);
  localStorage.setItem('pay', data.pay);
  localStorage.setItem('effect', data.effect);
  localStorage.setItem('capacity', newCapacity);
  const history = JSON.parse(localStorage.getItem('transactionHistory') || '[]');
  history.push({ name:data.name, cost:data.cost, pay:data.pay, effect:data.effect, time:new Date().toISOString() });
  localStorage.setItem('transactionHistory', JSON.stringify(history));
}

function ctx(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function beep(freq=780, dur=.06, vol=.035){
  if(!soundOn) return;
  const c = ctx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine'; o.frequency.value = freq; g.gain.value = vol;
  o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}

function playTinyLoop(mode='store'){
  if(!soundOn) return;
  stopTinyLoop();
  const notes = mode === 'ending' ? [196, 220, 174, 196] : [392, 440, 493, 440, 392, 330, 392, 523];
  let i = 0;
  loopTimer = setInterval(()=>{ beep(notes[i++ % notes.length], mode === 'ending' ? .22 : .08, mode === 'ending' ? .012 : .018); }, mode === 'ending' ? 900 : 430);
}
function stopTinyLoop(){ if(loopTimer) clearInterval(loopTimer); loopTimer = null; }
function createSoundButton(){
  if(qs('#soundBtn')) return;
  const b = document.createElement('button'); b.id='soundBtn'; b.className='sound-btn'; b.textContent = soundOn ? '♪ sound on' : '♪ sound off';
  b.onclick = () => { soundOn = !soundOn; localStorage.setItem('soundOn', soundOn?'true':'false'); b.textContent = soundOn ? '♪ sound on' : '♪ sound off'; soundOn ? playTinyLoop(isEndingPage()? 'ending':'store') : stopTinyLoop(); };
  document.body.appendChild(b);
}
function isEndingPage(){ return location.pathname.includes('result') || location.pathname.includes('aftercare') || location.pathname.includes('final'); }
function createCursor(){
  if(qs('#cursorGlow')) return;
  const d = document.createElement('div'); d.id='cursorGlow'; d.className='cursor-glow'; document.body.appendChild(d);
  document.addEventListener('mousemove', e => { d.style.left=e.clientX+'px'; d.style.top=e.clientY+'px'; });
}
function attachSounds(){ qsa('a,button,.lux-card,.machine-item').forEach(el=>{ el.addEventListener('mouseenter',()=>beep(520,.035,.015)); el.addEventListener('click',()=>beep(900,.05,.025)); }); }

// HOME
function initHome(){
  const machine = qs('#vendingMachine'), hint = qs('#machineHint'), screen = qs('#machineScreen');
  if(machine && hint){
    machine.addEventListener('mouseenter',()=> hint.textContent = 'what do you need today?');
    machine.addEventListener('mouseleave',()=> hint.textContent = 'what are you willing to exchange?');
    qsa('.machine-item').forEach(item=>{
      item.addEventListener('mouseenter',()=>{ hint.textContent = item.dataset.msg || 'desire detected'; if(screen) screen.textContent = (item.dataset.msg || 'desire detected').toUpperCase(); });
      item.addEventListener('click',()=> item.animate([{transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:320}));
    });
  }
  const enter = qs('#enterMachine');
  if(enter){ enter.addEventListener('click', e=>{ e.preventDefault(); document.body.classList.add('fade-out'); setTimeout(()=>location.href='scan.html',520); }); }
  initDragTokens();
}

function initDragTokens(){
  const slot = qs('#emotionSlot'); if(!slot) return;
  qsa('.emotion-token').forEach(t=>{
    t.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', t.dataset.feeling); t.classList.add('dragging'); });
    t.addEventListener('dragend', ()=>t.classList.remove('dragging'));
  });
  slot.addEventListener('dragover', e=>{ e.preventDefault(); slot.classList.add('slot-active'); });
  slot.addEventListener('dragleave', ()=> slot.classList.remove('slot-active'));
  slot.addEventListener('drop', e=>{
    e.preventDefault(); slot.classList.remove('slot-active');
    const feeling = e.dataTransfer.getData('text/plain');
    slot.textContent = feeling.toUpperCase() + ' ACCEPTED';
    localStorage.setItem('insertedFeeling', feeling);
    const hint = qs('#machineHint'); if(hint) hint.textContent = feeling + ' converted into shopping credit.';
    const m = qs('#vendingMachine'); if(m) m.classList.add('machine-flash');
    setTimeout(()=>m && m.classList.remove('machine-flash'), 800);
  });
}

// SHOP
function initShop(){
  const profile = JSON.parse(localStorage.getItem('emotionProfile') || '{}');
  const header = qs('.shop-header p:not(.page-number)');
  const poetic = localStorage.getItem('scanPoetic');
  if(header && poetic) header.textContent = poetic + ' The machine translates this into recommended products.';
  const state = getState();
  const fill = qs('#capacityFill'), text = qs('#capacityText');
  if(fill) fill.style.width = state.capacity + '%'; if(text) text.textContent = state.capacity + '%';
  qsa('.lux-card').forEach(card=>{
    const pay = card.dataset.pay; const sketch = card.querySelector('.product-sketch');
    if(sketch) sketch.innerHTML = getProductSVG(productLibrary[pay]?.art || 'bag');
    card.addEventListener('click',()=> openReflection(card));
  });
}

function openReflection(card){
  let overlay = qs('#purchaseOverlay');
  if(!overlay){ overlay = document.createElement('div'); overlay.id='purchaseOverlay'; overlay.className='purchase-overlay'; document.body.appendChild(overlay); }
  const pay = card.dataset.pay;
  overlay.innerHTML = `<div class="purchase-modal"><p class="page-number">BEFORE CHECKOUT</p><h2>Are you buying the object, or the feeling?</h2><div class="modal-art">${getProductSVG(productLibrary[pay]?.art || 'bag')}</div><p>${card.dataset.effect}</p><div class="modal-actions"><button id="buyFeeling">the feeling</button><button id="buyObject">the object</button><button id="cancelBuy">not now</button></div></div>`;
  overlay.classList.add('show');
  qs('#buyFeeling').onclick = ()=> completePurchase(card, 'feeling');
  qs('#buyObject').onclick = ()=> completePurchase(card, 'object');
  qs('#cancelBuy').onclick = ()=> overlay.classList.remove('show');
}
function completePurchase(card, answer){
  savePurchase(card.dataset); localStorage.setItem('purchaseAnswer', answer); beep(1120,.12,.035); document.body.classList.add('fade-out'); setTimeout(()=>location.href='result.html',520);
}

// RECEIPT
function initReceipt(){
  const state = getState();
  if(qs('#rItem')) qs('#rItem').textContent = state.item;
  if(qs('#rPayment')) qs('#rPayment').textContent = `${state.cost} ${state.pay}`;
  if(qs('#rCapacity')) qs('#rCapacity').textContent = `${state.capacity}%`;
  if(qs('#rEffect')) qs('#rEffect').textContent = 'Temporary effect: ' + state.effect;
  if(qs('#rState')) qs('#rState').textContent = localStorage.getItem('detectedExpression') || 'UNREADABLE';
  if(qs('#rWarning')) qs('#rWarning').textContent = productLibrary[state.pay]?.warning || 'The feeling remains.';
  const art = qs('#receiptArt'); if(art) art.innerHTML = getProductSVG(productLibrary[state.pay]?.art || 'bag');
  const paidMap = {
    sadness:['2 years comparison','late-night loneliness','unfinished crying','small self'],
    loneliness:['unanswered messages','empty rooms','waiting to be chosen','quiet weekends'],
    insecurity:['mirror checking','comparison fatigue','borrowed confidence','fear of being ordinary'],
    silence:['swallowed words','soft apologies','unposted thoughts','a voice kept small'],
    fatigue:['performing wellness','being fine','smiling through it','sleep that did not repair'],
    forgiveness:['old apologies','anger folded neatly','things never said','trying to be good']
  };
  const list = paidMap[state.pay] || paidMap.sadness;
  if(qs('#paidList')) qs('#paidList').innerHTML = list.map(x=>`<li>${x}</li>`).join('');
}

function initAftercare(){
  qsa('[data-aftercare]').forEach(btn=> btn.onclick = ()=>{
    const answer = btn.dataset.aftercare;
    const response = qs('#aftercareResponse');
    if(response) response.innerHTML = `<p><strong>You selected:</strong> ${answer}</p><p>The system recommends another purchase.</p><p class="warning-line">This is the loop: discomfort → product → brief relief → discomfort again.</p>`;
    const finalBtn = qs('#finalBtn'); if(finalBtn) finalBtn.classList.remove('hidden');
  });
}
function initFinal(){
  const reset = qs('#resetBtn'); if(reset) reset.onclick = ()=>localStorage.clear();
}
function initConcept(){
  const main = qs('main');
  if(main && !qs('.concept-upgrade')){
    const block = document.createElement('section');
    block.className='concept-upgrade';
    block.innerHTML = `<h2>Concept statement</h2><p>This project critiques emotional consumerism: the way contemporary platforms and luxury culture transform insecurity, loneliness, fatigue, and desire into purchasing behavior.</p><p>It does not say beauty is wrong. It asks what happens when beauty becomes the easiest substitute for care.</p><p class="red-line smaller">Do not let a machine teach you that every feeling needs to become a transaction.</p>`;
    main.appendChild(block);
  }
}

function getProductSVG(type){
  const svg = {
    bag:`<svg viewBox="0 0 220 180" class="product-svg color-bag"><path d="M54 73 C57 43 78 30 110 30 C142 30 163 43 166 73"/><rect x="43" y="68" width="134" height="88" rx="14"/><path d="M70 92 H152 M79 68 V156 M141 68 V156"/><circle cx="110" cy="112" r="7"/><path class="shade" d="M43 132 C76 150 132 153 177 129"/></svg>`,
    ring:`<svg viewBox="0 0 220 180" class="product-svg color-ring"><ellipse cx="110" cy="92" rx="60" ry="45"/><ellipse cx="110" cy="92" rx="36" ry="25"/><circle cx="160" cy="82" r="9"/><circle cx="58" cy="101" r="5"/><path class="shine" d="M76 54 L88 36 M145 51 L162 33"/></svg>`,
    pouch:`<svg viewBox="0 0 220 180" class="product-svg color-pouch"><rect x="47" y="59" width="126" height="86" rx="18"/><path d="M60 83 H160"/><path d="M78 59 C83 42 96 35 110 35 C124 35 137 42 142 59"/><text x="92" y="119">CC</text></svg>`,
    lipstick:`<svg viewBox="0 0 220 180" class="product-svg color-lipstick"><rect x="87" y="84" width="46" height="68" rx="8"/><path d="M95 84 L105 40 C109 30 119 31 123 40 L133 84"/><path d="M88 106 H132 M75 155 H145"/><path class="shine" d="M123 42 C113 52 107 61 101 73"/></svg>`,
    perfume:`<svg viewBox="0 0 220 180" class="product-svg color-perfume"><rect x="70" y="72" width="80" height="78" rx="14"/><rect x="92" y="45" width="36" height="24" rx="5"/><path d="M84 106 H136 M96 126 H124"/><path class="spray" d="M149 50 C170 38 180 53 164 63 M153 36 C172 26 190 35 193 51"/></svg>`,
    earrings:`<svg viewBox="0 0 220 180" class="product-svg color-earrings"><path d="M78 45 C58 69 62 113 86 126 C110 111 111 67 91 45 Z"/><path d="M137 45 C117 69 121 113 145 126 C169 111 170 67 150 45 Z"/><circle cx="84" cy="39" r="7"/><circle cx="143" cy="39" r="7"/><path class="shine" d="M69 83 C75 91 82 96 92 99 M128 83 C135 91 142 96 151 99"/></svg>`
  };
  return svg[type] || svg.bag;
}

createSoundButton(); createCursor(); if(soundOn) playTinyLoop(isEndingPage()?'ending':'store');
document.addEventListener('DOMContentLoaded',()=>{
  attachSounds();
  const path = location.pathname;
  if(path.includes('index') || path.endsWith('/')) initHome();
  if(path.includes('products')) initShop();
  if(path.includes('result')) initReceipt();
  if(path.includes('aftercare')) initAftercare();
  if(path.includes('final')) initFinal();
  if(path.includes('analysis')) initConcept();
  const resetBtn = qs('#resetBtn'); if(resetBtn) resetBtn.addEventListener('click',()=>{ localStorage.clear(); });
});
