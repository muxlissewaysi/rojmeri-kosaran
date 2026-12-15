// Small, self-contained About Me panel. This does not access or modify the database.
(() => {
  function mountAboutMe() {
    if (document.getElementById('kosaran-about-widget')) return;

    const widget = document.createElement('div');
    widget.id = 'kosaran-about-widget';
    widget.className = 'kosaran-about-widget';
    widget.dir = 'rtl';
    widget.innerHTML = `
      <section id="kosaran-about-panel" class="kosaran-about-panel" role="dialog" aria-modal="false" aria-labelledby="kosaran-about-heading" hidden>
        <div class="kosaran-about-panel-top">
          <h2 id="kosaran-about-heading">دەربارەی من</h2>
          <button class="kosaran-about-close" type="button" aria-label="داخستن">×</button>
        </div>
        <div class="kosaran-about-portrait-wrap">
          <img id="kosaran-about-picture" class="kosaran-about-portrait" src="/about-me-photo.jpg" alt="وێنەی مخلیص عولا بایز حمد" width="134" height="158" loading="lazy">
        </div>
        <div class="kosaran-about-details">
          <p><span class="kosaran-about-label">ناو :</span> <span id="kosaran-about-name">مخلیص عولا بایز حمد</span></p>
          <p><span class="kosaran-about-label">ژ.م :</span> <a id="kosaran-about-phone" href="tel:07725424332" dir="ltr">07725424332</a></p>
          <p><span class="kosaran-about-label">ئیمەیل :</span> <a id="kosaran-about-email" href="mailto:Mukhlisawla@gmail.com" dir="ltr">Mukhlisawla@gmail.com</a></p>
        </div>
      </section>
      <button id="kosaran-about-toggle" class="kosaran-about-toggle" type="button" aria-controls="kosaran-about-panel" aria-expanded="false">دەربارەی من</button>
    `;

    document.body.appendChild(widget);
    refreshAboutMe();
    const panel = widget.querySelector('#kosaran-about-panel');
    const toggle = widget.querySelector('#kosaran-about-toggle');
    const close = widget.querySelector('.kosaran-about-close');

    const setOpen = (open) => {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) close.focus({ preventScroll: true });
      else toggle.focus({ preventScroll: true });
    };
    toggle.addEventListener('click', () => setOpen(panel.hidden));
    close.addEventListener('click', () => setOpen(false));
  }

  // Always render untrusted profile values as text, not HTML.
  async function refreshAboutMe() {
    try {
      const response = await fetch('/api/about-me', { cache: 'no-store' });
      if (!response.ok) return;
      const profile = await response.json();
      const widget = document.getElementById('kosaran-about-widget');
      if (!widget) return;
      const image = widget.querySelector('#kosaran-about-picture');
      const name = widget.querySelector('#kosaran-about-name');
      const phone = widget.querySelector('#kosaran-about-phone');
      const email = widget.querySelector('#kosaran-about-email');
      image.src = profile.image || '/about-me-photo.jpg';
      image.alt = `وێنەی ${profile.name}`;
      name.textContent = profile.name;
      phone.textContent = profile.phone;
      phone.href = 'tel:' + (profile.phone || '').replace(/[^0-9+]/g, '');
      email.textContent = profile.email;
      email.href = 'mailto:' + encodeURIComponent(profile.email || '');
    } catch (error) { console.error('About Me could not be updated:', error); }
  }
  document.addEventListener('kosaran-about-updated', refreshAboutMe);

  // The existing app switches between login, staff and admin by replacing body HTML.
  // Keep this independent widget available on each screen without touching app.js.
  mountAboutMe();
  const observer = new MutationObserver(() => {
    if (!document.getElementById('kosaran-about-widget')) mountAboutMe();
  });
  observer.observe(document.body, { childList: true });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const panel = document.getElementById('kosaran-about-panel');
    const toggle = document.getElementById('kosaran-about-toggle');
    if (panel && toggle && !panel.hidden) {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus({ preventScroll: true });
    }
  });
  document.addEventListener('pointerdown', (event) => {
    const widget = document.getElementById('kosaran-about-widget');
    if (!widget || widget.contains(event.target)) return;
    const panel = widget.querySelector('#kosaran-about-panel');
    const toggle = widget.querySelector('#kosaran-about-toggle');
    if (panel && !panel.hidden) {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
})();
