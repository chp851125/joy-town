import { muted } from '../lib/store';
import type { Sound } from './types';

/** 用瀏覽器內建的合成器發聲，不需要音檔。每個音是 [頻率, 開始秒數, 長度]。 */
const notes: Record<Sound, [number, number, number][]> = {
  tap: [[420, 0, 0.05]],
  jump: [[380, 0, 0.06], [560, 0.05, 0.08]],
  good: [[660, 0, 0.08], [880, 0.07, 0.12]],
  great: [[660, 0, 0.08], [880, 0.07, 0.08], [1175, 0.14, 0.18]],
  bad: [[240, 0, 0.12], [170, 0.1, 0.2]],
  pop: [[880, 0, 0.03], [300, 0.02, 0.05]],
  splash: [[520, 0, 0.05], [640, 0.04, 0.05], [580, 0.08, 0.06]],
  over: [[440, 0, 0.14], [370, 0.14, 0.14], [294, 0.28, 0.3]],
};
let audio: AudioContext | undefined;

export const playSound = (name: Sound) => {
  if (muted.get()) return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    for (const [frequency, delay, length] of notes[name]) {
      const at = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.16, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + length);
    }
  } catch {
    /* 沒有聲音也要能玩 */
  }
};
