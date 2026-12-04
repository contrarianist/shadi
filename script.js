(() => {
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

  const totalSteps = 6; // 0..5 are interactive steps, 6 is final ticket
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

  function goToStep(index) {
    state.step = index;
    steps.forEach((s, i) => {
      s.classList.toggle('active', i === index);
    });

    const progressPct = Math.min(100, Math.round(((index + 1) / (totalSteps + 1)) * 100));
    progressFill.style.width = `${progressPct}%`;
    stepCounter.textContent =
      index === totalSteps
        ? 'تکمیل شد! 🎉'
        : `${toPersianDigits(index + 1)} از ${toPersianDigits(totalSteps)}`;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (index === totalSteps) {
      populateTicket();
      launchConfetti();
    }
  }

  /* ================= STEP 0: Runaway "No" Button ================= */
  const btnYes = document.getElementById('btn-yes');
  const btnNo = document.getElementById('btn-no');
  const arena = document.getElementById('runaway-arena');
  const introEmoji = document.getElementById('intro-emoji');
  const runawayHint = document.getElementById('runaway-hint');

  const noMessages = [
    'مطمئنی؟ 🤨',
    'دوباره فکر کن! 🥺',
    'شماره دادی دیگه، راه برگشت نیست! 😂',
    'ترافیک جاده ساوه رو به جون خریدم ها! 🚗',
    'نمی‌ذارم بزنی روش 🏃‍♂️💨',
    'دکمه «نه» دچار اختلال فنی شد! 🛠️',
    'باشه قهرم... نه شوخی کردم بزن آره! 💖'
  ];

  const introEmojis = ['😳', '🥺', '😭', '😤', '🏃‍♂️💨', '🙈', '💖'];

  function dodgeNoButton(e) {
    if (e) e.preventDefault();
    state.noAttempts += 1;

    const msgIdx = Math.min(state.noAttempts - 1, noMessages.length - 1);
    btnNo.textContent = noMessages[msgIdx];
    introEmoji.textContent = introEmojis[msgIdx];

    // Grow the Yes button playfully
    const yesScale = Math.min(1.42, 1 + state.noAttempts * 0.08);
    btnYes.style.transform = `scale(${yesScale})`;

    // Move the No button randomly inside the arena
    const arenaRect = arena.getBoundingClientRect();
    const btnRect = btnNo.getBoundingClientRect();
    const maxX = Math.max(10, arenaRect.width - btnRect.width - 16);
    const maxY = Math.max(10, arenaRect.height - btnRect.height - 16);

    const randX = Math.floor(Math.random() * maxX) + 8;
    const randY = Math.floor(Math.random() * maxY) + 8;

    btnNo.style.position = 'absolute';
    btnNo.style.left = `${randX}px`;
    btnNo.style.top = `${randY}px`;

    if (state.noAttempts >= 4) {
      runawayHint.textContent = 'تسلیم شو شادی، دکمه «آره» داره کل صفحه رو می‌گیره! 😂';
    }
  }

  btnNo.addEventListener('mouseenter', dodgeNoButton);
  btnNo.addEventListener('touchstart', dodgeNoButton, { passive: false });
  btnNo.addEventListener('click', dodgeNoButton);

  btnYes.addEventListener('click', () => {
    showToast('ایول! می‌دونستم پایه هستی 😍🔥');
    goToStep(1);
  });

  /* ================= STEP 1: Crush Question ================= */
  const crushOptions = document.querySelectorAll('#crush-options .option-card');
  const next1 = document.getElementById('next-1');
  const crushEmoji = document.getElementById('crush-emoji');

  crushOptions.forEach((opt) => {
    opt.addEventListener('click', () => {
      if (opt.dataset.trap === 'true') {
        opt.classList.remove('shake');
        void opt.offsetWidth;
        opt.classList.add('shake');
        crushEmoji.textContent = '🚨🤥';
        showToast('آژیر دروغ‌سنج فعال شد! گزینه واقعی رو انتخاب کن 😂');
        return;
      }

      crushOptions.forEach((o) => o.classList.remove('selected'));
      opt.classList.add('selected');
      state.crush = opt.dataset.value;
      crushEmoji.textContent = '🥰✨';
      next1.disabled = false;
      showToast('جواب کاملا صحیح و تایید شده! ✅');
    });
  });

  /* ================= STEP 2: Love / Vibe Slider ================= */
  const loveSlider = document.getElementById('love-slider');
  const loveValue = document.getElementById('love-value');
  const loveCaption = document.getElementById('love-caption');
  const meterEmoji = document.getElementById('meter-emoji');

  function updateLoveUI(val) {
    loveValue.textContent = toPersianDigits(val);
    if (val >= 110) {
      loveCaption.textContent = 'اوووف! از سقف سیستم زد بالا 🔥🚀';
      meterEmoji.textContent = '🤯💖';
    } else if (val >= 95) {
      loveCaption.textContent = 'وایبمون از الان رو به آسمونه! ✨';
      meterEmoji.textContent = '😍';
    } else {
      loveCaption.textContent = 'قبوله ولی جا داره ببریش رو ۱۲۰٪ ها 😌';
      meterEmoji.textContent = '🥰';
    }
  }

  loveSlider.addEventListener('input', () => {
    const val = Number(loveSlider.value);
    if (val < 80) {
      loveValue.textContent = toPersianDigits(val);
      meterEmoji.textContent = '🤨🚫';
      loveCaption.textContent = 'ارور ۴۰۴: عدد کمتر از ۸۰٪ مجاز نیست!';
    } else {
      state.love = val;
      updateLoveUI(val);
    }
  });

  loveSlider.addEventListener('change', () => {
    const val = Number(loveSlider.value);
    if (val < 80) {
      showToast('سیستم اجازه زیر ۸۰٪ نمیده! خودکار تنظیم شد روی ۱۰۰٪ 😌');
      loveSlider.value = 100;
      state.love = 100;
      updateLoveUI(100);
    }
  });

  /* ================= STEP 3: Location Picker ================= */
  const locOptions = document.querySelectorAll('#location-options .option-card');
  const customLocationInput = document.getElementById('custom-location');
  const next3 = document.getElementById('next-3');

  locOptions.forEach((opt) => {
    opt.addEventListener('click', () => {
      locOptions.forEach((o) => o.classList.remove('selected'));
      opt.classList.add('selected');
      state.location = opt.dataset.value;
      next3.disabled = false;
    });
  });

  customLocationInput.addEventListener('input', () => {
    state.customLocation = customLocationInput.value.trim();
    if (state.customLocation) {
      next3.disabled = false;
    }
  });

  /* ================= STEP 4: Vibe / Activity ================= */
  const vibeOptions = document.querySelectorAll('#vibe-options .option-card');
  const next4 = document.getElementById('next-4');

  vibeOptions.forEach((opt) => {
    opt.addEventListener('click', () => {
      vibeOptions.forEach((o) => o.classList.remove('selected'));
      opt.classList.add('selected');
      state.vibe = opt.dataset.value;
      next4.disabled = false;
    });
  });

  /* ================= STEP 5: Day, Time & Contract ================= */
  const dayChips = document.querySelectorAll('#day-chips .chip');
  const timeChips = document.querySelectorAll('#time-chips .chip');
  const customTimeInput = document.getElementById('custom-time-note');
  const contractCheck = document.getElementById('contract-check');
  const btnFinish = document.getElementById('btn-finish');

  function validateStep5() {
    const hasTiming = Boolean((state.day && state.time) || state.customTimeNote);
    btnFinish.disabled = !(hasTiming && contractCheck.checked);
  }

  dayChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      dayChips.forEach((c) => c.classList.remove('selected'));
      chip.classList.add('selected');
      state.day = chip.dataset.value;
      validateStep5();
    });
  });

  timeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      timeChips.forEach((c) => c.classList.remove('selected'));
      chip.classList.add('selected');
      state.time = chip.dataset.value;
      validateStep5();
    });
  });

  customTimeInput.addEventListener('input', () => {
    state.customTimeNote = customTimeInput.value.trim();
    validateStep5();
  });

  contractCheck.addEventListener('change', () => {
    if (!contractCheck.checked) {
      showToast('بدون قبول کردن قوانین خوش‌گذرونی بلیت صادر نمیشه ها! 😤');
    }
    validateStep5();
  });

  btnFinish.addEventListener('click', () => {
    goToStep(6);
  });

  /* ================= Navigation Buttons ================= */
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

  /* ================= STEP 6: Ticket & Share ================= */
  function getSummaryText() {
    const locText = state.customLocation
      ? `${state.location ? state.location + ' — ' : ''}${state.customLocation}`
      : state.location;

    const timeParts = [state.day, state.time, state.customTimeNote].filter(Boolean);
    const timeText = timeParts.join(' | ');

    return [
      '🎫 بلیت رسمی دیت با شادی صادر شد!',
      '━━━━━━━━━━━━━━',
      `💘 کراش تاییدشده: ${state.crush}`,
      `📊 میزان وایب: ${toPersianDigits(state.love)}٪`,
      `📍 لوکیشن: ${locText}`,
      `🎬 برنامه دیت: ${state.vibe}`,
      `📅 زمان پیشنهادی: ${timeText}`,
      '━━━━━━━━━━━━━━',
      'وضعیت: تایید شده و غیرقابل کنسل شدن ✅😌'
    ].join('\n');
  }

  function populateTicket() {
    const locText = state.customLocation
      ? `${state.location ? state.location + ' — ' : ''}${state.customLocation}`
      : state.location;
    const timeParts = [state.day, state.time, state.customTimeNote].filter(Boolean);

    document.getElementById('sum-crush').textContent = state.crush || 'تایید شده 😎';
    document.getElementById('sum-love').textContent = `${toPersianDigits(state.love)}٪ 🔥`;
    document.getElementById('sum-location').textContent = locText || 'هر جا شادی بگه';
    document.getElementById('sum-vibe').textContent = state.vibe || 'سورپرایز';
    document.getElementById('sum-time').textContent = timeParts.join(' — ') || 'هماهنگ می‌کنیم';
  }

  const btnCopy = document.getElementById('btn-copy');
  const btnShare = document.getElementById('btn-share');
  const btnRestart = document.getElementById('btn-restart');

  async function copySummary() {
    const text = getSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('کپی شد! حالا برام توی چت بفرست 💌');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('کپی شد! حالا برام توی چت بفرست 💌');
    }
  }

  btnCopy.addEventListener('click', copySummary);

  btnShare.addEventListener('click', async () => {
    const text = getSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'بلیت رسمی دیت ✨',
          text
        });
      } catch {
        // User canceled share sheet
      }
    } else {
      await copySummary();
    }
  });

  btnRestart.addEventListener('click', () => {
    goToStep(0);
  });

  /* ================= Lightweight Confetti Engine ================= */
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#ff3b7f', '#7c3aed', '#fbbf24', '#34d399', '#60a5fa', '#fb7185'];
    const particles = Array.from({ length: 110 }, () => ({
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
      if (frame < 190) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    tick();
  }

  // Init progress bar
  goToStep(0);
})();
