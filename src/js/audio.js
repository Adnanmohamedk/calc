/* Subtle tactile key-click sound using Web Audio API (zero external files) */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function click(kind = 'normal') {
    if (!enabled) return;
    try {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = kind === 'exec' ? 'triangle' : 'sine';
      const baseFreq = kind === 'exec' ? 620 : kind === 'nav' ? 480 : kind === 'clear' ? 360 : 540;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.025);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  Casio.audio = {
    click,
    setEnabled(v) { enabled = !!v; },
    isEnabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; }
  };
})(window);
