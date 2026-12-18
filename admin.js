const app = document.getElementById('app'), tabs = document.getElementById('tabs');
const sec = ['section', ['men','women','bridal']];
const T = {
  services: [sec,'name','description','price','minutes','photo_url'],
  staff: [sec,'name','role','experience','bio','photo_url',['active',['true','false']]],
  photos: [['section',['home','men','women','bridal','staff']],['place',['header','gallery']],'url','position'],
  offers: [sec,'title','description','old_price','price','photo_url','start_date','end_date'],
  settings: [['key',['about','founder_name','founder_message','founder_photo','open_hour','close_hour']],'value']
};
const check = ({error}) => { if (error) alert(error.message); return !error; };

async function bookings() {
  const res = await db.from('appointments').select('*,services(name),staff(name)').order('date', {ascending:false}).order('time');
  check(res); const data = res.data || [];
  app.innerHTML = `<h2>Appointments</h2><p>${data.filter(a => a.status === 'pending').length} pending, ${data.length} total</p><div class="grid">` + data.map(a =>
    `<article class="card"><h3>${esc(a.name)}</h3><p>${esc(a.phone)}<br>${esc(a.services?.name)} with ${esc(a.staff?.name)}<br>${esc(a.date)} ${esc(a.time)}<br>${esc(a.note)}<br><b>${esc(a.status)}</b></p>` +
    (a.status === 'pending' ? [['accepted','Accept'],['rejected','Not accept']] : a.status === 'accepted' ? [['done','Done'],['not_done','Not done']] : [])
      .map(([s, l]) => `<button data-id="${a.id}" data-s="${s}">${l}</button>`).join('') +
    `<button data-id="${a.id}" data-s="msg">Send WhatsApp</button></article>`).join('') + '</div>';
  app.querySelectorAll('button').forEach(b => b.onclick = async () => {
    const a = data.find(x => x.id == b.dataset.id), s = b.dataset.s === 'msg' ? a.status : b.dataset.s;
    const text = {pending:'we have received your request', accepted:'your appointment is confirmed', rejected:'sorry, we cannot accept this time. Please book another slot', done:'thank you for visiting us', not_done:'your appointment was not completed. Reply to reschedule'}[s];
    const url = `https://wa.me/91${a.phone}?text=` + encodeURIComponent(`Hello ${a.name}, ${text}. ${a.date} ${a.time}, booking ID ${a.code}. Atmosphere Hair & Beauty`);
    if (b.dataset.s === 'msg') return window.open(url);
    const w = window.open('', '_blank');
    if (check(await db.from('appointments').update({status: s}).eq('id', a.id))) { if (w) w.location = url; bookings(); } else w?.close();
  });
}

async function manage(t) {
  const res = await db.from(t).select();
  check(res); const data = res.data || [];
  const field = f => Array.isArray(f) ? `<label>${f[0]}<select name="${f[0]}">${f[1].map(o => `<option>${o}</option>`).join('')}</select></label>`
    : `<input name="${f}" placeholder="${f.replace('_', ' ')}" ${f.endsWith('_date') ? 'type="date" required' : ''}>`;
  app.innerHTML = `<h2>${t}</h2><form>${T[t].map(field).join('')}<label>Upload photo (fills the photo link)<input type="file" accept="image/*"></label><button>Save</button></form><div class="grid">` +
    data.map((r, i) => `<article class="card">${r.url || r.photo_url ? `<img src="${esc(r.url || r.photo_url)}">` : ''}<p><b>${esc(r.name || r.title || r.key || r.place)}</b> ${esc(r.section || r.value)}</p><button data-e="${i}">Edit</button><button data-d="${i}">Delete</button></article>`).join('') + '</div>';
  const f = app.querySelector('form'), file = f.querySelector('[type=file]'), key = t === 'settings' ? 'key' : 'id'; let editing;
  file.onchange = async () => {
    const x = file.files[0]; if (!x) return;
    const path = Date.now() + '-' + x.name.replace(/[^\w.]/g, '');
    if (!check(await db.storage.from('media').upload(path, x))) return;
    const url = db.storage.from('media').getPublicUrl(path).data.publicUrl;
    (f.elements.url || f.elements.photo_url || f.elements.value).value = url; alert('Photo uploaded. Press Save.');
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const d = {}; T[t].forEach(x => { const n = Array.isArray(x) ? x[0] : x; const v = f.elements[n].value; if (v !== '') d[n] = v; else if (editing) d[n] = null; });
    const q = t === 'settings' ? db.from(t).upsert(d) : editing ? db.from(t).update(d).eq('id', editing) : db.from(t).insert(d);
    if (check(await q)) manage(t);
  };
  app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const r = data[b.dataset.e]; editing = r.id; Object.entries(r).forEach(([k, v]) => { if (f.elements[k]) f.elements[k].value = v ?? ''; }); f.scrollIntoView(); });
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { if (confirm('Delete this?') && check(await db.from(t).delete().eq(key, data[b.dataset.d][key]))) manage(t); });
}

async function start() {
  const {data:{session}} = await db.auth.getSession();
  if (!session) {
    app.innerHTML = '<form><h2>Sign in</h2><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password" required><button>Sign in</button></form>';
    app.firstChild.onsubmit = async e => { e.preventDefault(); const r = await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target))); if (r.error) return alert('Sign-in failed: ' + r.error.message); start(); };
    return;
  }
  tabs.innerHTML = ['appointments', ...Object.keys(T), 'logout'].map(x => `<button>${x}</button>`).join('');
  tabs.querySelectorAll('button').forEach(b => b.onclick = async () => { const x = b.textContent; if (x === 'logout') { await db.auth.signOut(); location.reload(); } else x === 'appointments' ? bookings() : manage(x); });
  bookings();
}
start();
