export function chime(): void {
  if (!document.hasFocus()) return;
  try {
    const context = new AudioContext();
    void context.resume().catch(() => undefined);
    const start = context.currentTime;
    let last: OscillatorNode | null = null;
    [659.25, 880].forEach((frequency, index) => {
      const at = start + index * 0.22;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.12, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.75);
      last = oscillator;
    });
    const final = last as OscillatorNode | null;
    if (final) final.onended = () => void context.close().catch(() => undefined);
  } catch {
    return;
  }
}
