/* =========================================================
   nectar — motion + interactions
   ========================================================= */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------------------------------------------
     1. Scroll reveal — fade + rise, staggered per section
     --------------------------------------------------- */
  var revealables = $$('[data-anim]');
  revealables.forEach(function (el) {
    el.style.setProperty('--d', el.dataset.delay || 0);
  });

  if ('IntersectionObserver' in window && !reduced) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealables.forEach(function (el) { revealer.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('in'); });
  }

  /* the giant footer wordmark rides in on its own observer */
  var wordmark = $('.wordmark');
  if (wordmark) {
    if ('IntersectionObserver' in window && !reduced) {
      new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          obs.unobserve(e.target);
        });
      }, { threshold: 0.25 }).observe(wordmark);
    } else {
      wordmark.classList.add('in');
    }
  }

  /* ---------------------------------------------------
     2. Scroll progress bar + sticky nav state
     --------------------------------------------------- */
  var bar = $('.progress span');
  var nav = $('#nav');
  var ticking = false;

  function onScroll() {
    var top = window.scrollY || document.documentElement.scrollTop;
    var height = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (height > 0 ? (top / height) * 100 : 0) + '%';
    if (nav) nav.classList.toggle('is-stuck', top > 40);
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------
     3. Parallax — floating candy drifts against scroll
     --------------------------------------------------- */
  var floaties = $$('.fl');
  var parallaxed = $$('[data-parallax]');

  if (!reduced && (floaties.length || parallaxed.length)) {
    var pTicking = false;
    window.addEventListener('scroll', function () {
      if (pTicking) return;
      pTicking = true;
      window.requestAnimationFrame(function () {
        var y = window.scrollY || 0;
        floaties.forEach(function (el) {
          var depth = parseFloat(el.dataset.depth || 0) / 100;
          el.style.marginTop = (y * depth) + 'px';
        });
        parallaxed.forEach(function (el) {
          var rect = el.getBoundingClientRect();
          var progress = (rect.top - window.innerHeight / 2) / window.innerHeight;
          var amt = parseFloat(el.dataset.parallax || 0);
          el.style.transform = 'translateY(' + (progress * amt) + 'px)';
        });
        pTicking = false;
      });
    }, { passive: true });
  }

  /* ---------------------------------------------------
     4. Animated stat counters
     --------------------------------------------------- */
  function runCount(el) {
    var target = parseFloat(el.dataset.count);
    var decimals = parseInt(el.dataset.dec || 0, 10);
    var duration = 1600;
    var start = null;

    function frame(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);           // easeOutCubic
      var value = target * eased;
      el.textContent = decimals
        ? value.toFixed(decimals)
        : Math.round(value).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var counters = $$('[data-count]');
  if (counters.length) {
    if ('IntersectionObserver' in window && !reduced) {
      var countObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          runCount(e.target);
          countObs.unobserve(e.target);
        });
      }, { threshold: 0.6 });
      counters.forEach(function (el) { countObs.observe(el); });
    } else {
      counters.forEach(function (el) {
        var d = parseInt(el.dataset.dec || 0, 10);
        var v = parseFloat(el.dataset.count);
        el.textContent = d ? v.toFixed(d) : v.toLocaleString('en-US');
      });
    }
  }

  /* ---------------------------------------------------
     5. Product card tilt on pointer
     --------------------------------------------------- */
  if (!reduced && window.matchMedia('(hover: hover)').matches) {
    $$('[data-tilt]').forEach(function (card) {
      var media = $('.card__media', card);
      if (!media) return;

      card.addEventListener('mousemove', function (e) {
        var r = media.getBoundingClientRect();
        var rx = ((e.clientY - r.top) / r.height - 0.5) * -11;
        var ry = ((e.clientX - r.left) / r.width - 0.5) * 11;
        media.style.transform =
          'perspective(700px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-8px)';
      });

      card.addEventListener('mouseleave', function () {
        media.style.transform = '';
      });
    });
  }

  /* ---------------------------------------------------
     6. Add to bag — optimistic cart feedback + badge
     --------------------------------------------------- */
  var cartBtn = $('.nav__cart');
  var cartCount = $('[data-cart-count]');
  var items = 0;

  $$('.card__add').forEach(function (btn) {
    var original = btn.textContent;
    var t;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();

      items++;
      if (cartCount) {
        cartCount.textContent = items;
        cartCount.hidden = false;
      }
      if (cartBtn) {
        cartBtn.classList.remove('is-bumped');
        void cartBtn.offsetWidth;             // restart the animation
        cartBtn.classList.add('is-bumped');
        cartBtn.setAttribute('aria-label', 'Cart, ' + items + ' item' + (items === 1 ? '' : 's'));
      }
      if (navigator.vibrate) navigator.vibrate(12);

      btn.textContent = 'Added ✓';
      btn.classList.add('is-added');
      clearTimeout(t);
      t = setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove('is-added');
      }, 1800);
    });
  });

  /* ---------------------------------------------------
     6b. Mobile drawer
     --------------------------------------------------- */
  var drawer = $('#drawer');
  var burger = $('#burger');
  var tabMenu = $('#tabMenu');

  function openDrawer() {
    drawer.hidden = false;
    void drawer.offsetWidth;                  // allow the transition to run
    drawer.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    setTimeout(function () { drawer.hidden = true; }, 420);
  }

  function toggleDrawer() {
    drawer.classList.contains('is-open') ? closeDrawer() : openDrawer();
  }

  if (drawer && burger) {
    burger.addEventListener('click', toggleDrawer);
    if (tabMenu) tabMenu.addEventListener('click', toggleDrawer);

    /* close on link tap, on backdrop tap, on Escape */
    $$('.drawer nav a, .drawer__foot a').forEach(function (a) {
      a.addEventListener('click', closeDrawer);
    });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer) closeDrawer();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
    });
  }

  /* ---------------------------------------------------
     6c. Tab bar — highlight the section you're looking at
     --------------------------------------------------- */
  var tabs = $$('.tabbar [data-tab]');
  var watched = ['top', 'schedule', 'products', 'club'];

  if (tabs.length && 'IntersectionObserver' in window) {
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.intersectionRatio; });

      var best = null, bestRatio = 0;
      watched.forEach(function (id) {
        if ((visible[id] || 0) > bestRatio) { bestRatio = visible[id]; best = id; }
      });

      tabs.forEach(function (t) {
        t.classList.toggle('is-active', best !== null && t.dataset.tab === best);
      });
    }, { threshold: [0, 0.15, 0.4, 0.7, 1] });

    watched.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  /* ---------------------------------------------------
     7. Newsletter — validation + candy confetti
     --------------------------------------------------- */
  var form = $('.newsletter__form');
  var input = $('#email');
  var msg = $('.newsletter__msg');
  var msgTimer;

  function say(text, ok) {
    msg.textContent = text;
    msg.classList.add('is-visible');
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msg.classList.remove('is-visible'); }, 4500);
  }

  function confetti(origin) {
    if (reduced) return;
    var colors = ['#E668A0', '#FFD34E', '#B6D94C', '#7EC4E8', '#F26D6D', '#F2A088'];
    for (var i = 0; i < 26; i++) {
      (function (i) {
        var bit = document.createElement('span');
        bit.className = 'confetti';
        bit.style.background = colors[i % colors.length];
        bit.style.left = origin.x + 'px';
        bit.style.top = origin.y + 'px';
        bit.style.borderRadius = i % 3 === 0 ? '50%' : '3px';
        document.body.appendChild(bit);

        var angle = (Math.PI * 2 * i) / 26 + Math.random() * 0.4;
        var dist = 90 + Math.random() * 130;

        bit.animate([
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          {
            transform: 'translate(' + Math.cos(angle) * dist + 'px,' +
                       (Math.sin(angle) * dist + 190) + 'px) rotate(' +
                       (Math.random() * 720 - 360) + 'deg)',
            opacity: 0
          }
        ], {
          duration: 1100 + Math.random() * 700,
          easing: 'cubic-bezier(.2,.7,.3,1)'
        }).onfinish = function () { bit.remove(); };
      })(i);
    }
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = input.value.trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        say('Hmm — that email looks off. Try again?', false);
        input.focus();
        return;
      }

      var r = form.getBoundingClientRect();
      confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      say("You're in! Schedule drops every Sunday.", true);
      form.reset();
      input.removeAttribute('aria-invalid');
    });

    input.addEventListener('input', function () {
      input.removeAttribute('aria-invalid');
    });
  }

  /* ---------------------------------------------------
     8. Map pins
     --------------------------------------------------- */
  var pins = $$('.pin');
  pins.forEach(function (pin) {
    pin.addEventListener('click', function () {
      pins.forEach(function (p) { p.classList.remove('pin--active'); });
      pin.classList.add('pin--active');
    });
  });

  /* ---------------------------------------------------
     9. FAQ accordion — one open at a time
     --------------------------------------------------- */
  $$('.acc__q').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.closest('.acc__item');
      var open = item.classList.contains('is-open');

      $$('.acc__item').forEach(function (other) {
        other.classList.remove('is-open');
        $('.acc__q', other).setAttribute('aria-expanded', 'false');
      });

      if (!open) {
        item.classList.add('is-open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------------------------------------------------
     10. Testimonial rail — drag to scroll
     --------------------------------------------------- */
  var rail = $('.rail__track');
  if (rail) {
    var down = false, startX = 0, startScroll = 0;

    rail.addEventListener('mousedown', function (e) {
      down = true;
      startX = e.pageX;
      startScroll = rail.scrollLeft;
      rail.classList.add('is-dragging');
    });
    window.addEventListener('mouseup', function () {
      down = false;
      rail.classList.remove('is-dragging');
    });
    rail.addEventListener('mousemove', function (e) {
      if (!down) return;
      e.preventDefault();
      rail.scrollLeft = startScroll - (e.pageX - startX) * 1.3;
    });
  }
})();
