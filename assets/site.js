{
  // The deck. The other three people's answers are fixed; four at a table need three yeses.
  const places = [
    { name: 'Comal & Lime', kind: 'Mexican, $', img: 'tacos', alt: 'Tacos with lime', others: 2 },
    { name: 'Charcoal Table', kind: 'Korean barbecue, $$$', img: 'kbbq', alt: 'Marinated beef on a grill', others: 1 },
    { name: 'Nonna Ida’s', kind: 'Italian, $$', img: 'pasta', alt: 'Pasta with ragù', others: 3 },
    { name: 'Lemongrass Alley', kind: 'Thai, $$', img: 'thai', alt: 'A Thai noodle dish', others: 2 },
    { name: 'Golden Pleat', kind: 'Dumplings, $', img: 'dumplings', alt: 'Dumplings in a steamer', others: 3 },
  ];
  const NEEDED = 3;
  const deck = document.getElementById('deck');
  const choices = document.getElementById('choices');
  const result = document.getElementById('result');
  const after = document.getElementById('after');
  const intro = result.textContent;
  let at, agreed, began;
  let joined = false;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const photo = (p, alt) => {
    const i = el('img');
    i.src = `assets/img/${p.img}.webp`;
    i.alt = alt;
    i.draggable = false;
    return i;
  };

  function card(p, cls) {
    const c = el('article', `card ${cls}`);
    const info = el('div', 'info');
    info.append(el('h3', '', p.name), el('p', '', p.kind));
    c.append(photo(p, p.alt), info, el('span', 'stamp go', 'Go'), el('span', 'stamp skip', 'Skip'));
    c.querySelectorAll('.stamp').forEach((s) => s.setAttribute('aria-hidden', 'true'));
    return c;
  }

  function lean(c, x) {
    c.style.transform = x ? `translateX(${x}px) rotate(${x / 18}deg)` : '';
    c.querySelector('.stamp.go').style.opacity = Math.min(1, Math.max(0, x / 70));
    c.querySelector('.stamp.skip').style.opacity = Math.min(1, Math.max(0, -x / 70));
  }

  function deal() {
    deck.querySelectorAll('.card:not(.out),.summary').forEach((n) => n.remove());
    if (at === places.length) return finish();
    const top = card(places[at], 'top');
    if (places[at + 1]) {
      const under = card(places[at + 1], 'next');
      under.setAttribute('aria-hidden', 'true');
      deck.prepend(under);
      under.after(top);
    } else deck.prepend(top);

    let from = null;
    top.addEventListener('pointerdown', (e) => {
      from = e.clientX;
      top.setPointerCapture(e.pointerId);
      top.classList.add('drag');
    });
    top.addEventListener('pointermove', (e) => { if (from !== null) lean(top, e.clientX - from); });
    const drop = (e) => {
      if (from === null) return;
      const x = e.type === 'pointerup' ? e.clientX - from : 0;
      from = null;
      top.classList.remove('drag');
      if (Math.abs(x) > 80) vote(x > 0 ? 'go' : 'skip'); else lean(top, 0);
    };
    top.addEventListener('pointerup', drop);
    top.addEventListener('pointercancel', drop);
  }

  function vote(answer) {
    if (at >= places.length) return;
    began ??= Date.now();
    const p = places[at];
    const yes = p.others + (answer === 'go' ? 1 : 0);
    const top = deck.querySelector('.card.top');
    top.classList.replace('top', 'out');
    lean(top, answer === 'go' ? 420 : -420);
    setTimeout(() => top.remove(), 460);

    const on = yes >= NEEDED;
    if (on) agreed.push({ ...p, yes });
    result.replaceChildren(el('strong', '', on ? 'On the list!' : 'Not on the list.'), `${yes} of 4 want to go to ${p.name}.`);
    at += 1;
    deal();
  }

  function finish() {
    choices.hidden = true;
    if (after && !joined) after.hidden = false;
    const secs = Math.max(1, Math.round((Date.now() - began) / 1000));
    const s = el('div', 'summary');
    const title = el('h3', '', 'Your table’s list');
    title.tabIndex = -1;
    const ul = el('ul');
    for (const p of agreed) {
      const li = el('li');
      const t = el('div');
      t.append(el('b', '', p.name), el('span', '', `${p.yes} of 4 want to go`));
      li.append(photo(p, ''), t);
      ul.append(li);
    }
    const again = el('button', '', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => { start(); choices.querySelector('.go').focus({ preventScroll: true }); });
    s.append(title, ul, again);
    deck.prepend(s);
    result.replaceChildren(el('strong', '', `${agreed.length} places your table agrees on.`), secs < 60 ? `${secs} ${secs === 1 ? 'second' : 'seconds'}, zero messages.` : 'Zero messages.');
    title.focus({ preventScroll: true });
  }

  function start() {
    at = 0;
    agreed = [];
    began = null;
    choices.hidden = false;
    if (after) after.hidden = true;
    result.textContent = intro;
    deal();
  }

  choices.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vote]');
    if (b) vote(b.dataset.vote);
  });
  start();

  // Email box. Without this script, or if Kit can't be reached this way, the form posts normally
  // and Kit shows its own page.
  for (const form of document.querySelectorAll('.signup')) {
    const status = form.querySelector('.status');
    const button = form.querySelector('button');
    const input = form.querySelector('input');
    const label = button.textContent;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      button.disabled = true;
      button.textContent = 'Sending…';
      status.textContent = '';
      input.removeAttribute('aria-invalid');
      let reply = null;
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        reply = await r.json();
      } catch { /* handled below */ }
      button.disabled = false;
      button.textContent = label;
      if (reply?.status === 'success') {
        joined = true;
        if (after) after.hidden = true;
        for (const f of document.querySelectorAll('.signup')) {
          f.classList.add('done');
          f.querySelector('.status').textContent = 'Check your inbox and tap the link to confirm. We’ll email you when TableMatch is out.';
        }
        status.focus({ preventScroll: true });
      } else if (reply?.status === 'failed') {
        status.textContent = 'That address didn’t work. Check it and try again.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
      } else if (!navigator.onLine) {
        status.textContent = 'You’re offline. Check your connection and try again.';
      } else {
        form.submit();
      }
    });
  }
}
