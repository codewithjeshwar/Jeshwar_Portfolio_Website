/**
 * JESHWAR D — PORTFOLIO
 * main.js — Core UI logic: navbar, typing animation, scroll reveals, counter, form
 */

'use strict';

// ── Config ──────────────────────────────────────────────────────────────────
const CONFIG = {
  typingPhrases: [
    'Java Backend Developer',
    'Spring Boot Developer',
    'Angular Developer',
    'REST API Developer',
    'Full Stack Developer',
    'Microservices Expert',
    'Problem Solver',
  ],
  typingSpeed:   80,
  erasingSpeed:  40,
  typingDelay:   1800,
  supabaseUrl:   window.SUPABASE_URL   || '',
  supabaseKey:   window.SUPABASE_ANON_KEY || '',
};

// ── DOM References ───────────────────────────────────────────────────────────
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

// ════════════════════════════════════════════════════════════════════════════
//  PAGE LOADER
// ════════════════════════════════════════════════════════════════════════════
(function initLoader() {
  const loader = $('#pageLoader');
  if (!loader) return;
  window.addEventListener('load', () => {
    setTimeout(() => {
      loader.classList.add('hidden');
      loader.addEventListener('transitionend', () => loader.remove(), { once: true });
    }, 1600);
  });
})();

// ════════════════════════════════════════════════════════════════════════════
//  FOOTER YEAR
// ════════════════════════════════════════════════════════════════════════════
(function setYear() {
  const el = $('#footerYear');
  if (el) el.textContent = new Date().getFullYear();
})();

