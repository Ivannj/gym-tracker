let ctx: AudioContext | null = null;

/** iOS solo permite audio tras un gesto del usuario: llamar en un toque para desbloquearlo. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* sin audio */
  }
}

export function beep(times = 3) {
  try {
    ctx ??= new AudioContext();
    const c = ctx;
    for (let i = 0; i < times; i++) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = 880;
      o.connect(g);
      g.connect(c.destination);
      const t = c.currentTime + i * 0.3;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.start(t);
      o.stop(t + 0.22);
    }
  } catch {
    /* sin audio */
  }
  if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200]);
}
