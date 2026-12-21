// A simple scoreboard buzzer made with the browser's built-in audio (no sound files needed).
let ctx: AudioContext | null = null;

/** Browsers only allow sound after a tap/click, so we "wake up" audio on the first one. */
export function primeAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* audio unavailable */
  }
}

export function buzz(durationSec = 1.4) {
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.setValueAtTime(0.25, t + durationSec - 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec);
    gain.connect(ctx.destination);
    for (const freq of [220, 233]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + durationSec);
    }
  } catch {
    /* audio unavailable */
  }
}

export function tick() {
  if (navigator.vibrate) navigator.vibrate(12);
}
