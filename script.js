/* =====================================================================
   La Tampi's · «Inmersión fresca» · JS vanilla (sin librerías)
   Principios: el contenido es visible por defecto; cada efecto vive en un
   try/catch propio y todo revelado tiene respaldo por geometría.
   ===================================================================== */

/* Único lugar donde vive el número de WhatsApp (formato internacional sin +) */
const WHATSAPP_NUMERO = "527712422763";

(() => {
  'use strict';
  window.__tampis = 1;

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const safe = (fn) => { try { fn(); } catch (e) { /* un efecto roto no debe tumbar la página */ } };
  const vh = () => window.innerHeight || root.clientHeight;
  const vw = () => window.innerWidth || root.clientWidth;

  /* ---------------------------------------------------------------
     WhatsApp
     --------------------------------------------------------------- */
  const waUrl = (msg) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
  safe(() => {
    if (!WHATSAPP_NUMERO) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  });

  /* ---------------------------------------------------------------
     Estado global de scroll / bucle maestro
     --------------------------------------------------------------- */
  let dirty = true;
  let lastY = window.scrollY;
  let vel = 0;
  const loops = [];            // funciones por cuadro (marquees, burbujas)
  const scrollers = [];        // funciones ligadas al scroll
  const markDirty = () => { dirty = true; };
  window.addEventListener('scroll', markDirty, { passive: true });
  window.addEventListener('resize', markDirty, { passive: true });

  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const y = window.scrollY;
    vel = lerp(vel, y - lastY, 0.18);
    lastY = y;
    if (!document.hidden) {
      loops.forEach((fn) => safe(() => fn(dt, now)));
      if (dirty) {
        dirty = false;
        scrollers.forEach((fn) => safe(fn));
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------
     Revelado genérico con respaldo por geometría
     --------------------------------------------------------------- */
  const rvEls = $$('.rv');
  const footer = $('#abismo');
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    rvEls.forEach((el) => io.observe(el));
    if (footer) io.observe(footer);
  }
  function revealGeo() {
    const h = vh();
    rvEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.96 && r.bottom > 0) { el.classList.add('in'); io && io.unobserve(el); }
    });
    if (footer && !footer.classList.contains('in')) {
      const r = footer.getBoundingClientRect();
      if (r.top < h * 0.9) footer.classList.add('in');
    }
  }
  scrollers.push(revealGeo);

  /* ---------------------------------------------------------------
     Cargador
     --------------------------------------------------------------- */
  let started = false;
  function start() {
    if (started) return;
    started = true;
    root.classList.add('ready');
    safe(runCounters);
    safe(waTip);
    revealGeo();
    setTimeout(revealGeo, 2000);
    setTimeout(revealGeo, 4000);
  }
  function runLoader() {
    const L = $('#loader');
    if (!L) { start(); return; }
    const pctEl = $('#ld-pct'), ring = $('#ld-ring'), water = $('#ld-water');
    const dur = reduce ? 350 : 1450;
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - p, 2.2);
      const n = Math.round(e * 100);
      if (pctEl) pctEl.textContent = n;
      if (ring) ring.style.setProperty('--pct', n);
      if (water) water.style.transform = `translateY(${100 - n}%)`;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    const outAt = reduce ? 450 : 1750;
    setTimeout(() => {
      L.classList.add('out');
      setTimeout(() => { L.remove(); start(); }, reduce ? 50 : 520);
    }, outAt);
  }
  // Failsafe: si algo falla, arrancar igual
  setTimeout(start, 2600);

  /* ---------------------------------------------------------------
     Dividir letras (hero y footer)
     --------------------------------------------------------------- */
  safe(() => {
    let idx = 0;
    $$('[data-split]').forEach((el) => {
      const text = el.textContent;
      el.setAttribute('aria-label', text);
      el.textContent = '';
      text.split(' ').forEach((word, wi, arr) => {
        const w = document.createElement('span');
        w.className = 'w';
        w.setAttribute('aria-hidden', 'true');
        Array.from(word).forEach((ch) => {
          const l = document.createElement('span');
          l.className = 'l';
          l.textContent = ch;
          l.style.setProperty('--i', idx++);
          w.appendChild(l);
        });
        el.appendChild(w);
        if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
    const fw = $('#ft-word');
    if (fw) {
      const text = fw.textContent;
      fw.textContent = '';
      Array.from(text).forEach((ch, i) => {
        const s = document.createElement('span');
        if (ch === ' ') { s.className = 'sp'; s.innerHTML = '&nbsp;'; fw.appendChild(s); return; }
        s.className = 'lt';
        s.style.setProperty('--i', i);
        const inner = document.createElement('i');
        inner.textContent = ch;
        s.appendChild(inner);
        fw.appendChild(s);
      });
    }
  });

  /* ---------------------------------------------------------------
     Contadores del hero
     --------------------------------------------------------------- */
  function runCounters() {
    $$('[data-count]').forEach((el) => {
      const target = parseInt(el.dataset.count, 10);
      if (reduce) { el.textContent = target; return; }
      const t0 = performance.now() + 500;
      el.textContent = '0';
      (function tick(now) {
        const p = clamp((now - t0) / 1400, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(performance.now());
    });
  }

  /* ---------------------------------------------------------------
     Tooltip del botón flotante
     --------------------------------------------------------------- */
  function waTip() {
    const tip = $('#wa-tip');
    if (!tip || !WHATSAPP_NUMERO) return;
    setTimeout(() => {
      tip.classList.add('show');
      setTimeout(() => tip.classList.remove('show'), 6000);
    }, 4000);
  }

  /* ---------------------------------------------------------------
     Header, progreso, profundímetro
     --------------------------------------------------------------- */
  const hdr = $('#hdr');
  const progEl = $('#prog');
  const hud = $('.hud');
  const hudNum = $('#hud-num');
  const hudName = $('#hud-name');
  const hudMarks = $('#hud-marks');
  if (hudMarks) for (let i = 0; i < 18; i++) hudMarks.appendChild(document.createElement('i'));
  const hudSecs = [
    ['inicio', 'Superficie'], ['productos', 'Arrecife'], ['pedido', 'Menú'], ['mayoreo', 'Mayoreo'],
    ['galeria', 'Galería'], ['sucursales', 'Sucursales'], ['contacto', 'Contacto']
  ].map(([id, name]) => ({ el: document.getElementById(id), name })).filter((s) => s.el);
  let lastScrollY = 0;
  let menuOpen = false;

  scrollers.push(() => {
    const y = window.scrollY;
    const max = Math.max(1, root.scrollHeight - vh());
    const p = clamp(y / max, 0, 1);
    if (progEl) progEl.style.setProperty('--sp', p.toFixed(4));
    if (hdr && !menuOpen) {
      if (y > lastScrollY + 6 && y > 140) hdr.classList.add('hide');
      else if (y < lastScrollY - 4 || y < 80) hdr.classList.remove('hide');
    }
    lastScrollY = y;
    if (hud && hudSecs.length) {
      hud.style.setProperty('--hp', p.toFixed(4));
      if (hudNum) hudNum.textContent = String(Math.round(p * 30)).padStart(4, '0') + ' m';
      let cur = hudSecs[0];
      hudSecs.forEach((s) => { if (s.el.getBoundingClientRect().top <= vh() * 0.5) cur = s; });
      if (hudName && hudName.textContent !== cur.name) hudName.textContent = cur.name;
      hud.classList.toggle('on-dark', cur.el.classList.contains('dark'));
    }
  });

  /* Menú móvil */
  safe(() => {
    const burger = $('#burger'), menu = $('#menu');
    if (!burger || !menu) return;
    const setMenu = (open) => {
      menuOpen = open;
      menu.classList.toggle('open', open);
      menu.setAttribute('aria-hidden', String(!open));
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      hdr.classList.remove('hide');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => setMenu(!menuOpen));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });
    matchMedia('(min-width:900px)').addEventListener('change', (m) => { if (m.matches && menuOpen) setMenu(false); });
  });

  /* ---------------------------------------------------------------
     Burbujas del cursor y botones magnéticos
     --------------------------------------------------------------- */
  if (fine && !reduce) {
    safe(() => {
      let lastB = 0;
      window.addEventListener('pointermove', (e) => {
        const now = performance.now();
        if (now - lastB < 60) return;
        lastB = now;
        const b = document.createElement('i');
        b.className = 'cb';
        const s = 6 + Math.random() * 12;
        b.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--s:${s}px;--dx:${(Math.random() * 30 - 15).toFixed(1)}px`;
        document.body.appendChild(b);
        b.addEventListener('animationend', () => b.remove());
        setTimeout(() => b.remove(), 1200);
      }, { passive: true });
    });
    safe(() => {
      $$('.btn').forEach((btn) => {
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
          const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
          btn.style.setProperty('--mx', `${clamp(dx * 12, -12, 12).toFixed(1)}px`);
          btn.style.setProperty('--my', `${clamp(dy * 8, -8, 8).toFixed(1)}px`);
        });
        btn.addEventListener('pointerleave', () => {
          btn.style.setProperty('--mx', '0px');
          btn.style.setProperty('--my', '0px');
        });
      });
    });
  }

  /* ---------------------------------------------------------------
     Canvas de burbujas (hero claro; mayoreo y contacto oscuros)
     --------------------------------------------------------------- */
  const mouse = { x: -999, y: -999 };
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  function bubbleField(canvas, opt) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const parent = canvas.parentElement;
    let W = 0, H = 0, dpr = 1, visible = true, list = [];
    const mobile = vw() < 700;
    const count = reduce ? Math.round(opt.count * 0.4) : (mobile ? opt.mobile : opt.count);

    const make = (initial) => {
      const r = 3 + Math.random() * 15;
      return {
        bx: Math.random() * W, y: initial ? Math.random() * H : H + r + Math.random() * 80,
        r, vy: 14 + Math.random() * 34 + (18 - r) * 1.2,
        ph: Math.random() * 6.28, fq: 0.5 + Math.random() * 1.2, amp: 6 + Math.random() * 22, ox: 0
      };
    };
    const size = () => {
      const rect = parent.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, rect.width); H = Math.max(1, rect.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!list.length) list = Array.from({ length: count }, () => make(true));
    };
    size();
    window.addEventListener('resize', size, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(parent);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(parent);
    }
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      list.forEach((b) => {
        const x = b.bx + Math.sin(b.ph + t * b.fq) * b.amp + b.ox;
        // reacción al cursor
        if (opt.interact && fine) {
          const rc = canvas.getBoundingClientRect();
          const dx = x - (mouse.x - rc.left), dy = b.y - (mouse.y - rc.top);
          const d = Math.hypot(dx, dy);
          if (d < 110 && d > 0.1) b.ox += (dx / d) * (110 - d) * 0.06;
        }
        b.ox *= 0.96;
        const g = ctx.createRadialGradient(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, x, b.y, b.r);
        g.addColorStop(0, opt.hi); g.addColorStop(0.5, opt.mid); g.addColorStop(1, opt.lo);
        ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 6.2832);
        ctx.fillStyle = g; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = opt.stroke; ctx.stroke();
      });
    };
    if (reduce) { draw(0); return; }
    loops.push((dt, now) => {
      if (!visible) return;
      const t = now / 1000;
      list.forEach((b, i) => {
        b.y -= b.vy * dt;
        if (b.y < -b.r - 10) list[i] = make(false);
      });
      draw(t);
    });
  }
  safe(() => bubbleField($('#cv-hero'), { count: 90, mobile: 40, interact: true, hi: 'rgba(255,255,255,.95)', mid: 'rgba(255,255,255,.18)', lo: 'rgba(255,255,255,.04)', stroke: 'rgba(255,255,255,.85)' }));
  safe(() => bubbleField($('#cv-may'), { count: 34, mobile: 16, interact: false, hi: 'rgba(31,200,232,.5)', mid: 'rgba(31,200,232,.08)', lo: 'rgba(31,200,232,0)', stroke: 'rgba(31,200,232,.55)' }));
  safe(() => bubbleField($('#cv-ct'), { count: 34, mobile: 16, interact: false, hi: 'rgba(31,200,232,.5)', mid: 'rgba(31,200,232,.08)', lo: 'rgba(31,200,232,0)', stroke: 'rgba(31,200,232,.55)' }));

  /* ---------------------------------------------------------------
     Inclinación 3D del logo con el cursor
     --------------------------------------------------------------- */
  safe(() => {
    const stage = $('#stage'), tilt = $('#tilt');
    if (!stage || !tilt || !fine || reduce) return;
    const hero = $('#inicio');
    hero.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      const ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
      tilt.style.setProperty('--ry', (nx * 10).toFixed(2) + 'deg');
      tilt.style.setProperty('--rx', (-ny * 10).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => {
      tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg');
    });
  });

  /* ---------------------------------------------------------------
     Marquees (ticker y galería): velocidad acoplada al scroll
     --------------------------------------------------------------- */
  const marquees = [];
  function setupMarquees() {
    $$('[data-mq]').forEach((row) => {
      const track = $('.tk-track, .mq-track', row);
      if (!track) return;
      if (row.hasAttribute('data-clone') && !track.dataset.cloned) {
        track.dataset.cloned = '1';
        Array.from(track.children).forEach((c) => {
          const k = c.cloneNode(true);
          k.setAttribute('aria-hidden', 'true');
          k.tabIndex = -1;
          k.dataset.dup = '1';
          track.appendChild(k);
        });
      }
      const m = {
        row, track,
        dir: parseFloat(row.dataset.dir) || 1,
        speed: parseFloat(row.dataset.speed) || 50,
        hover: row.hasAttribute('data-hover'),
        o: 0, half: 1, mul: 1, hov: false
      };
      if (m.hover) {
        row.addEventListener('pointerenter', () => { m.hov = true; });
        row.addEventListener('pointerleave', () => { m.hov = false; });
      }
      marquees.push(m);
    });
    measureMarquees();
  }
  function measureMarquees() {
    marquees.forEach((m) => { m.half = Math.max(1, m.track.scrollWidth / 2); });
  }
  if (!reduce) {
    loops.push((dt) => {
      const boost = Math.min(Math.abs(vel) * 0.9, 90);
      marquees.forEach((m) => {
        m.mul = lerp(m.mul, m.hov ? 0 : 1, 0.08);
        m.o += (m.speed * dt * m.mul) + (boost * m.dir * 0 + boost * dt * 20 * m.mul * 0.5);
        m.o = ((m.o % m.half) + m.half) % m.half;
        const x = m.dir > 0 ? -m.o : -(m.half - m.o);
        m.track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      });
    });
  }
  window.addEventListener('resize', () => safe(measureMarquees), { passive: true });
  window.addEventListener('load', () => safe(measureMarquees));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => safe(measureMarquees));

  /* ---------------------------------------------------------------
     S3 · Manifiesto: palabras que se encienden con el scroll + blobs
     --------------------------------------------------------------- */
  safe(() => {
    const p = $('#mf-text');
    if (!p) return;
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((tk) => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) { frag.appendChild(document.createTextNode(' ')); return; }
            // la puntuación se pega a la palabra anterior para que no abra una línea con coma
            if (/^[,.;:!?)]/.test(tk) && !frag.childNodes.length && words.length) { words[words.length - 1].textContent += tk; return; }
            const s = document.createElement('span');
            s.className = 'mw'; s.textContent = tk;
            frag.appendChild(s); words.push(s);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(p);
    const blobs = $$('.blob');
    const speeds = [0.12, -0.1];
    scrollers.push(() => {
      const r = p.getBoundingClientRect();
      const h = vh();
      if (!reduce) {
        const prog = clamp((h * 0.88 - r.top) / (r.height + h * 0.3), 0, 1);
        const n = words.length;
        words.forEach((w, i) => {
          const t = clamp((prog * (n + 5) - i) / 5, 0, 1);
          w.style.opacity = (0.18 + 0.82 * t).toFixed(3);
        });
        const mid = r.top + r.height / 2 - h / 2;
        blobs.forEach((b, i) => b.style.setProperty('--py', clamp(-mid * speeds[i % 2], -70, 70).toFixed(1) + 'px'));
      }
    });
  });

  /* ---------------------------------------------------------------
     S4 · Imagen que se abre
     --------------------------------------------------------------- */
  safe(() => {
    const ms = $('#mostrador'), stick = $('#ms-stick');
    if (!ms || !stick) return;
    if (reduce) { stick.style.setProperty('--p', 1); stick.classList.add('chips-on'); return; }
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    scrollers.push(() => {
      const r = ms.getBoundingClientRect();
      const total = Math.max(1, ms.offsetHeight - vh());
      const raw = clamp(-r.top / (total * 0.78), 0, 1);
      const p = ease(raw);
      stick.style.setProperty('--p', p.toFixed(4));
      stick.classList.toggle('chips-on', p > 0.7);
    });
    stick.style.setProperty('--p', 0);
    dirty = true;
  });

  /* ---------------------------------------------------------------
     S5 · Catálogo: scroll horizontal anclado (escritorio) / snap (móvil)
     --------------------------------------------------------------- */
  safe(() => {
    const cat = $('#productos'), vp = $('#cat-vp'), track = $('#cat-track');
    if (!cat || !vp || !track) return;
    const cards = $$('.pc', track);
    const nEl = $('#cat-n'), bar = $('#cat-bar');
    const n = cards.length;
    let pinned = false, maxX = 0;

    const setIdx = (i) => {
      if (nEl) nEl.textContent = String(clamp(i, 0, n - 1) + 1).padStart(2, '0');
    };
    const setup = () => {
      pinned = vw() >= 900 && !reduce;
      cat.classList.toggle('pinned', pinned);
      if (pinned) {
        track.style.transform = 'translate3d(0,0,0)';
        maxX = Math.max(0, track.scrollWidth - vp.clientWidth);
        cat.style.height = Math.round(maxX + vh()) + 'px';
      } else {
        cat.style.height = '';
        track.style.transform = '';
        cards.forEach((c) => c.style.removeProperty('--ry'));
      }
      dirty = true;
    };
    setup();
    window.addEventListener('resize', setup, { passive: true });
    window.addEventListener('load', setup);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setup);

    scrollers.push(() => {
      if (pinned) {
        const r = cat.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, cat.offsetHeight - vh()), 0, 1);
        track.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px,0,0)`;
        const vr = vp.getBoundingClientRect();
        const cx = vr.left + vr.width / 2;
        let best = 0, bd = 1e9;
        cards.forEach((c, i) => {
          const cr = c.getBoundingClientRect();
          const d = (cr.left + cr.width / 2 - cx);
          c.style.setProperty('--ry', clamp(d / vr.width * -14, -9, 9).toFixed(2) + 'deg');
          if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; }
        });
        // cerca del final de la pista se fuerza el último
        setIdx(p > 0.985 ? n - 1 : best);
        if (bar) bar.style.setProperty('--cp', (0.17 + p * 0.83).toFixed(3));
      }
    });
    vp.addEventListener('scroll', () => {
      if (pinned) return;
      const m = vp.scrollWidth - vp.clientWidth;
      const p = m > 0 ? vp.scrollLeft / m : 0;
      setIdx(Math.round(p * (n - 1)));
      if (bar) bar.style.setProperty('--cp', (0.17 + p * 0.83).toFixed(3));
    }, { passive: true });
  });

  /* ---------------------------------------------------------------
     S6 · Mayoreo: tarjetas apiladas con escala + inclinación 3D
     --------------------------------------------------------------- */
  safe(() => {
    const cards = $$('.may-card');
    if (!cards.length) return;
    scrollers.push(() => {
      cards.forEach((card, i) => {
        const inner = $('.mc-in', card);
        const next = cards[i + 1];
        if (!inner || !next || reduce) return;
        const stickyTop = parseFloat(getComputedStyle(card).top) || 0;
        const nextTop = next.getBoundingClientRect().top;
        const h = card.offsetHeight || 1;
        const p = clamp(1 - (nextTop - stickyTop) / h, 0, 1);
        inner.style.setProperty('--sc', (1 - 0.06 * p).toFixed(4));
        inner.style.setProperty('--br', (1 - 0.35 * p).toFixed(3));
      });
    });
    if (fine && !reduce) {
      cards.forEach((card) => {
        const inner = $('.mc-in', card);
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          inner.style.setProperty('--ry', (nx * 8).toFixed(2) + 'deg');
          inner.style.setProperty('--rx', (-ny * 8).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', () => {
          inner.style.setProperty('--ry', '0deg'); inner.style.setProperty('--rx', '0deg');
        });
      });
    }
  });

  /* ---------------------------------------------------------------
     S7 · Galería + lightbox con FLIP
     --------------------------------------------------------------- */
  safe(() => {
    const originals = $$('.gi');
    originals.forEach((g, i) => { g.dataset.i = i; });
    setupMarquees();   // aquí se clonan las filas de la galería (conservan data-i)
    const gal = $('#galeria');
    if (!gal) return;

    let lb = null, imgEl, capEl, current = -1, lastFocus = null, thumbRects = null;
    const build = () => {
      lb = document.createElement('div');
      lb.className = 'lb';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Galería de fotos ampliada');
      lb.innerHTML = '<div class="lb-bg"></div><img class="lb-img" alt=""><button class="lb-btn lb-x" type="button" aria-label="Cerrar">✕</button><button class="lb-btn lb-prev" type="button" aria-label="Foto anterior">‹</button><button class="lb-btn lb-next" type="button" aria-label="Foto siguiente">›</button><p class="lb-cap"></p>';
      document.body.appendChild(lb);
      imgEl = $('.lb-img', lb); capEl = $('.lb-cap', lb);
      $('.lb-bg', lb).addEventListener('click', close);
      imgEl.addEventListener('click', close);
      $('.lb-x', lb).addEventListener('click', close);
      $('.lb-prev', lb).addEventListener('click', () => go(-1));
      $('.lb-next', lb).addEventListener('click', () => go(1));
      lb.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
      lb.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
      lb.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          const f = $$('button', lb);
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    };
    const thumbRect = (i) => {
      // busca la miniatura visible más cercana al centro con ese índice
      const cands = $$(`.gi[data-i="${i}"] img`);
      let best = null, bd = 1e9;
      cands.forEach((im) => {
        const r = im.getBoundingClientRect();
        if (r.right < 0 || r.left > vw()) return;
        const d = Math.abs(r.left + r.width / 2 - vw() / 2);
        if (d < bd) { bd = d; best = r; }
      });
      return best;
    };
    const open = (i, trigger) => {
      if (!lb) build();
      lastFocus = trigger || document.activeElement;
      current = i;
      const src = originals[i].querySelector('img');
      imgEl.src = src.currentSrc || src.src;
      imgEl.alt = src.alt;
      capEl.textContent = src.alt;
      lb.classList.add('open');
      const from = (trigger && trigger.querySelector('img') ? trigger.querySelector('img').getBoundingClientRect() : null) || thumbRect(i);
      requestAnimationFrame(() => {
        lb.classList.add('show');
        $('.lb-x', lb).focus({ preventScroll: true });
        flip(from, true);
      });
    };
    const flip = (from, opening) => {
      if (!from || reduce || !imgEl.animate) return null;
      const to = imgEl.getBoundingClientRect();
      if (!to.width) return null;
      const sx = from.width / to.width, sy = from.height / to.height;
      const kf = [
        { transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${sx},${sy})`, borderRadius: '18px' },
        { transform: 'none', borderRadius: '16px' }
      ];
      return imgEl.animate(opening ? kf : kf.slice().reverse(), { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' });
    };
    const close = () => {
      if (!lb || !lb.classList.contains('open')) return;
      const from = thumbRect(current);
      lb.classList.remove('show');
      const finish = () => {
        lb.classList.remove('open');
        imgEl.getAnimations && imgEl.getAnimations().forEach((a) => a.cancel());
        imgEl.removeAttribute('src');
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      };
      const a = flip(from, false);
      if (a) { a.onfinish = finish; setTimeout(finish, 700); } else setTimeout(finish, 350);
    };
    const go = (d) => {
      const n = originals.length;
      current = (current + d + n) % n;
      const src = originals[current].querySelector('img');
      imgEl.animate && !reduce && imgEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(() => {
        imgEl.src = src.currentSrc || src.src; imgEl.alt = src.alt; capEl.textContent = src.alt;
        imgEl.getAnimations().forEach((a) => a.cancel());
        imgEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'both' });
      }).catch(() => {});
      if (!imgEl.animate || reduce) { imgEl.src = src.currentSrc || src.src; imgEl.alt = src.alt; capEl.textContent = src.alt; }
    };
    gal.addEventListener('click', (e) => {
      const g = e.target.closest('.gi');
      if (g) open(parseInt(g.dataset.i, 10), g);
    });
    document.addEventListener('keydown', (e) => {
      if (!lb || !lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    });
  });
  // El ticker también necesita su inicialización (la galería ya llamó a setupMarquees)
  safe(() => {
    // setupMarquees se ejecutó una vez desde la galería e incluyó todos los [data-mq]; si no, lo hacemos aquí.
    if (!marquees.length) setupMarquees();
  });

  /* ---------------------------------------------------------------
     S8 · Cómo pedir: trazo que se dibuja + pez que nada
     --------------------------------------------------------------- */
  safe(() => {
    const box = $('#steps'), svg = $('#steps-svg');
    const trackP = $('#steps-track'), drawP = $('#steps-draw'), fish = $('#fish');
    const nodes = $$('.step-node');
    if (!box || !svg || !drawP || !nodes.length) return;
    let len = 0, ys = [], yStart = 0, yEnd = 1;

    const build = () => {
      const W = box.clientWidth, H = box.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const wide = vw() >= 900;
      const x = wide ? W / 2 : 28;
      const amp = wide ? 34 : 14;
      ys = nodes.map((n) => n.offsetTop + n.offsetHeight / 2);
      yStart = Math.max(0, ys[0] - 70);
      yEnd = Math.min(H, ys[ys.length - 1] + 70);
      let d = `M${x} ${yStart} L${x} ${ys[0] - 20} L${x} ${ys[0]}`;
      for (let i = 0; i < ys.length - 1; i++) {
        const a = ys[i], b = ys[i + 1], s = i % 2 ? -1 : 1;
        d += ` C${x + amp * s} ${a + (b - a) * 0.3} ${x - amp * s} ${a + (b - a) * 0.7} ${x} ${b}`;
      }
      d += ` L${x} ${yEnd}`;
      trackP.setAttribute('d', d);
      drawP.setAttribute('d', d);
      len = drawP.getTotalLength();
      drawP.style.strokeDasharray = len;
      update();
    };
    const update = () => {
      if (!len) return;
      const r = box.getBoundingClientRect();
      const target = vh() * 0.62 - r.top;
      const p = clamp((target - yStart) / Math.max(1, yEnd - yStart), 0, 1);
      const L = len * p;
      drawP.style.strokeDashoffset = (len - L).toFixed(1);
      const a = drawP.getPointAtLength(Math.max(0, L - 2));
      const b = drawP.getPointAtLength(Math.min(len, L + 2));
      const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 180;
      const pt = drawP.getPointAtLength(L);
      if (fish) {
        fish.style.opacity = p > 0.003 ? 1 : 0;
        fish.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${vw() >= 900 ? 1.05 : .8})`);
      }
      nodes.forEach((n, i) => n.classList.toggle('on', pt.y >= ys[i] - 4 && p > 0));
    };
    build();
    scrollers.push(update);
    window.addEventListener('resize', build, { passive: true });
    window.addEventListener('load', build);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  });

  /* ---------------------------------------------------------------
     S9 · Sucursales: acordeón + mapa sincronizado + «abierto ahora»
     --------------------------------------------------------------- */
  safe(() => {
    const cards = $$('.suc');
    const nodes = $$('.map-node');
    if (!cards.length) return;
    const setActive = (i) => {
      cards.forEach((c) => {
        const on = parseInt(c.dataset.i, 10) === i;
        c.classList.toggle('on', on);
        const b = $('.suc-h', c);
        if (b) b.setAttribute('aria-expanded', String(on));
      });
      nodes.forEach((n) => n.classList.toggle('on', parseInt(n.dataset.i, 10) === i));
    };
    cards.forEach((c) => {
      const h = $('.suc-h', c);
      h.addEventListener('click', () => setActive(parseInt(c.dataset.i, 10)));
      // enlace "Cómo llegar" con la dirección codificada
      const link = $('.map-link', c);
      if (link && c.dataset.dir) link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.dataset.dir);
    });
    nodes.forEach((n) => {
      const i = parseInt(n.dataset.i, 10);
      n.addEventListener('click', () => setActive(i));
      n.addEventListener('mouseenter', () => setActive(i));
      n.addEventListener('focus', () => setActive(i));
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(i); } });
    });

    // Abierto / cerrado (hora de Ciudad de México)
    const minutesNow = () => {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const h = parseInt(parts.find((p) => p.type === 'hour').value, 10) % 24;
      const m = parseInt(parts.find((p) => p.type === 'minute').value, 10);
      return h * 60 + m;
    };
    const refresh = () => {
      let now;
      try { now = minutesNow(); } catch (e) { return; }
      cards.forEach((c) => {
        const b = $('.badge', c);
        if (!b) return;
        const open = now >= parseInt(c.dataset.open, 10) * 60 && now < parseInt(c.dataset.close, 10) * 60;
        b.hidden = false;
        b.className = 'badge ' + (open ? 'open' : 'closed');
        b.textContent = open ? 'Abierto ahora' : 'Cerrado ahora';
      });
    };
    refresh();
    setInterval(refresh, 60000);
  });

  /* ---------------------------------------------------------------
     S10 · FAQ con animación de altura
     --------------------------------------------------------------- */
  safe(() => {
    const items = $$('.faq');
    items.forEach((d) => {
      const sum = $('summary', d);
      sum.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.classList.contains('o')) {
          d.classList.remove('o');
          setTimeout(() => { if (!d.classList.contains('o')) d.removeAttribute('open'); }, 460);
        } else {
          items.forEach((o) => {
            if (o !== d && o.classList.contains('o')) {
              o.classList.remove('o');
              setTimeout(() => { if (!o.classList.contains('o')) o.removeAttribute('open'); }, 460);
            }
          });
          d.setAttribute('open', '');
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('o')));
        }
      });
    });
  });

  /* ---------------------------------------------------------------
     S11 · Formulario → WhatsApp
     --------------------------------------------------------------- */
  safe(() => {
    const form = $('#ct-form');
    if (!form) return;
    const nombre = $('#f-nombre'), err = $('#e-nombre'), ok = $('#form-ok');
    const validate = () => {
      const bad = !nombre.value.trim();
      nombre.parentElement.classList.toggle('bad', bad);
      err.textContent = bad ? 'Dinos tu nombre para saludarte.' : '';
      nombre.setAttribute('aria-invalid', String(bad));
      return !bad;
    };
    nombre.addEventListener('input', () => { if (nombre.parentElement.classList.contains('bad')) validate(); });
    nombre.addEventListener('blur', () => { if (nombre.value) validate(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMERO) return;
      if (!validate()) { nombre.focus(); return; }
      const extra = $('#f-msg').value.trim();
      const msg = `Hola, soy ${nombre.value.trim()}. Me interesa: ${$('#f-interes').value}. Sucursal: ${$('#f-sucursal').value}.${extra ? ' ' + extra : ''}`;
      ok.textContent = '¡Listo! Abriendo WhatsApp…';
      const w = window.open(waUrl(msg), '_blank', 'noopener');
      if (!w) window.location.href = waUrl(msg);
      setTimeout(() => { ok.textContent = ''; }, 6000);
    });
  });

  /* ---------------------------------------------------------------
     S5b · Menú de pedido (carrito) → WhatsApp
     Los productos viven en el HTML (#pedido .mn-i); aquí solo se les
     agregan los botones, se lleva la cuenta y se arma el mensaje.
     --------------------------------------------------------------- */
  safe(() => {
    const sec = $('#pedido');
    const cartEl = $('#mn-cart'), linesEl = $('#mn-lines'), sendEl = $('#mn-send');
    if (!sec || !cartEl || !linesEl || !sendEl) return;
    const emptyEl = $('#mn-empty'), fieldsEl = $('#mn-fields'), clearEl = $('#mn-clear');
    const countEl = $('#mn-cnt'), titleEl = $('#mn-cart-t'), closeEl = $('#mn-x');
    const barEl = $('#mn-bar'), barN = $('#mn-bar-n'), bdEl = $('#mn-bd');
    const sucEl = $('#p-sucursal'), notesEl = $('#p-notas');

    const cart = new Map();     // clave → { nombre, opcion, qty }  (en el orden en que se agregan)
    const meta = new Map();     // clave → { nombre, opcion, li }
    const menuQ = new Map();    // clave → contador dentro del menú
    const cartLi = new Map();   // clave → renglón dentro de «Tu pedido»
    const MAX = 99;

    const etiqueta = (nombre, opcion) => nombre + (opcion ? ', ' + opcion : '');

    const stepper = (key, label) => {
      const q = document.createElement('div');
      q.className = 'q';
      q.dataset.k = key;
      q.innerHTML = '<button type="button" class="q-m" data-d="-1"><span aria-hidden="true">−</span></button>' +
        '<output class="q-n">0</output>' +
        '<button type="button" class="q-p" data-d="1"><span aria-hidden="true">+</span><span class="q-t" aria-hidden="true">Agregar</span></button>';
      $('.q-m', q).setAttribute('aria-label', 'Quitar uno: ' + label);
      $('.q-p', q).setAttribute('aria-label', 'Agregar: ' + label);
      return q;
    };
    const paint = (q, qty) => {
      q.classList.toggle('has', qty > 0);
      $('.q-n', q).textContent = qty;
    };

    /* 1 · Botones en cada producto (uno por presentación si trae data-o) */
    $$('.mn-i', sec).forEach((li, idx) => {
      const nm = $('.mn-nm', li);
      if (!nm) return;
      const nombre = nm.textContent.trim();
      const sub = $('.mn-sub', li);
      if (sub) sub.remove();
      const opts = li.dataset.o ? li.dataset.o.split('|') : [''];
      const ls = document.createElement('div');
      ls.className = 'mn-ls';
      opts.forEach((o) => {
        const key = idx + (o ? '|' + o : '');
        const ln = document.createElement('div');
        ln.className = 'mn-ln';
        if (o) {
          const s = document.createElement('span');
          s.className = 'mn-ol';
          s.textContent = o;
          ln.appendChild(s);
        }
        const q = stepper(key, etiqueta(nombre, o));
        ln.appendChild(q);
        ls.appendChild(ln);
        menuQ.set(key, q);
        meta.set(key, { nombre, opcion: o, li });
      });
      if (opts.length > 1) li.classList.add('mn-multi');
      li.appendChild(ls);
    });

    /* 2 · Mensaje de WhatsApp */
    const mensaje = () => {
      let m = "Hola, quiero hacer un pedido en La Tampi's:\n\n";
      cart.forEach((l) => { m += `• ${l.qty} × ${l.nombre}${l.opcion ? ' (' + l.opcion + ')' : ''}\n`; });
      m += `\nSucursal preferida: ${sucEl ? sucEl.value : 'La más cercana'}`;
      const nota = notesEl ? notesEl.value.trim() : '';
      if (nota) m += `\nComentarios: ${nota}`;
      return m;
    };
    sendEl.target = '_blank';
    sendEl.rel = 'noopener';
    const updateHref = () => { if (cart.size) sendEl.href = waUrl(mensaje()); };

    /* 3 · Pintar el estado */
    const summary = () => {
      const n = cart.size;
      root.classList.toggle('has-cart', n > 0);
      emptyEl.hidden = n > 0;
      fieldsEl.hidden = n === 0;
      clearEl.hidden = n === 0;
      countEl.textContent = n;
      barN.textContent = n === 1 ? '1 producto' : n + ' productos';
      sendEl.classList.toggle('is-off', n === 0);
      sendEl.setAttribute('aria-disabled', String(n === 0));
      if (n) updateHref(); else sendEl.href = '#pedido';
    };
    const cartLine = (key, m) => {
      const li = document.createElement('li');
      li.className = 'mn-cl';
      const info = document.createElement('div');
      info.className = 'mn-cn';
      const b = document.createElement('b');
      b.textContent = m.nombre;
      info.appendChild(b);
      if (m.opcion) {
        const s = document.createElement('span');
        s.textContent = m.opcion;
        info.appendChild(s);
      }
      li.appendChild(info);
      li.appendChild(stepper(key, etiqueta(m.nombre, m.opcion)));
      return li;
    };
    const render = (key) => {
      const l = cart.get(key);
      const qty = l ? l.qty : 0;
      const m = meta.get(key);
      paint(menuQ.get(key), qty);
      m.li.classList.toggle('on', $$('.q.has', m.li).length > 0);
      let li = cartLi.get(key);
      if (qty > 0 && !li) {
        li = cartLine(key, m);
        cartLi.set(key, li);
        linesEl.appendChild(li);
      } else if (qty === 0 && li) {
        const tenia = li.contains(document.activeElement);
        li.remove();
        cartLi.delete(key);
        if (tenia && titleEl) titleEl.focus({ preventScroll: true });
      }
      if (li && qty > 0) paint($('.q', li), qty);
      summary();
    };
    const setQty = (key, qty) => {
      const m = meta.get(key);
      if (!m) return;
      qty = clamp(qty, 0, MAX);
      if (qty === 0) cart.delete(key); else cart.set(key, { nombre: m.nombre, opcion: m.opcion, qty });
      render(key);
    };

    /* 4 · Clics en + / − (sirve para el menú y para «Tu pedido») */
    sec.addEventListener('click', (e) => {
      const btn = e.target.closest('.q-m, .q-p');
      if (!btn) return;
      const q = btn.closest('.q');
      const key = q.dataset.k;
      const cur = cart.has(key) ? cart.get(key).qty : 0;
      setQty(key, cur + Number(btn.dataset.d));
      // si el «−» desaparece (llegó a 0), el foco pasa al «+» para no perderse
      if (btn.classList.contains('q-m') && !cart.has(key) && q.isConnected) $('.q-p', q).focus({ preventScroll: true });
    });
    if (clearEl) clearEl.addEventListener('click', () => {
      cart.clear();
      Array.from(meta.keys()).forEach(render);
      if (titleEl) titleEl.focus({ preventScroll: true });
    });
    sendEl.addEventListener('click', (e) => { if (!cart.size) e.preventDefault(); });
    ['input', 'change'].forEach((ev) => cartEl.addEventListener(ev, (e) => {
      if (e.target === sucEl || e.target === notesEl) updateHref();
    }));

    /* 5 · Filtros por tipo */
    const tabs = $$('.mn-tab', sec), groups = $$('.mn-g', sec);
    tabs.forEach((t) => t.addEventListener('click', () => {
      tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
      groups.forEach((g) => { g.hidden = !(t.dataset.f === 'all' || g.dataset.g === t.dataset.f); });
    }));

    /* 6 · Cajón del pedido en móvil (en escritorio el panel ya está a la vista) */
    const sheetMQ = matchMedia('(max-width:999px)');
    let sheetOpen = false;
    const openSheet = () => {
      if (!sheetMQ.matches || sheetOpen) return;
      sheetOpen = true;
      cartEl.classList.add('open');
      if (bdEl) bdEl.classList.add('open');
      cartEl.setAttribute('role', 'dialog');
      cartEl.setAttribute('aria-modal', 'true');
      if (barEl) barEl.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (closeEl) closeEl.focus({ preventScroll: true });
    };
    const closeSheet = (devolverFoco) => {
      if (!sheetOpen) return;
      sheetOpen = false;
      cartEl.classList.remove('open');
      if (bdEl) bdEl.classList.remove('open');
      cartEl.removeAttribute('role');
      cartEl.removeAttribute('aria-modal');
      if (barEl) barEl.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (devolverFoco && barEl) barEl.focus({ preventScroll: true });
    };
    if (barEl) barEl.addEventListener('click', openSheet);
    if (closeEl) closeEl.addEventListener('click', () => closeSheet(true));
    if (bdEl) bdEl.addEventListener('click', () => closeSheet(true));
    document.addEventListener('keydown', (e) => {
      if (!sheetOpen) return;
      if (e.key === 'Escape') { closeSheet(true); return; }
      if (e.key !== 'Tab') return;
      // el foco se queda dentro del cajón mientras está abierto
      const f = $$('button, a[href], select, textarea', cartEl).filter((x) => !x.disabled && x.offsetParent !== null && x.getAttribute('aria-disabled') !== 'true');
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    sheetMQ.addEventListener('change', (m) => { if (!m.matches) closeSheet(false); });

    summary();
  });

  /* ---------------------------------------------------------------
     Volver arriba
     --------------------------------------------------------------- */
  safe(() => {
    const b = $('#to-top');
    if (b) b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  });

  /* ---------------------------------------------------------------
     Arranque
     --------------------------------------------------------------- */
  requestAnimationFrame(frame);
  runLoader();
  window.addEventListener('load', () => { setTimeout(revealGeo, 300); dirty = true; });
})();
