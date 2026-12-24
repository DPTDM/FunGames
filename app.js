window.FunGames = (function () {
  const games = [];
  let activeGame = null;
  let activeCleanup = null;
  let audioCtx = null;

  const SOUND_KEY = 'fungames_sound';

  function isSoundOn() {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      return true;
    }
  }

  function setSoundOn(on) {
    try {
      localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
    } catch {
      // ignore storage errors
    }
    updateSoundButtons();
  }

  function updateSoundButtons() {
    const on = isSoundOn();
    document.querySelectorAll('.sound-icon').forEach((el) => {
      el.textContent = on ? '🔊' : '🔇';
    });
  }

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq = 440, duration = 0.06, type = 'sine', volume = 0.06, slideTo = null) {
    if (!isSoundOn()) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // ignore audio failures
    }
  }

  const sfx = {
    tap: () => playTone(520, 0.045, 'triangle', 0.05, 620),
    score: () => playTone(620, 0.09, 'sine', 0.06, 920),
    match: () => {
      playTone(523, 0.07, 'sine', 0.05, 660);
      setTimeout(() => playTone(784, 0.1, 'sine', 0.05, 980), 65);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.11, 'triangle', 0.06), i * 75);
      });
    },
    over: () => playTone(260, 0.25, 'sawtooth', 0.05, 95)
  };

  function getBest(key, fallback = 0) {
    try {
      const raw = localStorage.getItem('fungames_best_' + key);
      if (raw === null) return fallback;
      const num = Number(raw);
      return Number.isFinite(num) ? num : fallback;
    } catch {
      return fallback;
    }
  }

  function setBest(key, value) {
    try {
      localStorage.setItem('fungames_best_' + key, String(value));
    } catch {
      // ignore storage errors
    }
  }

  function register(gameDef) {
    games.push(gameDef);
  }

  function renderHub() {
    const grid = document.getElementById('game-grid');
    const gameCount = document.getElementById('hub-game-count');
    const playedCount = document.getElementById('hub-played-count');

    gameCount.textContent = String(games.length);
    let scored = 0;
    grid.innerHTML = '';

    if (games.length === 0) {
      grid.innerHTML = `
        <div class="stat-pill" style="grid-column: 1 / -1; justify-content: center; padding: 24px 16px; text-align: center;">
          <span class="stat-label">No games added yet — ready for your custom games.</span>
        </div>
      `;
      playedCount.textContent = '0';
      return;
    }

    games.forEach((game) => {
      const bestLabel = game.getBestLabel ? game.getBestLabel() : '';
      if (bestLabel && bestLabel !== '—') scored += 1;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'game-card';
      card.style.setProperty('--card-accent', game.accent || '#38bdf8');
      card.innerHTML = `
        <div class="game-card-icon" aria-hidden="true">${game.icon}</div>
        <div class="game-card-body">
          <div class="game-card-title">${game.title}</div>
          <div class="game-card-desc">${game.description}</div>
        </div>
        <div class="game-card-meta">
          <span>${bestLabel ? 'Best: ' + bestLabel : 'Play now'}</span>
          <span aria-hidden="true">→</span>
        </div>
      `;
      card.addEventListener('click', () => {
        sfx.tap();
        if (game.href) {
          location.href = game.href;
        } else {
          openGame(game.id);
        }
      });
      grid.appendChild(card);
    });

    playedCount.textContent = String(scored);
  }

  function showHome() {
    if (activeCleanup) {
      try {
        activeCleanup();
      } catch {
        // ignore cleanup error
      }
      activeCleanup = null;
    }
    activeGame = null;
    const stage = document.getElementById('game-stage');
    stage.innerHTML = '';

    const gameView = document.getElementById('game-view');
    const homeView = document.getElementById('home-view');
    gameView.classList.remove('active');
    gameView.hidden = true;
    homeView.hidden = false;
    homeView.classList.add('active');
    renderHub();
  }

  function openGame(id, pushHash = true) {
    const game = games.find((g) => g.id === id);
    if (!game) {
      showHome();
      return;
    }

    if (activeCleanup) {
      try {
        activeCleanup();
      } catch {
        // ignore cleanup error
      }
      activeCleanup = null;
    }

    activeGame = game;
    document.getElementById('active-game-title').textContent = game.title;
    document.getElementById('active-game-sub').textContent = game.subtitle || game.description;

    const homeView = document.getElementById('home-view');
    const gameView = document.getElementById('game-view');
    const stage = document.getElementById('game-stage');
    stage.innerHTML = '';

    homeView.classList.remove('active');
    homeView.hidden = true;
    gameView.hidden = false;
    gameView.classList.add('active');

    if (pushHash && location.hash !== '#' + id) {
      location.hash = '#' + id;
    }

    const cleanup = game.mount(stage, {
      sfx,
      getBest,
      setBest,
      goHome: () => {
        location.hash = '';
      }
    });
    if (typeof cleanup === 'function') {
      activeCleanup = cleanup;
    }
  }

  function syncFromHash() {
    const id = location.hash.replace(/^#/, '').trim();
    if (id && games.some((g) => g.id === id)) {
      if (!activeGame || activeGame.id !== id) {
        openGame(id, false);
      }
    } else {
      showHome();
    }
  }

  function bindSwipe(el, onDir, threshold = 24) {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    function onStart(e) {
      if (!e.touches || e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    }

    function onMove(e) {
      if (!tracking) return;
      e.preventDefault();
    }

    function onEnd(e) {
      if (!tracking) return;
      tracking = false;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        onDir(dx > 0 ? 'right' : 'left');
      } else {
        onDir(dy > 0 ? 'down' : 'up');
      }
    }

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
    };
  }

  function init() {
    updateSoundButtons();

    ['sound-toggle-home', 'sound-toggle-game'].forEach((btnId) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          const next = !isSoundOn();
          setSoundOn(next);
          if (next) sfx.tap();
        });
      }
    });

    document.getElementById('back-btn').addEventListener('click', () => {
      sfx.tap();
      location.hash = '';
      showHome();
    });

    window.addEventListener('hashchange', syncFromHash);
    syncFromHash();

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  return {
    register,
    init,
    getBest,
    setBest,
    bindSwipe,
    sfx
  };
})();
