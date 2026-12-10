/* Hewitt Properties – site script (no build step, no libraries) */
(function () {
  'use strict';

  /* ---- Mobile menu ---- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---- Lazy map iframe: only loads when it scrolls near the screen ---- */
  var frames = document.querySelectorAll('iframe[data-src]');
  function load(f) {
    if (!f.getAttribute('data-src')) return;
    f.src = f.getAttribute('data-src');
    f.removeAttribute('data-src');
  }
  if (frames.length) {
    if (!('IntersectionObserver' in window)) {
      frames.forEach(load);
    } else {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              load(en.target);
              io.unobserve(en.target);
            }
          });
        },
        { rootMargin: '200px 0px' }
      );
      frames.forEach(function (f) {
        io.observe(f);
      });
    }
  }

  /* ---- Enquiry form (enquire.htm) ---- */
  var form = document.getElementById('enquire-form');
  if (!form) return;

  var EMAIL_TO = form.getAttribute('data-mailto') || 'peter@hewprop.co.uk';
  var status = document.getElementById('form-status');
  var INTEREST = {
    unit: 'Business unit',
    office: 'Managed office',
    phone: 'Phone & reception services',
    virtual: 'Virtual office',
  };
  var TIMING = { now: 'Now', '1-2m': '1–2 months', later: 'Later' };

  function field(el) {
    return el.closest('.field');
  }
  function setErr(name, msg) {
    var el = form.querySelector('[name="' + name + '"]');
    var f = el && field(el);
    if (!f) return;
    f.classList.toggle('invalid', !!msg);
    var e = f.querySelector('.err');
    if (e) e.textContent = msg || '';
  }
  function val(name) {
    var els = form.querySelectorAll('[name="' + name + '"]');
    if (!els.length) return '';
    if (els[0].type === 'radio') {
      for (var i = 0; i < els.length; i++) if (els[i].checked) return els[i].value;
      return '';
    }
    return (els[0].value || '').trim();
  }

  function validate() {
    var ok = true,
      first = null;
    function bad(name, msg) {
      setErr(name, msg);
      if (ok) first = name;
      ok = false;
    }
    ['name', 'phone', 'email', 'interest', 'timing'].forEach(function (n) {
      setErr(n, '');
    });

    if (val('name').length < 2) bad('name', 'Please enter your name.');
    var phone = val('phone').replace(/[\s()-]/g, '');
    if (!phone) bad('phone', 'Please enter a phone number so we can call you back.');
    else if (!/^(\+44|0044|0)\d{9,10}$/.test(phone))
      bad('phone', 'Please enter a UK phone number, e.g. 07700 900123 or 01695 680000.');
    var email = val('email');
    if (!email) bad('email', 'Please enter your email address.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      bad('email', 'Please check your email address.');
    if (!val('interest')) bad('interest', 'Please choose what you are interested in.');
    if (!val('timing')) bad('timing', 'Please tell us roughly when you need it.');

    if (!ok && first) {
      var el = form.querySelector('[name="' + first + '"]');
      if (el) {
        el.focus({ preventScroll: true });
        field(el).scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    return ok;
  }

  function summary() {
    return [
      'Name: ' + val('name'),
      'Business name: ' + (val('company') || 'not given'),
      'Phone: ' + val('phone'),
      'Email: ' + val('email'),
      'Interested in: ' + (INTEREST[val('interest')] || val('interest')),
      'Size or number of people: ' + (val('size') || 'not given'),
      'When needed: ' + (TIMING[val('timing')] || val('timing')),
      '',
      'Notes:',
      val('notes') || '(none)',
    ].join('\n');
  }

  function subject() {
    return 'Website enquiry – ' + (INTEREST[val('interest')] || 'enquiry') + ' – ' + val('name');
  }

  function show(kind, html) {
    status.className = 'form-status show ' + kind;
    status.innerHTML = html;
    status.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // No form service yet: open the visitor's email app with the enquiry filled in.
  function mailtoFallback() {
    var body = 'Hello,\n\nPlease see my enquiry from the website:\n\n' + summary() + '\n\nThanks';
    window.location.href =
      'mailto:' +
      EMAIL_TO +
      '?subject=' +
      encodeURIComponent(subject()) +
      '&body=' +
      encodeURIComponent(body);
    show(
      'ok',
      'Your email app should now open with your enquiry filled in – just press <b>Send</b>. ' +
        'If nothing opened, please call <a href="tel:+441695680000">01695 680000</a> or email ' +
        '<a href="mailto:' +
        EMAIL_TO +
        '">' +
        EMAIL_TO +
        '</a>.'
    );
  }

  form.addEventListener('input', function (e) {
    var f = field(e.target);
    if (f && f.classList.contains('invalid')) f.classList.remove('invalid');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var trap = form.querySelector('.hp input');
    if (trap && trap.value) return; // spam trap
    if (!validate()) {
      show('bad', 'Please check the highlighted fields.');
      return;
    }

    var endpoint = (form.getAttribute('data-endpoint') || '').trim();
    if (!endpoint) {
      mailtoFallback();
      return;
    }

    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    var data = new FormData(form);
    data.append('_subject', subject());
    data.append('summary', summary());
    fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.reset();
        show(
          'ok',
          'Thanks – your enquiry has been sent. We’ll get back to you with availability and prices.'
        );
      })
      .catch(function () {
        mailtoFallback();
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = 'Send enquiry';
      });
  });
})();
