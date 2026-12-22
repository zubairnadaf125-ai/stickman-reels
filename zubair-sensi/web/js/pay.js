// The membership sheet: pay by QR, send the screenshot, type the code. The owner makes the codes in the same place.
import { $, h, fill, icon, toast } from './dom.js';
import { plan, member, till, owner, enter, issue, phoneCode, cleanPhone, niceDay, payLink } from './member.js';

export async function openPay({ copy, done }) {
  const d = $('#own'), me = await phoneCode(), say = async (t, ok) => toast(await copy(t) ? ok : 'Copy nahi hua.');
  const top = t => h('div', { class: 'head-row' }, h('h2', { id: 'own-title' }, t), h('button', { type: 'button', class: 'round', 'aria-label': 'Band karo', onclick: () => d.close() }, icon('close')));
  const note = h('p', { class: 'about', role: 'status', hidden: true, style: { margin: 0 } }), tell = t => { note.textContent = t; note.hidden = false; };
  const box = h('input', { name: 'code', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'SX1...' });
  const customer = () => h('form', { method: 'dialog', onsubmit: async e => {
    e.preventDefault(); const r = await enter(box.value);
    if (r === 'owner') return paint();
    if (r === 'ok') { d.close(); done(); return toast(`Membership chalu hai, ${niceDay(till())} tak.`); }
    tell(r === 'old' ? 'Is code ka samay khatam ho gaya hai. Naya code lo.' : 'Ye code is phone ka nahi hai. Poora code copy karke daalo.');
  } }, top('Membership'),
    h('p', { class: 'price' }, h('b', null, '₹' + plan.price), ` ${plan.days} din ke liye. Long Range Headshot khul jayega.`),
    till() > 0 && h('p', { style: { margin: 0 } }, member() ? `Membership ${niceDay(till())} tak chalu hai.` : `Membership ${niceDay(till())} ko khatam ho gayi.`),
    h('img', { class: 'qr', src: plan.qr, alt: 'Payment ka QR code' }),
    payLink() && h('div', { class: 'pair' }, h('a', { class: 'btn hot', href: payLink() }, 'UPI app kholo'), h('button', { type: 'button', class: 'btn', onclick: () => say(plan.upi, 'UPI ID copy ho gayi.') }, 'UPI ID copy')),
    h('ol', { class: 'steps' }, h('li', null, `₹${plan.price} bhejo aur screenshot lo.`), h('li', null, 'Screenshot aur ye phone code hume bhejo: ', h('b', { class: 'code' }, me)), h('li', null, 'Payment check hone par unlock code milega. Use neeche daalo.')),
    h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn', onclick: () => say(`Sensi X membership. Phone code: ${me}`, 'Phone code copy ho gaya.') }, 'Code copy'), h('a', { class: 'btn', href: plan.contact, target: '_blank', rel: 'noopener noreferrer' }, 'Screenshot bhejo')),
    h('label', null, h('span', null, 'Unlock code'), box), note, h('button', { class: 'btn hot' }, 'Unlock karo'),
    h('p', { class: 'about', style: { margin: 0 } }, 'Code sirf isi phone par chalta hai. Koi bhi setting 100% headshot ki guarantee nahi deti.'));
  const boss = () => {
    const who = h('input', { name: 'who', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCD-2345' }), out = h('div', { class: 'made' });
    return h('form', { method: 'dialog', onsubmit: async e => {
      e.preventDefault(); const p = cleanPhone(who.value.replace(/.*code:/i, '')); if (!p) return tell('Phone code 8 akshar ka hota hai, jaise ABCD-2345.');
      const { code, day } = await issue(p, +new FormData(e.target).get('months')); note.hidden = true;
      const msg = `Sensi X membership, ${niceDay(day)} tak.\nUnlock code:\n${code}`;
      fill(out, h('p', { style: { margin: 0 } }, `${p} ka code, ${niceDay(day)} tak:`), h('p', { class: 'code long' }, code), h('button', { type: 'button', class: 'btn hot', onclick: () => say(msg, 'Code copy ho gaya. Ab bhej do.') }, 'Code copy karo'));
    } }, top('Owner: code banao'), h('p', { style: { margin: 0 } }, 'Pehle apne UPI app me dekho ki paise sach me aaye. Sirf screenshot par bharosa mat karo.'),
      h('label', null, h('span', null, 'Unka phone code'), who),
      h('fieldset', null, h('legend', null, 'Kitne mahine'), h('div', { class: 'chips' }, [1, 3, 6, 12].map(m => h('label', { class: 'chip' }, h('input', { type: 'radio', name: 'months', value: m, checked: m === 1 }), h('span', null, m))))),
      note, h('button', { class: 'btn' }, 'Code banao'), out);
  };
  const paint = () => { note.hidden = true; fill(d, owner() ? boss() : customer()); done(); };
  paint(); if (!d.open) d.showModal(); d.scrollTop = 0;
}
