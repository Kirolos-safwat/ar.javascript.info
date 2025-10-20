(() => {
  const header = document.querySelector('[data-header]');
  const nav = document.querySelector('[data-nav]');
  const navToggle = document.querySelector('[data-nav-toggle]');
  const navList = document.querySelector('[data-nav-list]');
  const navLinks = document.querySelectorAll('[data-nav-link]');
  const toTop = document.querySelector('[data-to-top]');
  const yearEl = document.querySelector('[data-year]');
  const form = document.getElementById('booking-form');
  const success = document.getElementById('booking-success');
  const summaryEl = document.querySelector('[data-summary]');
  const emailBtn = document.querySelector('[data-email-confirm]');
  const copyBtn = document.querySelector('[data-copy-confirmation]');

  // Year
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Sticky header shadow
  const onScroll = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    header?.classList.toggle('is-scrolled', y > 8);
    toTop?.classList.toggle('is-visible', y > 500);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile nav toggle
  if (navToggle && navList) {
    navToggle.addEventListener('click', () => {
      const open = navList.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.forEach(link => link.addEventListener('click', () => {
      navList.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  // Active link highlight by section
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  if (sections.length && navLinks.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const id = entry.target.getAttribute('id');
        if (!id) return;
        const link = document.querySelector(`a[href="#${id}"]`);
        if (link) {
          if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-55% 0px -40% 0px', threshold: 0.01 });
    sections.forEach(s => observer.observe(s));
  }

  // Back to top
  toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Booking form logic
  const setDateMinToday = () => {
    const date = document.getElementById('date');
    if (!date) return;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    date.setAttribute('min', `${yyyy}-${mm}-${dd}`);
  };
  setDateMinToday();

  const getField = (id) => /** @type {HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null} */(document.getElementById(id));

  const validators = {
    name: (v) => v.trim().length >= 2,
    phone: (v) => /[0-9]{7,}/.test(v.replace(/[^0-9]/g, '')),
    email: (v) => !v || /.+@.+\..+/.test(v),
    service: (v) => Boolean(v),
    date: (v) => Boolean(v),
    time: (v) => Boolean(v),
    consent: () => /** checkbox checked handled separately */ true,
  };

  const showError = (id, msg) => {
    const el = document.querySelector(`[data-error-for="${id}"]`);
    if (el) el.textContent = msg || '';
  };

  const persistBasics = () => {
    try {
      const basics = { name: getField('name')?.value || '', phone: getField('phone')?.value || '', email: getField('email')?.value || '' };
      localStorage.setItem('barber.basics', JSON.stringify(basics));
    } catch {}
  };
  const loadBasics = () => {
    try {
      const raw = localStorage.getItem('barber.basics');
      if (!raw) return;
      const basics = JSON.parse(raw);
      if (basics.name) getField('name').value = basics.name;
      if (basics.phone) getField('phone').value = basics.phone;
      if (basics.email) getField('email').value = basics.email;
    } catch {}
  };
  loadBasics();

  const buildSummary = (data) => {
    const parts = [];
    parts.push(`Name: ${data.name}`);
    parts.push(`Phone: ${data.phone}`);
    if (data.email) parts.push(`Email: ${data.email}`);
    parts.push(`Service: ${data.service}`);
    parts.push(`When: ${data.date} at ${data.time}`);
    if (data.barber) parts.push(`Barber: ${data.barber}`);
    if (data.notes) parts.push(`Notes: ${data.notes}`);
    parts.push('Location: 123 Main St, Your City');
    return parts.join('\n');
  };

  form?.addEventListener('submit', (e) => {
    e.preventDefault();

    const data = {
      name: getField('name')?.value?.trim() || '',
      phone: getField('phone')?.value?.trim() || '',
      email: getField('email')?.value?.trim() || '',
      service: /** @type {HTMLSelectElement} */ (getField('service'))?.value || '',
      date: getField('date')?.value || '',
      time: getField('time')?.value || '',
      barber: getField('barber')?.value?.trim() || '',
      notes: /** @type {HTMLTextAreaElement} */ (getField('notes'))?.value?.trim() || '',
      consent: /** @type {HTMLInputElement} */ (getField('consent'))?.checked || false,
    };

    let ok = true;
    for (const [id, validator] of Object.entries(validators)) {
      const input = getField(id);
      if (!input) continue;
      const valid = validator(id === 'consent' ? '' : /** @type {HTMLInputElement} */(input).value);
      if (id === 'consent') {
        if (!data.consent) { ok = false; showError('consent', 'Please accept to continue'); }
        else showError('consent', '');
      } else if (!valid) {
        ok = false;
        const msgs = {
          name: 'Please enter your full name',
          phone: 'Enter a valid phone number',
          email: 'Enter a valid email address',
          service: 'Select a service',
          date: 'Choose a date',
          time: 'Choose a time',
        };
        showError(id, msgs[id] || 'Please fill out this field');
      } else showError(id, '');
    }
    if (!ok) return;

    persistBasics();

    const summary = buildSummary(data);
    if (summaryEl) summaryEl.textContent = summary;
    success?.removeAttribute('hidden');
    success?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Prepare email link
    const subject = encodeURIComponent(`Booking: ${data.service} on ${data.date} at ${data.time}`);
    const body = encodeURIComponent(summary + '\n\n— Sent from Sharp & Clean barber site');
    emailBtn?.setAttribute('href', `mailto:${data.email || 'hello@sharpandclean.example'}?subject=${subject}&body=${body}`);
  });

  copyBtn?.addEventListener('click', async () => {
    if (!summaryEl) return;
    try {
      await navigator.clipboard.writeText(summaryEl.textContent || '');
      copyBtn.textContent = 'Copied!';
      setTimeout(() => (copyBtn.textContent = 'Copy details'), 2000);
    } catch {}
  });
})();
