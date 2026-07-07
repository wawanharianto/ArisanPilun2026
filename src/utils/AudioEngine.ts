/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private drumRollNode: ScriptProcessorNode | null = null;
  private drumGain: GainNode | null = null;
  private isMuted: boolean = false;

  private init() {
    if (!this.ctx) {
      // Create audio context on first user interaction
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public playClick() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  public playTick() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.setValueAtTime(200, this.ctx.currentTime + 0.01);

    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.02);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.02);
  }

  public playCountdown(isGo: boolean = false) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const freq = isGo ? 880 : 440; // High A vs Low A
    const duration = isGo ? 0.3 : 0.15;

    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  /**
   * Synthesize a snare drum-like noise roll
   */
  public startDrumRoll() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    // If already playing, stop first
    this.stopDrumRoll(false);

    const bufferSize = 4096;
    // We use ScriptProcessorNode for wide compatibility, though AudioWorklet is modern
    // since we're generating procedural noise it's simple and reliable
    const proc = this.ctx.createScriptProcessor(bufferSize, 1, 1);
    this.drumRollNode = proc;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
    filter.Q.setValueAtTime(2, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    this.drumGain = gain;
    gain.gain.setValueAtTime(0.0, this.ctx.currentTime);
    // Build up volume over 3 seconds
    gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + 3.0);

    // Procedural White Noise Generator
    proc.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0);
      const time = this.ctx ? this.ctx.currentTime : 0;
      // Snare drum roll tremolo effect: modulate amplitude at 15Hz - 25Hz
      const tremolo = 0.6 + 0.4 * Math.sin(time * 2 * Math.PI * 18);
      for (let i = 0; i < bufferSize; i++) {
        const noise = Math.random() * 2 - 1;
        output[i] = noise * tremolo;
      }
    };

    // Sub-oscillator for the low frequency kettle-drum/timpani body
    const timpaniOsc = this.ctx.createOscillator();
    timpaniOsc.type = 'triangle';
    timpaniOsc.frequency.setValueAtTime(90, this.ctx.currentTime);
    timpaniOsc.frequency.linearRampToValueAtTime(130, this.ctx.currentTime + 3.0);

    const timpaniGain = this.ctx.createGain();
    timpaniGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
    timpaniGain.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + 3.0);

    // Connect noise path
    proc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    // Connect timpani path
    timpaniOsc.connect(timpaniGain);
    timpaniGain.connect(this.ctx.destination);

    timpaniOsc.start();

    // Store references to clean up
    (proc as any).timpaniOsc = timpaniOsc;
    (proc as any).timpaniGain = timpaniGain;
  }

  public stopDrumRoll(triggerCrash: boolean = true) {
    if (this.drumRollNode) {
      try {
        const node = this.drumRollNode as any;
        if (node.timpaniOsc) {
          node.timpaniOsc.stop();
          node.timpaniOsc.disconnect();
        }
        if (node.timpaniGain) {
          node.timpaniGain.disconnect();
        }
        this.drumRollNode.disconnect();
        if (this.drumGain) {
          this.drumGain.disconnect();
        }
      } catch (e) {
        console.error("Error stopping drum roll", e);
      }
      this.drumRollNode = null;
      this.drumGain = null;
    }

    if (triggerCrash && !this.isMuted) {
      this.playCrash();
    }
  }

  private playCrash() {
    if (!this.ctx) return;

    // Synthesize a cymbal/bass drum crash
    const now = this.ctx.currentTime;

    // 1. Kick/Impact body
    const kickOsc = this.ctx.createOscillator();
    const kickGain = this.ctx.createGain();
    kickOsc.type = 'sine';
    kickOsc.frequency.setValueAtTime(150, now);
    kickOsc.frequency.exponentialRampToValueAtTime(45, now + 0.15);
    kickGain.gain.setValueAtTime(0.3, now);
    kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    kickOsc.connect(kickGain);
    kickGain.connect(this.ctx.destination);
    kickOsc.start(now);
    kickOsc.stop(now + 0.55);

    // 2. High-frequency cymbal crash using noise with highpass filter
    const bufferSize = 4096 * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const crashSource = this.ctx.createBufferSource();
    crashSource.buffer = noiseBuffer;

    const crashFilter = this.ctx.createBiquadFilter();
    crashFilter.type = 'highpass';
    crashFilter.frequency.setValueAtTime(2500, now);

    const crashGain = this.ctx.createGain();
    crashGain.gain.setValueAtTime(0.15, now);
    crashGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    crashSource.connect(crashFilter);
    crashFilter.connect(crashGain);
    crashGain.connect(this.ctx.destination);

    crashSource.start(now);
    crashSource.stop(now + 1.25);
  }

  public playFanfare() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Play a glorious golden World Cup theme chord arpeggio
    // Major triad (C4, E4, G4, C5) with delay, then sustain and fade
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      
      // Vibrato
      const lfo = this.ctx!.createOscillator();
      const lfoGain = this.ctx!.createGain();
      lfo.frequency.setValueAtTime(6, now); // 6 Hz vibrato
      lfoGain.gain.setValueAtTime(3, now); // pitch depth
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now + idx * 0.08);
      lfo.stop(now + 1.8);

      gain.gain.setValueAtTime(0, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.1, now + idx * 0.08 + 0.05);
      gain.gain.setValueAtTime(0.1, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + 1.85);
    });

    // High sparkling chimes
    for (let i = 0; i < 6; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const chimeFreq = 1500 + Math.random() * 1000;
      const chimeStart = now + 0.4 + i * 0.12;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(chimeFreq, chimeStart);

      gain.gain.setValueAtTime(0.03, chimeStart);
      gain.gain.exponentialRampToValueAtTime(0.001, chimeStart + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(chimeStart);
      osc.stop(chimeStart + 0.4);
    }
  }
}

export const audio = new AudioEngine();