// ════════════════════════════════════════════════════════════════════════════
//  NAVBAR — scroll effect + mobile hamburger + active links
// ════════════════════════════════════════════════════════════════════════════
(function initNavbar() {
  const nav       = $('#navbar');
  const hamburger = $('#hamburger');
  const mobileNav = $('#mobileNav');
  const links     = $$('.navbar__link');
  const sections  = $$('section[id]');
  if (!nav) return;

  // Scroll → add .scrolled
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
    updateActiveLink();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hamburger toggle
  hamburger?.addEventListener('click', () => {
    const isOpen = mobileNav.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', isOpen);
    // Animate hamburger lines
    const spans = $$('span', hamburger);
    if (isOpen) {
      spans[0].style.transform = 'translateY(7px) rotate(45deg)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'translateY(-7px) rotate(-45deg)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  // Close mobile nav on link click
  $$('.navbar__link, .navbar__mobile a').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav?.classList.remove('open');
      hamburger?.setAttribute('aria-expanded', 'false');
      const spans = $$('span', hamburger);
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });

  // Active section highlight
  function updateActiveLink() {
    const scrollY = window.scrollY;
    let current = '';
    sections.forEach(section => {
      const top    = section.offsetTop - 120;
      const height = section.offsetHeight;
      if (scrollY >= top && scrollY < top + height) {
        current = section.getAttribute('id');
      }
    });
    links.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
  }
})();

// ════════════════════════════════════════════════════════════════════════════
//  BACK TO TOP
// ════════════════════════════════════════════════════════════════════════════
(function initBackToTop() {
  const btn = $('#backToTop');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

// ════════════════════════════════════════════════════════════════════════════
//  TYPING ANIMATION (Hero)
// ════════════════════════════════════════════════════════════════════════════
(function initTyping() {
  const el = $('#typingText');
  if (!el) return;

  let phraseIdx = 0;
  let charIdx   = 0;
  let isErasing = false;
  let timer;

  function tick() {
    const phrase = CONFIG.typingPhrases[phraseIdx];

    if (!isErasing) {
      charIdx++;
      el.textContent = phrase.substring(0, charIdx);
      if (charIdx === phrase.length) {
        isErasing = true;
        timer = setTimeout(tick, CONFIG.typingDelay);
        return;
      }
    } else {
      charIdx--;
      el.textContent = phrase.substring(0, charIdx);
      if (charIdx === 0) {
        isErasing  = false;
        phraseIdx  = (phraseIdx + 1) % CONFIG.typingPhrases.length;
      }
    }

    timer = setTimeout(tick, isErasing ? CONFIG.erasingSpeed : CONFIG.typingSpeed);
  }

  tick();
})();

// ════════════════════════════════════════════════════════════════════════════
//  SCROLL REVEAL (Intersection Observer)
// ════════════════════════════════════════════════════════════════════════════
(function initScrollReveal() {
  const items = $$('.reveal');
  if (!items.length) return;

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
  );

  items.forEach(item => observer.observe(item));
})();

// ════════════════════════════════════════════════════════════════════════════
//  ANIMATED NUMBER COUNTER
// ════════════════════════════════════════════════════════════════════════════
function animateCounter(el, target, suffix = '', duration = 1500) {
  if (!el) return;
  const start = performance.now();
  const startVal = 0;

  const step = (now) => {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // easeOutExpo
    const eased    = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
    const current  = Math.round(startVal + eased * (target - startVal));
    el.textContent = current.toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

// ════════════════════════════════════════════════════════════════════════════
//  CONTACT FORM
// ════════════════════════════════════════════════════════════════════════════
(function initContactForm() {
  const form       = $('#contactForm');
  const submitBtn  = $('#submitBtn');
  const formSuccess = $('#formSuccess');
  const formContent = $('#formContent');
  if (!form) return;

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function setError(inputId, errorId, show) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (!input || !error) return;
    input.classList.toggle('error', show);
    error.style.display = show ? 'block' : 'none';
  }

  function validate() {
    const name    = $('#contactName').value.trim();
    const email   = $('#contactEmail').value.trim();
    const subject = $('#contactSubject').value.trim();
    const message = $('#contactMessage').value.trim();
    let valid = true;

    setError('contactName',    'nameError',    !name);
    setError('contactEmail',   'emailError',   !email || !validateEmail(email));
    setError('contactSubject', 'subjectError', !subject);
    setError('contactMessage', 'messageError', !message);

    if (!name || !email || !validateEmail(email) || !subject || !message) valid = false;
    return valid;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) return;

    // Button loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span style="display:inline-block;animation:spin-slow 0.8s linear infinite;margin-right:8px">⟳</span> Sending...';

    const payload = {
      name:    $('#contactName').value.trim(),
      email:   $('#contactEmail').value.trim(),
      subject: $('#contactSubject').value.trim(),
      message: $('#contactMessage').value.trim(),
      sent_at: new Date().toISOString(),
      page_url: window.location.href,
      visitor_id: window._visitorId || null,
    };

    try {
      if (!window.supabaseClient) {
        throw new Error('Supabase client is not initialized. Check js/env.js and the Supabase SDK script.');
      }

      const { error } = await window.supabaseClient.from('messages').insert([{
        name:       payload.name,
        email:      payload.email,
        subject:    payload.subject,
        message:    payload.message,
        visitor_id: payload.visitor_id,
        session_id: window._sessionId || null,
        ip_country: window._visitorCountry || null,
        user_agent: navigator.userAgent,
      }]);

      if (error) {
        throw error;
      }

      // Trigger confirmation/notification email via Edge Function and inspect response
      let emailWarning = '';
      try {
        const { data: fnData, error: fnError } = await window.supabaseClient.functions.invoke('send-contact-email', {
          body: {
            name:       payload.name,
            email:      payload.email,
            subject:    payload.subject,
            message:    payload.message,
            visitor_id: payload.visitor_id,
          },
        });

        if (fnError) {
          let detail = fnError.message || 'Email function error';
          if (fnError.context && typeof fnError.context.json === 'function') {
            try {
              const errJson = await fnError.context.json();
              if (errJson?.error) detail = errJson.error;
            } catch (_) {}
          }
          console.error('[Contact] Email Edge Function failed (message was saved in DB):', detail);
          emailWarning = `Your message was saved, but email notification failed (${detail}).`;
        } else if (fnData && fnData.admin_email_sent === false) {
          console.warn('[Contact] Edge Function ran, but Resend did not deliver admin email:', fnData);
          emailWarning = 'Your message was saved, though email delivery could not be confirmed.';
        }
      } catch (fnErr) {
        console.error('[Contact] Email Edge Function error (message was saved in DB):', fnErr);
        emailWarning = 'Your message was saved, but email notification could not be sent.';
      }

      // Reset button and show success state
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span id="submitBtnText">✉ Send Message</span>';
      const oldErr = $('#contactSubmitError');
      if (oldErr) oldErr.style.display = 'none';

      const successDesc = $('.form-success__desc', formSuccess);
      if (successDesc) {
        successDesc.textContent = emailWarning || "Thank you for reaching out. I'll get back to you within 24 hours.";
      }

      formContent.style.display = 'none';
      formSuccess.style.display = 'block';

      // Track analytics
      window.Portfolio?.trackEvent?.('contact_form_submit', { email: payload.email });

    } catch (err) {
      console.error('[Contact] Failed to save message to Supabase:', err);
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span id="submitBtnText">✉ Send Message</span>';
      let formErr = $('#contactSubmitError');
      if (!formErr) {
        formErr = document.createElement('div');
        formErr.id = 'contactSubmitError';
        formErr.className = 'form-error';
        formErr.setAttribute('role', 'alert');
        formErr.style.marginTop = '0.75rem';
        submitBtn.insertAdjacentElement('afterend', formErr);
      }
      formErr.textContent = 'Could not send message (' + (err.message || 'Database error') + '). Please try again or email d.jeshwar24@gmail.com directly.';
      formErr.style.display = 'block';
    }
  });
})();

// ════════════════════════════════════════════════════════════════════════════
//  RESUME DOWNLOAD TRACKING
// ════════════════════════════════════════════════════════════════════════════
(function initResumeTracking() {
  $$('#heroResumeBtn, #navResumeBtn, #downloadResumeBtn').forEach(btn => {
    btn?.addEventListener('click', () => {
      window.Portfolio?.trackEvent?.('resume_download', { source: btn.id });
      // Update counter locally
      const el = $('#totalDownloads');
      if (el && el.textContent !== '—') {
        el.textContent = (parseInt(el.textContent.replace(/,/g, ''), 10) + 1).toLocaleString();
      }
    });
  });
})();

// ════════════════════════════════════════════════════════════════════════════
//  VISITOR COUNTER (fetches from Supabase or shows fallback)
// ════════════════════════════════════════════════════════════════════════════
async function loadVisitorStats() {
  const els = {
    visitors:  $('#totalVisitors'),
    countries: $('#totalCountries'),
    downloads: $('#totalDownloads'),
    messages:  $('#totalMessages'),
  };

  // If Supabase client is available, load real data
  if (window.supabaseClient) {
    try {
      const [{ data: vData }, { count: mCount }, { count: dCount }] = await Promise.all([
        window.supabaseClient.rpc('get_analytics_summary'),
        window.supabaseClient.from('messages').select('id', { count: 'exact', head: true }),
        window.supabaseClient.from('downloads').select('id', { count: 'exact', head: true }),
      ]);

      if (vData) {
        animateCounter(els.visitors,  vData.total_visitors || 0);
        animateCounter(els.countries, vData.unique_countries || 0);
      }
      if (typeof dCount === 'number') animateCounter(els.downloads, dCount);
      if (typeof mCount === 'number') animateCounter(els.messages, mCount);
    } catch (_) {
      setFallbackCounters(els);
    }
  } else {
    setFallbackCounters(els);
  }
}

function setFallbackCounters(els) {
  if (els.visitors)  { animateCounter(els.visitors,  1200); }
  if (els.countries) { animateCounter(els.countries, 28); }
  if (els.downloads) { animateCounter(els.downloads, 245); }
  if (els.messages)  { animateCounter(els.messages,  38); }
}

// ════════════════════════════════════════════════════════════════════════════
//  SMOOTH SCROLL for all in-page anchor links
// ════════════════════════════════════════════════════════════════════════════
(function initSmoothScroll() {
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });
})();

// ════════════════════════════════════════════════════════════════════════════
//  SKILL CARD — keyboard accessibility
// ════════════════════════════════════════════════════════════════════════════
(function initSkillCards() {
  $$('.skill-card').forEach(card => {
    card.setAttribute('tabindex', '0');
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        card.classList.toggle('highlighted');
      }
    });
  });
})();

// ════════════════════════════════════════════════════════════════════════════
//  INITIALIZE
// ════════════════════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  // Load visitor stats after a small delay so it doesn't block rendering
  setTimeout(loadVisitorStats, 2000);
});

// Expose for use by other modules
window.Portfolio = {
  animateCounter,
  trackEvent: (event, data) => {
    window._analyticsQueue = window._analyticsQueue || [];
    window._analyticsQueue.push({ event, data, ts: Date.now() });
  },
};
