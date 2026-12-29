{
  // The app's invite codes (INVITE_CODE_RE in the app): no 0 or O, no 1 or I.
  const CODE = /^TABLE-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
  const code = (new URLSearchParams(location.search).get('code') || '').trim().toUpperCase();

  // Anything else keeps the "missing its code" view.
  if (CODE.test(code)) {
    const $ = (id) => document.getElementById(id);
    const el = $('code');
    $('missing').hidden = true;
    $('invite').hidden = false;
    el.textContent = code;
    $('open').href = `tablematch://join/${code}`;

    // Shrink a code that is wider than its card.
    const fit = () => {
      el.style.fontSize = '';
      if (el.scrollWidth > el.clientWidth) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = `${Math.floor(size * el.clientWidth / el.scrollWidth * 10) / 10}px`;
      }
    };
    fit();
    document.fonts?.load('600 1em Fraunces').then(fit, () => {});
    addEventListener('resize', fit);

    const copy = $('copy');
    const help = $('copy-help');
    const status = $('copy-status');
    let timer;
    const say = (text) => {
      status.textContent = '';
      setTimeout(() => { status.textContent = text; }, 50);
    };
    const copied = () => {
      help.hidden = true;
      copy.textContent = 'Copied';
      say('Code copied.');
      clearTimeout(timer);
      timer = setTimeout(() => { copy.textContent = 'Copy code'; }, 2500);
    };
    // Some in-app browsers block the clipboard: select the code and try the older way.
    const fallback = () => {
      const selection = getSelection();
      selection.selectAllChildren(el);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* shown below */ }
      if (ok) {
        selection.removeAllRanges();
        copied();
      } else {
        help.hidden = false;
        say(help.textContent);
      }
    };
    copy.addEventListener('click', () => {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(copied, fallback);
      else fallback();
    });
  }
}
