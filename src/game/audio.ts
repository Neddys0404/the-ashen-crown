// Procedural score. Every region has a tonic, a mode and its own plucked ostinato.
const roots = [196, 146.83, 174.61, 220, 164.81, 185, 246.94, 123.47, 130.81, 207.65];
const motifs = [
  '02472452',
  '03723531',
  '74025420',
  '04372432',
  '70527320',
  '01475140',
  '74205247',
  '03063036',
  '07312830',
  '04797420',
];
const effects: Record<string, number[]> = {
  step: [98],
  hit: [120, 60],
  sword: [335, 145],
  heavy: [170, 85, 48],
  door: [163, 220],
  pickup: [523, 659, 784],
  talk: [392, 440],
  magic: [440, 660, 880, 1108],
  menu: [587, 784],
  boss: [98, 82, 65],
  hurt: [115, 58],
  win: [392, 494, 587, 784],
};
export class Score {
  audio?: AudioContext;
  master?: GainNode;
  beat = 0;
  next = 0;
  start(volume: number) {
    if (!window.AudioContext) return;
    if (!this.audio) {
      this.audio = new AudioContext();
      this.master = this.audio.createGain();
      this.master.connect(this.audio.destination);
    }
    void this.audio.resume();
    this.master!.gain.value = volume;
  }
  tone(freq: number, duration: number, gain: number, wave: OscillatorType = 'sine', delay = 0) {
    const a = this.audio;
    if (!a || !this.master || !this.master.gain.value) return;
    const o = a.createOscillator(),
      g = a.createGain(),
      t = a.currentTime + delay;
    o.type = wave;
    o.frequency.value = freq;
    o.connect(g);
    g.connect(this.master);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.035, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.start(t);
    o.stop(t + duration);
  }
  play = (id: string) =>
    effects[id]?.forEach((f, j) =>
      this.tone(
        f,
        id === 'step' ? 0.06 : 0.22,
        id === 'step' ? 0.06 : 0.15,
        id === 'sword' || id === 'hurt' ? 'sawtooth' : 'triangle',
        j * 0.064,
      ),
    );
  update(region: number, time: number, danger: boolean) {
    if (time < this.next) return;
    this.next = time + (danger ? 0.27 : 0.47 + (region % 3) * 0.07);
    const i = this.beat++ % 8,
      base = roots[region] * (danger ? 0.75 : 1),
      note = +motifs[region][i];
    this.tone(base * 2 ** (note / 12), 1.15, 0.08, 'triangle');
    if (i % 4 === 0) {
      this.tone(base / 2, 3, 0.12);
      this.tone(base * 0.75, 2.4, 0.052);
    }
    if (i === 3 || i === 6) this.tone(base * 2 ** (note / 12) * 2, 0.9, 0.034, 'sine', 0.19);
    if (i === 0) {
      // Filtered noise imitates wind, running water, furnaces and cave air.
      const a = this.audio;
      if (!a || !this.master) return;
      const b = a.createBuffer(1, a.sampleRate * 4, a.sampleRate),
        data = b.getChannelData(0);
      for (let j = 0; j < data.length; j++)
        data[j] = (Math.random() - 0.5) * Math.sin((Math.PI * j) / data.length) * 0.16;
      const n = a.createBufferSource(),
        f = a.createBiquadFilter();
      n.buffer = b;
      f.frequency.value = [810, 410, 530, 180, 1600, 350, 630, 230, 310, 760][region];
      n.connect(f);
      f.connect(this.master);
      n.start();
    }
  }
}
