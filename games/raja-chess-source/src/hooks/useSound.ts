import { useCallback, useRef } from 'react';

export type SoundEffectType =
  | 'move'
  | 'capture'
  | 'check'
  | 'checkmate'
  | 'start'
  | 'end'
  | 'button'
  | 'promotion';

/**
 * Pure Web Audio API chess sound synthesizer.
 * Zero external copyrighted files, zero broken asset URLs, respects browser autoplay policies.
 */
export function useSound(enabled: boolean, volume: number) {
  const ctxRef = useRef<AudioContext | null>(null);

  const getContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {
        // Autoplay blocked until user gesture
      });
    }
    return ctxRef.current;
  }, []);

  const play = useCallback(
    (type: SoundEffectType) => {
      if (!enabled || volume <= 0.01) return;
      const ctx = getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const gainMaster = Math.min(1, Math.max(0, volume));

      const playTone = (
        freqStart: number,
        freqEnd: number,
        duration: number,
        wave: OscillatorType,
        vol: number,
        delay = 0
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freqStart, now + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + delay + duration);

        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(vol * gainMaster, now + delay + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.02);
      };

      switch (type) {
        case 'move':
          // Crisp warm wooden tap
          playTone(230, 115, 0.075, 'triangle', 0.35);
          playTone(540, 220, 0.035, 'sine', 0.14);
          break;
        case 'capture':
          // Punchy wooden strike
          playTone(320, 95, 0.11, 'triangle', 0.45);
          playTone(680, 180, 0.06, 'sawtooth', 0.16);
          break;
        case 'check':
          // Alert double chime
          playTone(660, 620, 0.14, 'triangle', 0.3);
          playTone(880, 820, 0.18, 'sine', 0.25, 0.09);
          break;
        case 'promotion':
          // Ascending royal arpeggio
          playTone(523.25, 523.25, 0.12, 'triangle', 0.28, 0);
          playTone(659.25, 659.25, 0.12, 'triangle', 0.28, 0.07);
          playTone(783.99, 783.99, 0.22, 'sine', 0.32, 0.14);
          break;
        case 'checkmate':
          // Grand fanfare chord
          playTone(392.0, 392.0, 0.22, 'triangle', 0.28, 0);
          playTone(523.25, 523.25, 0.25, 'triangle', 0.3, 0.1);
          playTone(659.25, 659.25, 0.35, 'sine', 0.32, 0.2);
          playTone(783.99, 783.99, 0.45, 'sine', 0.32, 0.28);
          break;
        case 'start':
          playTone(440, 554.37, 0.14, 'sine', 0.22, 0);
          playTone(554.37, 659.25, 0.18, 'triangle', 0.24, 0.09);
          break;
        case 'end':
          playTone(523.25, 440, 0.18, 'sine', 0.24, 0);
          playTone(392.0, 329.63, 0.28, 'triangle', 0.25, 0.12);
          break;
        case 'button':
          playTone(580, 420, 0.035, 'sine', 0.12);
          break;
      }
    },
    [enabled, volume, getContext]
  );

  return { play };
}
