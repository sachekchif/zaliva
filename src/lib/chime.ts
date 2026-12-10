// A short two-note "tlung" for a placed order. Call ready() inside the tap, or phones stay silent.
let audio: AudioContext | undefined;

export function ready() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound on this device */ }
}

export function chime() {
  if (!audio) return;
  [880, 1320].forEach((freq, i) => {
    const note = audio!.createOscillator();
    const volume = audio!.createGain();
    const at = audio!.currentTime + i * 0.1;
    note.frequency.value = freq;
    volume.gain.setValueAtTime(0.18, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
    note.connect(volume).connect(audio!.destination);
    note.start(at);
    note.stop(at + 0.36);
  });
}
