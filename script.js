(() => {
  const STORAGE_KEY = 'shadi_date_custom_content_v2';

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function deepMerge(base, override) {
    if (!override || typeof override !== 'object') return base;
    const result = Array.isArray(base) ? [...base] : { ...base };
    for (const key of Object.keys(override)) {
      if (
        override[key] &&
        typeof override[key] === 'object' &&
        !Array.isArray(override[key]) &&
        base[key] &&
        typeof base[key] === 'object' &&
        !Array.isArray(base[key])
      ) {
        result[key] = deepMerge(base[key], override[key]);
      } else {
        result[key] = override[key];
      }
    }
    return result;
  }

  // Encode/decode UTF-8 JSON for shareable URL hash (#c=...)
  function encodeContentToHash(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeContentFromHash(hashStr) {
    try {
      let b64 = hashStr.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const binary = atob(b64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  function loadInitialContent() {
    let content = deepClone(window.DEFAULT_CONTENT);

    // 1. Check URL hash (#c=...) for custom shared links
    if (window.location.hash && window.location.hash.startsWith('#c=')) {
      const parsed = decodeContentFromHash(window.location.hash.slice(3));
      if (parsed) {
        return deepMerge(content, parsed);
      }
    }

    // 2. If in edit mode, also load local draft from localStorage
    const isEdit = new URLSearchParams(window.location.search).get('edit') === '1';
    if (isEdit) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) content = deepMerge(content, JSON.parse(saved));
      } catch {
        // ignore
      }
    }

    return content;
  }

  let C = loadInitialContent();

  const state = {
    step: 0,
    noAttempts: 0,
    crush: '',
    love: 100,
    location: '',
    customLocation: '',
    vibe: '',
    day: '',
    time: '',
    customTimeNote: ''
  };

  const totalSteps = 6;
  const steps = document.querySelectorAll('.step');
  const progressFill = document.getElementById('progress-fill');
  const stepCounter = document.getElementById('step-counter');
  const toastEl = document.getElementById('meme-toast');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  function toPersianDigits(num) {
    return String(num).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /* ================= RENDER CONTENT TO UI ================= */
  function renderContent() {
    document.title = C.pageTitle;
    setText('txt-top-badge', C.topBadge);

    // Step 0
    setText('txt-ach-title', C.step0.achTitle);
    setText('txt-ach-sub', C.step0.achSub);
    if (state.noAttempts === 0) setText('intro-emoji', C.step0.emoji);
    setText('txt-s0-title', C.step0.title);
    setText('txt-s0-subtitle', C.step0.subtitle);
    setText('btn-yes', C.step0.yesBtn);
    if (state.noAttempts === 0) setText('btn-no', C.step0.noBtn);
    setText('runaway-hint', state.noAttempts >= 4 ? C.step0.hintAfter4 : C.step0.hint);

    // Step 1
    setText('txt-s1-tag', C.step1.tag);
    setText('txt-s1-title', C.step1.title);
    setText('txt-s1-subtitle', C.step1.subtitle);
    const crushGrid = document.getElementById('crush-options');
    crushGrid.innerHTML = '';
    C.step1.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card' + (state.crush === opt.value ? ' selected' : '');
      btn.innerHTML = `
        <span class="opt-icon">${escapeHtml(opt.icon)}</span>
        <span class="opt-text">
          <strong>${escapeHtml(opt.title)}</strong>
          <small>${escapeHtml(opt.sub)}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        if (opt.trap) {
          btn.classList.remove('shake');
          void btn.offsetWidth;
          btn.classList.add('shake');
          setText('crush-emoji', '🚨');
          showToast(C.step1.trapToast);
          return;
        }
        crushGrid.querySelectorAll('.option-card').forEach((o) => o.classList.remove('selected'));
        btn.classList.add('selected');
        state.crush = opt.value;
        setText('crush-emoji', '😌');
        document.getElementById('next-1').disabled = false;
        showToast(C.step1.goodToast);
      });
      crushGrid.appendChild(btn);
    });

    // Step 2
    setText('txt-s2-tag', C.step2.tag);
    setText('txt-s2-title', C.step2.title);
    setText('txt-s2-subtitle', C.step2.subtitle);
    updateLoveUI(Number(document.getElementById('love-slider').value));

    // Step 3
    setText('txt-s3-tag', C.step3.tag);
    setText('txt-s3-title', C.step3.title);
    setText('txt-s3-subtitle', C.step3.subtitle);
    document.getElementById('custom-location').placeholder = C.step3.customPlaceholder;
    const locGrid = document.getElementById('location-options');
    locGrid.innerHTML = '';
    C.step3.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card' + (state.location === opt.value ? ' selected' : '');
      btn.innerHTML = `
        <span class="opt-icon">${escapeHtml(opt.icon)}</span>
        <span class="opt-text">
          <strong>${escapeHtml(opt.title)}</strong>
          <small>${escapeHtml(opt.sub)}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        locGrid.querySelectorAll('.option-card').forEach((o) => o.classList.remove('selected'));
        btn.classList.add('selected');
        state.location = opt.value;
        document.getElementById('next-3').disabled = false;
      });
      locGrid.appendChild(btn);
    });

    // Step 4
    setText('txt-s4-tag', C.step4.tag);
    setText('txt-s4-title', C.step4.title);
    setText('txt-s4-subtitle', C.step4.subtitle);
    const vibeGrid = document.getElementById('vibe-options');
    vibeGrid.innerHTML = '';
    C.step4.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card' + (state.vibe === opt.value ? ' selected' : '');
      btn.innerHTML = `
        <span class="opt-icon">${escapeHtml(opt.icon)}</span>
        <span class="opt-text">
          <strong>${escapeHtml(opt.title)}</strong>
          <small>${escapeHtml(opt.sub)}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        vibeGrid.querySelectorAll('.option-card').forEach((o) => o.classList.remove('selected'));
        btn.classList.add('selected');
        state.vibe = opt.value;
        document.getElementById('next-4').disabled = false;
      });
      vibeGrid.appendChild(btn);
    });

    // Step 5
    setText('txt-s5-tag', C.step5.tag);
    setText('txt-s5-title', C.step5.title);
    setText('txt-s5-subtitle', C.step5.subtitle);
    document.getElementById('custom-time-note').placeholder = C.step5.customTimePlaceholder;
    setText('txt-s5-contract', C.step5.contractText);
    setText('btn-finish', C.step5.finishBtn);

    const dayWrap = document.getElementById('day-chips');
    dayWrap.innerHTML = '';
    C.step5.days.forEach((d) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (state.day === d ? ' selected' : '');
      chip.textContent = d;
      chip.addEventListener('click', () => {
        dayWrap.querySelectorAll('.chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        state.day = d;
        validateStep5();
      });
      dayWrap.appendChild(chip);
    });

    const timeWrap = document.getElementById('time-chips');
    timeWrap.innerHTML = '';
    C.step5.times.forEach((t) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (state.time === t ? ' selected' : '');
      chip.textContent = t;
      chip.addEventListener('click', () => {
        timeWrap.querySelectorAll('.chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        state.time = t;
        validateStep5();
      });
      timeWrap.appendChild(chip);
    });

    // Step 6
    setText('txt-s6-title', C.step6.title);
    setText('txt-s6-subtitle', C.step6.subtitle);
    setText('txt-ticket-brand', C.step6.ticketBrand);
    setText('txt-ticket-code', C.step6.ticketCode);
    setText('txt-route-from', C.step6.routeFrom);
    setText('txt-route-to', C.step6.routeTo);
    setText('txt-ticket-footer', C.step6.ticketFooter);
    setText('btn-copy', C.step6.copyBtn);
    setText('btn-share', C.step6.shareBtn);
    setText('btn-restart', C.step6.restartBtn);

    if (state.step === totalSteps) populateTicket();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ================= NAVIGATION ================= */
  function goToStep(index) {
    state.step = index;
    steps.forEach((s, i) => s.classList.toggle('active', i === index));

    const progressPct = Math.min(100, Math.round(((index + 1) / (totalSteps + 1)) * 100));
    progressFill.style.width = `${progressPct}%`;
    stepCounter.textContent =
      index === totalSteps
        ? 'تمومه 🎉'
        : `${toPersianDigits(index + 1)} از ${toPersianDigits(totalSteps)}`;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (index === totalSteps) {
      populateTicket();
      launchConfetti();
    }
  }

  /* ================= STEP 0: RUNAWAY NO ================= */
  const btnYes = document.getElementById('btn-yes');
  const btnNo = document.getElementById('btn-no');
  const arena = document.getElementById('runaway-arena');
  const introEmoji = document.getElementById('intro-emoji');
  const runawayHint = document.getElementById('runaway-hint');
  const introEmojis = ['🤨', '😒', '😂', '🚗', '🏃‍♂️', '😌', '✨'];

  function dodgeNoButton(e) {
    if (e) e.preventDefault();
    state.noAttempts += 1;

    const msgs = C.step0.noMessages.length ? C.step0.noMessages : ['نه نمیشه'];
    const msgIdx = Math.min(state.noAttempts - 1, msgs.length - 1);
    btnNo.textContent = msgs[msgIdx];
    introEmoji.textContent = introEmojis[msgIdx % introEmojis.length];

    const yesScale = Math.min(1.4, 1 + state.noAttempts * 0.08);
    btnYes.style.transform = `scale(${yesScale})`;

    const arenaRect = arena.getBoundingClientRect();
    const btnRect = btnNo.getBoundingClientRect();
    const maxX = Math.max(10, arenaRect.width - btnRect.width - 16);
    const maxY = Math.max(10, arenaRect.height - btnRect.height - 16);

    btnNo.style.position = 'absolute';
    btnNo.style.left = `${Math.floor(Math.random() * maxX) + 8}px`;
    btnNo.style.top = `${Math.floor(Math.random() * maxY) + 8}px`;

    if (state.noAttempts >= 4) {
      runawayHint.textContent = C.step0.hintAfter4;
    }
  }

  btnNo.addEventListener('mouseenter', dodgeNoButton);
  btnNo.addEventListener('touchstart', dodgeNoButton, { passive: false });
  btnNo.addEventListener('click', dodgeNoButton);

  btnYes.addEventListener('click', () => {
    showToast(C.step0.yesToast);
    goToStep(1);
  });

  /* ================= STEP 2: VIBE SLIDER ================= */
  const loveSlider = document.getElementById('love-slider');
  const loveValue = document.getElementById('love-value');
  const loveCaption = document.getElementById('love-caption');
  const meterEmoji = document.getElementById('meter-emoji');

  function updateLoveUI(val) {
    loveValue.textContent = toPersianDigits(val);
    if (val < C.step2.minAllowed) {
      meterEmoji.textContent = '🤨';
      loveCaption.textContent = C.step2.lowDragCaption;
    } else if (val >= 110) {
      meterEmoji.textContent = '🔥';
      loveCaption.textContent = C.step2.maxCaption;
    } else if (val >= 95) {
      meterEmoji.textContent = '😌';
      loveCaption.textContent = C.step2.highCaption;
    } else {
      meterEmoji.textContent = '😏';
      loveCaption.textContent = C.step2.midCaption;
    }
  }

  loveSlider.addEventListener('input', () => {
    const val = Number(loveSlider.value);
    if (val >= C.step2.minAllowed) state.love = val;
    updateLoveUI(val);
  });

  loveSlider.addEventListener('change', () => {
    const val = Number(loveSlider.value);
    if (val < C.step2.minAllowed) {
      showToast(C.step2.lowSnapToast);
      loveSlider.value = C.step2.snapValue;
      state.love = C.step2.snapValue;
      updateLoveUI(C.step2.snapValue);
    }
  });

  /* ================= STEP 3 & 5 INPUTS ================= */
  document.getElementById('custom-location').addEventListener('input', (e) => {
    state.customLocation = e.target.value.trim();
    if (state.customLocation) document.getElementById('next-3').disabled = false;
  });

  const contractCheck = document.getElementById('contract-check');
  const btnFinish = document.getElementById('btn-finish');

  function validateStep5() {
    const hasTiming = Boolean((state.day && state.time) || state.customTimeNote);
    btnFinish.disabled = !(hasTiming && contractCheck.checked);
  }

  document.getElementById('custom-time-note').addEventListener('input', (e) => {
    state.customTimeNote = e.target.value.trim();
    validateStep5();
  });

  contractCheck.addEventListener('change', () => {
    if (!contractCheck.checked) showToast(C.step5.contractUncheckedToast);
    validateStep5();
  });

  btnFinish.addEventListener('click', () => goToStep(6));

  document.querySelectorAll('.btn-next').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.step < totalSteps) goToStep(state.step + 1);
    });
  });

  document.querySelectorAll('.btn-prev').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.step > 0) goToStep(state.step - 1);
    });
  });

  /* ================= STEP 6: TICKET & SHARE ================= */
  function getSummaryText() {
    const locText = state.customLocation
      ? `${state.location ? state.location + ' — ' : ''}${state.customLocation}`
      : state.location;
    const timeText = [state.day, state.time, state.customTimeNote].filter(Boolean).join(' | ');

    return [
      '🎫 بلیت قرار با شادی:',
      '━━━━━━━━━━━━━━',
      `کراش تاییدشده: ${state.crush || 'تایید شد'}`,
      `نمره وایب: ${toPersianDigits(state.love)}٪`,
      `لوکیشن: ${locText || 'هماهنگ می‌کنیم'}`,
      `برنامه: ${state.vibe || 'سورپرایز'}`,
      `زمان: ${timeText || 'هماهنگ می‌کنیم'}`,
      '━━━━━━━━━━━━━━',
      C.step6.ticketFooter
    ].join('\n');
  }

  function populateTicket() {
    const locText = state.customLocation
      ? `${state.location ? state.location + ' — ' : ''}${state.customLocation}`
      : state.location;
    const timeText = [state.day, state.time, state.customTimeNote].filter(Boolean).join(' — ');

    setText('sum-crush', state.crush || 'تایید شد');
    setText('sum-love', `${toPersianDigits(state.love)}٪`);
    setText('sum-location', locText || 'هر جا شادی بگه');
    setText('sum-vibe', state.vibe || 'سورپرایز');
    setText('sum-time', timeText || 'هماهنگ می‌کنیم');
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast(successMsg);
  }

  document.getElementById('btn-copy').addEventListener('click', () => {
    copyText(getSummaryText(), C.step6.copiedToast);
  });

  document.getElementById('btn-share').addEventListener('click', async () => {
    const text = getSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: C.pageTitle, text });
        return;
      } catch {
        // user cancelled
      }
    }
    copyText(text, C.step6.copiedToast);
  });

  document.getElementById('btn-restart').addEventListener('click', () => goToStep(0));

  /* ================= CONFETTI ================= */
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#ff3b7f', '#7c3aed', '#fbbf24', '#34d399', '#60a5fa', '#fb7185'];
    const particles = Array.from({ length: 100 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.6,
      w: Math.random() * 9 + 5,
      h: Math.random() * 5 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: Math.random() * 3.5 + 2.5,
      vx: (Math.random() - 0.5) * 3,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 10
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame += 1;
      if (frame < 180) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  /* ================= LIVE EDITOR PANEL ================= */
  const drawer = document.getElementById('editor-drawer');
  const fab = document.getElementById('open-editor-fab');
  const fieldsContainer = document.getElementById('editor-fields');

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(C));
    } catch {
      // ignore
    }
  }

  function makeField(label, value, onChange, multiline = false) {
    const wrap = document.createElement('div');
    wrap.className = 'ed-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const input = document.createElement(multiline ? 'textarea' : 'input');
    input.value = value;
    input.addEventListener('input', () => {
      onChange(input.value);
      saveDraft();
      renderContent();
    });
    wrap.appendChild(lbl);
    wrap.appendChild(input);
    return wrap;
  }

  function makeSection(title, openByDefault = false) {
    const details = document.createElement('details');
    details.className = 'ed-section';
    if (openByDefault) details.open = true;
    const summary = document.createElement('summary');
    summary.textContent = title;
    details.appendChild(summary);
    return details;
  }

  function buildEditorUI() {
    fieldsContainer.innerHTML = '';

    // General
    const sGen = makeSection('عمومی و تیتر صفحه', true);
    sGen.appendChild(makeField('عنوان تب مرورگر', C.pageTitle, (v) => (C.pageTitle = v)));
    sGen.appendChild(makeField('متن بج بالای صفحه', C.topBadge, (v) => (C.topBadge = v)));
    fieldsContainer.appendChild(sGen);

    // Step 0
    const s0 = makeSection('مرحله ۱: صفحه شروع و دکمه فراری', true);
    s0.appendChild(makeField('تیتر کادر زرد بالا', C.step0.achTitle, (v) => (C.step0.achTitle = v)));
    s0.appendChild(makeField('زیرمتن کادر زرد', C.step0.achSub, (v) => (C.step0.achSub = v)));
    s0.appendChild(makeField('ایموجی اصلی', C.step0.emoji, (v) => (C.step0.emoji = v)));
    s0.appendChild(makeField('تیتر اصلی', C.step0.title, (v) => (C.step0.title = v)));
    s0.appendChild(makeField('توضیح زیر تیتر', C.step0.subtitle, (v) => (C.step0.subtitle = v), true));
    s0.appendChild(makeField('متن دکمه آره', C.step0.yesBtn, (v) => (C.step0.yesBtn = v)));
    s0.appendChild(makeField('متن دکمه نه', C.step0.noBtn, (v) => (C.step0.noBtn = v)));
    s0.appendChild(makeField('متن ریز پایین', C.step0.hint, (v) => (C.step0.hint = v)));
    s0.appendChild(makeField('متن ریز بعد از ۴ بار فرار', C.step0.hintAfter4, (v) => (C.step0.hintAfter4 = v)));
    s0.appendChild(makeField('پیام بعد از زدن آره', C.step0.yesToast, (v) => (C.step0.yesToast = v)));
    s0.appendChild(
      makeField(
        'جمله‌های دکمه «نه» وقتی فرار می‌کنه (هر خط یکی)',
        C.step0.noMessages.join('\n'),
        (v) => (C.step0.noMessages = v.split('\n').map((x) => x.trim()).filter(Boolean)),
        true
      )
    );
    fieldsContainer.appendChild(s0);

    // Step 1
    const s1 = makeSection('مرحله ۲: سوال کراش');
    s1.appendChild(makeField('تگ بالا', C.step1.tag, (v) => (C.step1.tag = v)));
    s1.appendChild(makeField('تیتر', C.step1.title, (v) => (C.step1.title = v)));
    s1.appendChild(makeField('توضیح', C.step1.subtitle, (v) => (C.step1.subtitle = v)));
    s1.appendChild(makeField('پیام وقتی گزینه تله رو می‌زنه', C.step1.trapToast, (v) => (C.step1.trapToast = v)));
    s1.appendChild(makeField('پیام وقتی گزینه درست رو می‌زنه', C.step1.goodToast, (v) => (C.step1.goodToast = v)));
    C.step1.options.forEach((opt, i) => {
      const box = document.createElement('div');
      box.className = 'ed-opt-box';
      box.innerHTML = `<div class="ed-opt-title">گزینه ${toPersianDigits(i + 1)}${opt.trap ? ' (تله)' : ''}</div>`;
      box.appendChild(makeField('عنوان', opt.title, (v) => { opt.title = v; opt.value = v; }));
      box.appendChild(makeField('زیرمتن', opt.sub, (v) => (opt.sub = v)));
      s1.appendChild(box);
    });
    fieldsContainer.appendChild(s1);

    // Step 2
    const s2 = makeSection('مرحله ۳: اسلایدر وایب‌سنجی');
    s2.appendChild(makeField('تگ بالا', C.step2.tag, (v) => (C.step2.tag = v)));
    s2.appendChild(makeField('تیتر', C.step2.title, (v) => (C.step2.title = v)));
    s2.appendChild(makeField('توضیح', C.step2.subtitle, (v) => (C.step2.subtitle = v)));
    s2.appendChild(makeField('متن وقتی میاره زیر ۷۵', C.step2.lowDragCaption, (v) => (C.step2.lowDragCaption = v)));
    s2.appendChild(makeField('توست وقتی ول می‌کنه زیر ۷۵', C.step2.lowSnapToast, (v) => (C.step2.lowSnapToast = v)));
    s2.appendChild(makeField('متن بین ۷۵ تا ۹۴', C.step2.midCaption, (v) => (C.step2.midCaption = v)));
    s2.appendChild(makeField('متن بین ۹۵ تا ۱۰۹', C.step2.highCaption, (v) => (C.step2.highCaption = v)));
    s2.appendChild(makeField('متن بالای ۱۱۰', C.step2.maxCaption, (v) => (C.step2.maxCaption = v)));
    fieldsContainer.appendChild(s2);

    // Step 3
    const s3 = makeSection('مرحله ۴: لوکیشن و جغرافیا');
    s3.appendChild(makeField('تگ بالا', C.step3.tag, (v) => (C.step3.tag = v)));
    s3.appendChild(makeField('تیتر', C.step3.title, (v) => (C.step3.title = v)));
    s3.appendChild(makeField('توضیح', C.step3.subtitle, (v) => (C.step3.subtitle = v), true));
    C.step3.options.forEach((opt, i) => {
      const box = document.createElement('div');
      box.className = 'ed-opt-box';
      box.innerHTML = `<div class="ed-opt-title">لوکیشن ${toPersianDigits(i + 1)}</div>`;
      box.appendChild(makeField('عنوان', opt.title, (v) => { opt.title = v; opt.value = v; }));
      box.appendChild(makeField('زیرمتن', opt.sub, (v) => (opt.sub = v)));
      s3.appendChild(box);
    });
    fieldsContainer.appendChild(s3);

    // Step 4
    const s4 = makeSection('مرحله ۵: برنامه دیت');
    s4.appendChild(makeField('تگ بالا', C.step4.tag, (v) => (C.step4.tag = v)));
    s4.appendChild(makeField('تیتر', C.step4.title, (v) => (C.step4.title = v)));
    s4.appendChild(makeField('توضیح', C.step4.subtitle, (v) => (C.step4.subtitle = v)));
    C.step4.options.forEach((opt, i) => {
      const box = document.createElement('div');
      box.className = 'ed-opt-box';
      box.innerHTML = `<div class="ed-opt-title">برنامه ${toPersianDigits(i + 1)}</div>`;
      box.appendChild(makeField('عنوان', opt.title, (v) => { opt.title = v; opt.value = v; }));
      box.appendChild(makeField('زیرمتن', opt.sub, (v) => (opt.sub = v)));
      s4.appendChild(box);
    });
    fieldsContainer.appendChild(s4);

    // Step 5
    const s5 = makeSection('مرحله ۶: روز و ساعت و قول‌نامه');
    s5.appendChild(makeField('تیتر', C.step5.title, (v) => (C.step5.title = v)));
    s5.appendChild(makeField('توضیح', C.step5.subtitle, (v) => (C.step5.subtitle = v)));
    s5.appendChild(
      makeField(
        'گزینه‌های روز (هر خط یکی)',
        C.step5.days.join('\n'),
        (v) => (C.step5.days = v.split('\n').map((x) => x.trim()).filter(Boolean)),
        true
      )
    );
    s5.appendChild(
      makeField(
        'گزینه‌های ساعت (هر خط یکی)',
        C.step5.times.join('\n'),
        (v) => (C.step5.times = v.split('\n').map((x) => x.trim()).filter(Boolean)),
        true
      )
    );
    s5.appendChild(makeField('متن چک‌باکس قول‌نامه', C.step5.contractText, (v) => (C.step5.contractText = v), true));
    s5.appendChild(makeField('متن دکمه نهایی', C.step5.finishBtn, (v) => (C.step5.finishBtn = v)));
    fieldsContainer.appendChild(s5);

    // Step 6
    const s6 = makeSection('صفحه آخر: بلیت دیت');
    s6.appendChild(makeField('تیتر', C.step6.title, (v) => (C.step6.title = v)));
    s6.appendChild(makeField('توضیح', C.step6.subtitle, (v) => (C.step6.subtitle = v)));
    s6.appendChild(makeField('عنوان بالای بلیت', C.step6.ticketBrand, (v) => (C.step6.ticketBrand = v)));
    s6.appendChild(makeField('مبدا ۱', C.step6.routeFrom, (v) => (C.step6.routeFrom = v)));
    s6.appendChild(makeField('مبدا ۲', C.step6.routeTo, (v) => (C.step6.routeTo = v)));
    s6.appendChild(makeField('فوتر بلیت', C.step6.ticketFooter, (v) => (C.step6.ticketFooter = v)));
    fieldsContainer.appendChild(s6);
  }

  function generateContentJsFile() {
    return `// خروجی گرفته‌شده از پنل ویرایش\nwindow.DEFAULT_CONTENT = ${JSON.stringify(C, null, 2)};\n`;
  }

  function openEditor() {
    buildEditorUI();
    drawer.classList.remove('hidden');
    fab.classList.remove('hidden');
  }

  function closeEditor() {
    drawer.classList.add('hidden');
  }

  fab.addEventListener('click', openEditor);
  document.getElementById('close-editor-btn').addEventListener('click', closeEditor);

  document.querySelectorAll('#jump-pills button').forEach((btn) => {
    btn.addEventListener('click', () => goToStep(Number(btn.dataset.jump)));
  });

  document.getElementById('ed-copy-file').addEventListener('click', () => {
    copyText(generateContentJsFile(), 'کد content.js کپی شد! جایگزین فایل توی گیت‌هاب کن 📄');
  });

  document.getElementById('ed-download-file').addEventListener('click', () => {
    const blob = new Blob([generateContentJsFile()], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'content.js';
    a.click();
    URL.revokeObjectURL(url);
    showToast('فایل content.js دانلود شد ⬇️');
  });

  document.getElementById('ed-copy-link').addEventListener('click', () => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const customUrl = `${baseUrl}#c=${encodeContentToHash(C)}`;
    copyText(customUrl, 'لینک اختصاصی با متن‌های جدیدت کپی شد! 🔗');
  });

  document.getElementById('ed-reset').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    C = deepClone(window.DEFAULT_CONTENT);
    renderContent();
    buildEditorUI();
    showToast('همه متن‌ها برگشت به حالت پیش‌فرض ↩️');
  });

  // Open editor automatically with ?edit=1
  if (new URLSearchParams(window.location.search).get('edit') === '1') {
    openEditor();
  }

  // Secret trigger: 5 rapid taps on the top badge opens the editor too
  let badgeTaps = 0;
  let badgeTapTimer = null;
  document.getElementById('secret-badge').addEventListener('click', () => {
    badgeTaps += 1;
    clearTimeout(badgeTapTimer);
    badgeTapTimer = setTimeout(() => (badgeTaps = 0), 1500);
    if (badgeTaps >= 5) {
      badgeTaps = 0;
      openEditor();
      showToast('پنل مخفی ویرایش باز شد ✏️');
    }
  });

  // Initial render
  renderContent();
  goToStep(0);
})();
