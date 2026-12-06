// Tiny sounds, and nothing else: short oscillator blips for a click, a
// pickup, a solved puzzle and the win. The audio context is created on the
// first user gesture only, and every failure is swallowed — a silent game is
// better than a broken one.
export function createSound() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** A blip: `frequency` Hz, `seconds` long, `type` waveform, `gain` volume. */
  function blip(frequency, seconds, type, gain) {
    const audio = ensure();
    if (!audio) return;
    try {
      if (audio.state === 'suspended') void audio.resume();
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(gain, audio.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + seconds);
    } catch {
      // Sound is decoration; never let it break the game.
    }
  }

  return {
    click() { blip(620, 0.06, 'sine', 0.05); },
    take() { blip(880, 0.09, 'triangle', 0.07); setTimeout(() => blip(1320, 0.1, 'triangle', 0.06), 70); },
    solve() { blip(523, 0.12, 'triangle', 0.07); setTimeout(() => blip(784, 0.16, 'triangle', 0.07), 110); },
    travel() { blip(392, 0.1, 'sine', 0.05); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.08), i * 140));
    },
  };
}
