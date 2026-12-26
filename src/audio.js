export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.timer = null;
    this.mode = 'menu';
    this.step = 0;
  }

  ensure() {
    if (typeof window === 'undefined') return false;
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.musicGain = this.context.createGain();
      this.sfxGain = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.musicGain.gain.value = 0.32;
      this.sfxGain.gain.value = 0.55;
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    return true;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.context.currentTime, 0.02);
  }

  tone(frequency, duration, type = 'square', volume = 0.08, delay = 0, destination = null) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination || this.sfxGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  noise(duration = 0.06, volume = 0.04, delay = 0, destination = null) {
    if (!this.context || this.muted) return;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const start = this.context.currentTime + delay;
    source.buffer = buffer;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(gain);
    gain.connect(destination || this.sfxGain);
    source.start(start);
  }

  sfx(name) {
    if (!this.context || this.muted) return;
    const sounds = {
      shoot: () => {
        this.tone(520, 0.07, 'square', 0.055);
        this.tone(780, 0.045, 'triangle', 0.035, 0.025);
      },
      jump: () => this.tone(280, 0.16, 'sine', 0.08, 0, this.sfxGain),
      dash: () => this.noise(0.12, 0.07),
      parry: () => {
        this.tone(880, 0.12, 'square', 0.09);
        this.tone(1320, 0.18, 'sine', 0.07, 0.04);
      },
      hit: () => {
        this.tone(110, 0.12, 'sawtooth', 0.08);
        this.noise(0.08, 0.05);
      },
      coin: () => {
        this.tone(988, 0.08, 'square', 0.05);
        this.tone(1318, 0.12, 'square', 0.045, 0.07);
      },
      super: () => {
        this.tone(220, 0.35, 'sawtooth', 0.08);
        this.tone(440, 0.35, 'square', 0.06, 0.08);
        this.tone(880, 0.4, 'sine', 0.07, 0.16);
      },
      explosion: () => {
        this.noise(0.28, 0.12);
        this.tone(70, 0.25, 'sawtooth', 0.09);
      },
      boss: () => {
        this.tone(82, 0.5, 'sawtooth', 0.1);
        this.tone(123, 0.5, 'square', 0.06, 0.12);
      },
      win: () => {
        [523, 659, 784, 1046].forEach((note, index) => this.tone(note, 0.22, 'square', 0.06, index * 0.12));
      },
      lose: () => {
        [392, 330, 262, 196].forEach((note, index) => this.tone(note, 0.25, 'triangle', 0.07, index * 0.14));
      },
      click: () => this.tone(440, 0.045, 'square', 0.035)
    };
    if (sounds[name]) sounds[name]();
  }

  startMusic(mode = 'map') {
    this.mode = mode;
    if (!this.ensure()) return;
    this.stopMusic();
    this.step = 0;
    const bpm = { menu: 108, map: 116, boss: 152, plane: 166, final: 168, victory: 124 }[mode] || 116;
    this.timer = setInterval(() => this.musicTick(), 60000 / bpm / 2);
    this.musicTick();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  musicTick() {
    if (!this.context || this.muted) return;
    const boss = this.mode === 'boss' || this.mode === 'plane' || this.mode === 'final';
    const roots = this.mode === 'final' ? [98, 116.54, 103.83, 138.59] : boss ? [110, 130.81, 98, 146.83] : [130.81, 146.83, 164.81, 146.83];
    const root = roots[Math.floor(this.step / 8) % roots.length];
    const melody = boss ? [0, 7, 3, 10, 7, 12, 10, 3] : [0, 4, 7, 4, 9, 7, 4, 2];
    const semitone = melody[this.step % melody.length];
    const frequency = root * Math.pow(2, semitone / 12) * 2;
    if (this.step % 4 === 0) this.tone(root / 2, 0.22, 'triangle', 0.12, 0, this.musicGain);
    if (this.step % 4 === 2) {
      this.tone(root, 0.12, 'square', 0.045, 0, this.musicGain);
      this.tone(root * 1.25, 0.12, 'square', 0.035, 0, this.musicGain);
      this.tone(root * 1.5, 0.12, 'square', 0.03, 0, this.musicGain);
    }
    this.tone(frequency, boss ? 0.09 : 0.14, boss ? 'sawtooth' : 'triangle', boss ? 0.045 : 0.055, 0, this.musicGain);
    if (this.step % 2 === 0) this.noise(0.035, boss ? 0.025 : 0.018, 0, this.musicGain);
    this.step += 1;
  }
}
