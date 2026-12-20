const page = document.body.dataset.page, app = document.getElementById('app');
const names = {home:'Your Beauty, Our Passion.', men:'Men’s Salon', women:'Women’s Salon', bridal:'Bridal Studio', staff:'Meet Our Experts'};
const get = async q => (await q).data || [];
(async () => {
  const sec = ['men','women','bridal'].includes(page);
  const today = new Date().toLocaleDateString('en-CA');
  const [photos, services, staff, offers, settings] = await Promise.all([
    get(db.from('photos').select().order('position')), get(db.from('services').select().order('name')),
    get(db.from('staff').select().eq('active', true)), get(db.from('offers').select().lte('start_date', today).gte('end_date', today)),
    get(db.from('settings').select())]);
  const S = Object.fromEntries(settings.map(r => [r.key, r.value]));
  const slides = photos.filter(p => p.place === 'header' && p.section === page);
  const gallery = photos.filter(p => p.place === 'gallery' && (page === 'home' || p.section === page));
  const img = u => u ? `<img src="${esc(u)}" alt="" loading="lazy">` : '';
  const block = (title, html) => html ? `<section><h2>${title}</h2>${html}</section>` : '';
  const grid = (list, fn) => list.length ? `<div class="grid">${list.map(x => `<article class="card">${fn(x)}</article>`).join('')}</div>` : '';
  const people = staff.filter(s => page === 'staff' || s.section === page);
  const person = s => `${img(s.photo_url)}<h3>${esc(s.name)}</h3><p>${esc(s.role)}, ${esc(s.experience)}<br>${esc(s.bio)}</p>`;
  app.innerHTML = `<header class="hero">${slides.map(p => img(p.url)).join('')}<div><h1>${names[page]}</h1><a class="btn" href="${sec ? '#book' : 'women.html#book'}">Book appointment</a><a class="btn" href="${sec ? '#services' : 'men.html#services'}">Explore services</a></div></header>` +
   (page === 'staff' ? ['men','women','bridal'].map(k => block(names[k] + ' team', grid(people.filter(s => s.section === k), person))).join('') : '') +
   (page === 'home' ? block('Our salon', `<p>${esc(S.about || 'A hair and beauty salon on A.T. Road, Digboi.')}</p><p><a class="btn" href="men.html">Men</a><a class="btn" href="women.html">Women</a><a class="btn" href="bridal.html">Bridal</a></p>`) +
     block('Meet our founder', `${img(S.founder_photo)}<h3>${esc(S.founder_name || '[Owner name]')}</h3><p>${esc(S.founder_message || '[Owner’s message]')}</p>`.replace('<img ', '<img style="max-width:320px;width:100%" ')) : '') +
   `<div id="services">${sec ? block('Services', grid(services.filter(s => s.section === page), s => `${img(s.photo_url)}<h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><p><b>${s.price == null ? 'Call for price' : '₹' + esc(s.price)}</b>${s.minutes ? ', ' + esc(s.minutes) + ' min' : ''}</p><a href="#book" class="btn" data-book="${s.id}">Book now</a>`) || '<p>Services will be listed soon. Call us to book.</p>') : ''}</div>` +
   block('Offers', grid(offers.filter(o => page === 'home' || o.section === page), o => `${img(o.photo_url)}<h3>${esc(o.title)}</h3><p>${esc(o.description)}</p><p>${o.old_price ? '<s>₹' + esc(o.old_price) + '</s> ' : ''}${o.price != null ? '<b>₹' + esc(o.price) + '</b>' : ''}</p><a class="btn" href="${esc(o.section)}.html#book">Book now</a>`)) +
   (sec ? block('Your team', grid(people, person)) : '') +
   block('Gallery', gallery.length ? `<div class="strip">${gallery.map(p => `<a href="${esc(p.url)}" target="_blank">${img(p.url)}</a>`).join('')}</div>` : '') +
   (sec ? `<section id="book"><h2>Book an appointment</h2><form id="f">
     <select name="service_id" required><option value="">Choose service</option>${services.filter(s => s.section === page).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
     <select name="staff_id" required><option value="">Choose expert</option>${people.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
     <input type="date" name="date" min="${today}" required><select name="time" required><option value="">Choose time</option></select>
     <input name="name" placeholder="Full name" required maxlength="80"><input name="phone" type="tel" placeholder="WhatsApp number (10 digits)" pattern="[0-9]{10}" required>
     <input name="email" type="email" placeholder="Email (optional)"><textarea name="note" placeholder="Special instructions" maxlength="500"></textarea><button>Confirm appointment</button></form><p id="msg" role="status"></p></section>` : '');

  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  let i = 0; const h = app.querySelectorAll('.hero img'); h[0]?.classList.add('on');
  setInterval(() => { if (h.length > 1) { h[i].classList.remove('on'); i = (i + 1) % h.length; h[i].classList.add('on'); } }, 4000);
  const f = document.getElementById('f'); if (!f) return;
  app.querySelectorAll('[data-book]').forEach(b => b.onclick = () => f.service_id.value = b.dataset.book);
  const slots = async () => {
    if (!f.staff_id.value || !f.date.value) return;
    const taken = (await get(db.rpc('taken_slots', {s: +f.staff_id.value, d: f.date.value}))).map(String);
    let o = '<option value="">Choose time</option>';
    for (let t = +(S.open_hour || 10); t < +(S.close_hour || 19); t++) {
      const v = String(t).padStart(2, '0') + ':00';
      if (!taken.includes(v) && new Date(`${f.date.value}T${v}`) > new Date()) o += `<option>${v}</option>`;
    }
    f.time.innerHTML = o;
  };
  f.staff_id.onchange = f.date.onchange = slots;
  f.onsubmit = async e => {
    e.preventDefault(); const btn = f.querySelector('button'); btn.disabled = true;
    const d = Object.fromEntries(new FormData(f)); d.code = 'AT-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const {error} = await db.from('appointments').insert(d);
    document.getElementById('msg').textContent = error ? 'Not booked. That time may be taken; choose another or call us.' : `Request sent. Booking ID ${d.code}. We will confirm on WhatsApp.`;
    btn.disabled = false; if (!error) f.reset();
  };
})();
