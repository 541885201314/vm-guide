'use strict';

const one = (selector) => document.querySelector(selector);
const url = one('#url');
const shop = url.textContent.trim();
const buttons = [...document.querySelectorAll('[data-copy]')];
const manual = one('#manual');
const toast = one('.toast');
const gateway = one('#gateway');
const dock = one('.dock');
const motion = one('.motion');
const qr = one('#qr-modal');
const qrLink = one('[data-qr]');
const navLinks = [...document.querySelectorAll('nav a')];
const sections = navLinks.map(a => one(a.hash));
let pending = false;
let timer;

function selectAddress() {
  url.focus({preventScroll: true});
  const range = document.createRange();
  range.selectNodeContents(url);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

url.addEventListener('click', selectAddress);
url.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectAddress();
  }
});

async function writeAddress() {
  // Never read the visitor's clipboard. Use the exact visible address only.
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shop);
      return true;
    } catch { /* Some embedded browsers only implement the selection API. */ }
  }
  const active = document.activeElement;
  try {
    selectAddress();
    if (window.getSelection().toString() !== shop || !document.execCommand('copy')) return false;
    window.getSelection().removeAllRanges();
    active?.focus({preventScroll: true});
    return true;
  } catch { return false; }
}

function setCopyState(success) {
  for (const button of buttons) {
    button.classList.toggle('copied', success);
    button.querySelector('span').textContent = success ? '已复制' : button.dataset.label;
  }
  toast.textContent = success ? '链接已复制，请粘贴到浏览器地址栏打开' : '';
}

async function copyAddress() {
  if (pending) return;
  pending = true;
  clearTimeout(timer);
  let ok = false;
  try { ok = await writeAddress(); } catch { /* show the visible fallback */ }
  pending = false;
  setCopyState(ok);
  manual.hidden = ok;
  if (ok) {
    timer = setTimeout(() => setCopyState(false), 3400);
  } else {
    toast.textContent = '未能自动复制，请手动复制上方网址';
    gateway.scrollIntoView({block: 'center', behavior: 'instant'});
    try { selectAddress(); } catch { manual.focus({preventScroll: true}); }
    timer = setTimeout(() => { toast.textContent = ''; }, 3200);
  }
}

for (const button of buttons) {
  button.dataset.label = button.querySelector('span').textContent;
  button.addEventListener('click', copyAddress);
  button.hidden = false;
}

if (typeof qr.showModal === 'function') {
  qrLink.setAttribute('aria-haspopup', 'dialog');
  qrLink.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    qr.showModal();
  });
  one('.close').addEventListener('click', () => qr.close());
  qr.addEventListener('click', event => {
    if (event.target !== qr) return;
    const box = qr.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) qr.close();
  });
  qr.addEventListener('close', () => qrLink.focus({preventScroll:true}));
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function toggleMotion(paused) {
  document.documentElement.classList.toggle('paused', paused);
  document.documentElement.classList.toggle('running', !paused);
  const label = paused ? '播放动画' : '暂停动画';
  motion.title = label;
  motion.setAttribute('aria-label', label);
}
toggleMotion(reducedMotion.matches);
motion.hidden = false;
motion.addEventListener('click', () => toggleMotion(!document.documentElement.classList.contains('paused')));
reducedMotion.addEventListener?.('change', () => toggleMotion(reducedMotion.matches));

const header = one('.header');
let queued = false;
function positionChanged() {
  queued = false;
  const limit = header.offsetHeight + Math.min(140, window.innerHeight * 0.18);
  let current = 0;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= limit) current = i; });
  if (window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2) current = sections.length - 1;
  navLinks.forEach((a, i) => {
    if (current === i) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  const pastEntry = gateway.getBoundingClientRect().bottom < header.offsetHeight;
  dock.hidden = !pastEntry;
  document.body.classList.toggle('has-dock', pastEntry);
}
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(positionChanged);
}
for (const name of ['scroll', 'resize', 'pageshow']) window.addEventListener(name, schedule, {passive:true});
for (const item of document.querySelectorAll('details')) item.addEventListener('toggle', schedule);
positionChanged();
