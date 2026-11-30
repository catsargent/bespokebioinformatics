/* Bespoke Bioinformatics — small enhancements. The site works without JavaScript. */
(function () {
  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Testimonials (arrows are hidden automatically when there is only one)
  document.querySelectorAll('.testimonials').forEach(function (box) {
    var slides = box.querySelectorAll('.testimonial');
    if (slides.length < 2) { box.classList.add('single'); return; }
    var i = 0;
    function show(n) {
      slides[i].classList.remove('active');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('active');
    }
    box.querySelector('.t-prev').addEventListener('click', function () { show(i - 1); });
    box.querySelector('.t-next').addEventListener('click', function () { show(i + 1); });
  });

  // Contact form: Cloudflare Turnstile spam check (loaded only when someone starts using the form),
  // then send in the background and show a confirmation message.
  var TURNSTILE_SITEKEY = '0x4AAAAAAGZ37d2oj3fatIHY';

  var loadedAt = Date.now();
  var tsScript = null;
  function loadTurnstile(cb) {
    if (window.turnstile) return cb();
    if (!tsScript) {
      tsScript = document.createElement('script');
      tsScript.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      tsScript.async = true;
      document.head.appendChild(tsScript);
    }
    tsScript.addEventListener('load', cb);
  }

  document.querySelectorAll('form.form').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var widgetId = null, token = '';

    if (TURNSTILE_SITEKEY) {
      var box = document.createElement('div');
      box.className = 'ts-box';
      var anchor = form.querySelector('.consent') || form.querySelector('.actions');
      form.insertBefore(box, anchor);
      form.addEventListener('focusin', function start() {
        form.removeEventListener('focusin', start);
        loadTurnstile(function () {
          widgetId = window.turnstile.render(box, {
            sitekey: TURNSTILE_SITEKEY,
            callback: function (t) { token = t; },
            'expired-callback': function () { token = ''; },
            'error-callback': function () { token = ''; }
          });
        });
      });
    }

    form.addEventListener('submit', function (e) {
      if (!window.fetch) return;           // fall back to normal submission
      e.preventDefault();
      if (TURNSTILE_SITEKEY && !token) {
        status.textContent = 'Please wait a moment for the spam check to finish, then press Submit again.';
        return;
      }
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true; status.textContent = 'Sending…';
      var data = new FormData(form);
      data.append('_e', String(Date.now() - loadedAt));   // ms between page load and submit (anti-spam check)
      if (token) data.set('cf-turnstile-response', token);
      fetch(form.action, { method: 'POST', body: data })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.ok) { form.reset(); status.textContent = 'Thanks for submitting!'; }
          else { status.textContent = 'Sorry, that did not send. Please email me directly.'; }
        })
        .catch(function () { status.textContent = 'Sorry, that did not send. Please email me directly.'; })
        .then(function () {
          btn.disabled = false;
          if (widgetId !== null && window.turnstile) { token = ''; window.turnstile.reset(widgetId); }
        });
    });
  });
})();
