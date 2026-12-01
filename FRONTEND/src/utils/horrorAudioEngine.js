/**
 * Horror Audio Engine managing looped `/website.mp3` ambience, tactile Web Audio SFX
 * (clicks, hovers, portal transitions, scroll creaks), and the `/registration-horror.mp3`
 * creepy confirmation voice track with automatic background ducking.
 */
const BG_TRACK_URL = '/website.mp3';
const VOICE_TRACK_URL = '/registration-horror.mp3';
const BG_VOLUME_SCALE = 0.65;
const VOICE_DUCK_FACTOR = 0.18;

const clamp01 = (val) => Math.max(0, Math.min(1, Number.isFinite(val) ? val : 0.68));

class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.delayIn = null;
    this.noiseBuffer = null;

    this.bgAudio = null;
    this.bgFadeTimer = null;
    this.bgStartPromise = null;
    this.voiceAudio = null;
    this.voiceCallbacks = null;
    this.isVoicePlaying = false;

    this.isEnabled = true;
    this.isPlayingAmbience = false;
    this.volume = 0.68;

    this.lastHoverAt = 0;
    this.lastClickAt = 0;
    this.lastCreakAt = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.01, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.isEnabled ? this.volume : 0,
        this.ctx.currentTime
      );

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Dark ancient-cavern stereo feedback delay bus for UI SFX
      this.delayIn = this.ctx.createGain();
      this.delayIn.gain.setValueAtTime(0.42, this.ctx.currentTime);

      const delayL = this.ctx.createDelay(1.0);
      delayL.delayTime.setValueAtTime(0.28, this.ctx.currentTime);
      const delayR = this.ctx.createDelay(1.0);
      delayR.delayTime.setValueAtTime(0.41, this.ctx.currentTime);

      const dampFilter = this.ctx.createBiquadFilter();
      dampFilter.type = 'lowpass';
      dampFilter.frequency.setValueAtTime(1150, this.ctx.currentTime);

      const feedback = this.ctx.createGain();
      feedback.gain.setValueAtTime(0.32, this.ctx.currentTime);

      this.delayIn.connect(delayL);
      delayL.connect(dampFilter);
      dampFilter.connect(delayR);
      delayR.connect(feedback);
      feedback.connect(delayL);

      dampFilter.connect(this.masterGain);
      delayR.connect(this.masterGain);

      this.noiseBuffer = this.buildBrownPinkNoiseBuffer(this.ctx, 3.0);
    }

    return this.ctx;
  }

  ensureBgAudio() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgAudio) {
      const audio = new Audio(BG_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audio.addEventListener('play', () => {
        this.isPlayingAmbience = true;
      });
      audio.addEventListener('pause', () => {
        this.isPlayingAmbience = false;
      });
      this.bgAudio = audio;
    }
    return this.bgAudio;
  }

  ensureVoiceAudio() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.voiceAudio) {
      const audio = new Audio(VOICE_TRACK_URL);
      audio.loop = false;
      audio.preload = 'auto';
      audio.volume = clamp01(Math.max(0.55, this.volume));
      const handleFinish = () => {
        if (!this.isVoicePlaying) return;
        this.isVoicePlaying = false;
        this.fadeBgVolume(this.getTargetBgVolume(false), 380);
        this.voiceCallbacks?.(false);
      };
      audio.addEventListener('ended', handleFinish);
      audio.addEventListener('error', handleFinish);
      this.voiceAudio = audio;
    }
    return this.voiceAudio;
  }

  getTargetBgVolume(ducked = this.isVoicePlaying) {
    if (!this.isEnabled) return 0;
    const base = clamp01(this.volume) * BG_VOLUME_SCALE;
    return clamp01(ducked ? base * VOICE_DUCK_FACTOR : base);
  }

  fadeBgVolume(targetVol, durationMs = 260, { pauseOnZero = false } = {}) {
    const audio = this.bgAudio;
    if (!audio) return;

    if (this.bgFadeTimer) {
      clearInterval(this.bgFadeTimer);
      this.bgFadeTimer = null;
    }

    const startVol = audio.volume;
    const cleanTarget = clamp01(targetVol);
    if (durationMs <= 0 || Math.abs(startVol - cleanTarget) < 0.005) {
      audio.volume = cleanTarget;
      if (pauseOnZero && cleanTarget === 0) {
        audio.pause();
        this.isPlayingAmbience = false;
      }
      return;
    }

    const steps = Math.max(4, Math.round(durationMs / 25));
    let step = 0;
    this.bgFadeTimer = setInterval(() => {
      step += 1;
      const progress = Math.min(1, step / steps);
      audio.volume = clamp01(startVol + (cleanTarget - startVol) * progress);
      if (progress >= 1) {
        clearInterval(this.bgFadeTimer);
        this.bgFadeTimer = null;
        if (pauseOnZero && cleanTarget === 0) {
          audio.pause();
          this.isPlayingAmbience = false;
        }
      }
    }, 25);
  }

  buildBrownPinkNoiseBuffer(ctx, durationSec) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = Math.max(-1, Math.min(1, lastOut * 2.8 + white * 0.18));
    }
    return buffer;
  }

  getState() {
    const ctxRunning = this.ctx?.state === 'running';
    const bgActive = Boolean(this.bgAudio && !this.bgAudio.paused);
    if (ctxRunning || bgActive) return 'running';
    return this.ctx ? this.ctx.state : 'uninitialized';
  }

  async unlockAndStart() {
    const ctx = this.ensureContext();
    let ctxOk = false;
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        ctxOk = ctx.state === 'running';
      } catch {
        ctxOk = false;
      }
    }

    let bgOk = false;
    if (this.isEnabled) {
      bgOk = await this.startAmbience();
    }

    return ctxOk || bgOk;
  }

  setEnabled(nextEnabled) {
    this.isEnabled = Boolean(nextEnabled);
    const ctx = this.ctx;
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        this.isEnabled ? this.volume : 0,
        now,
        0.16
      );
    }

    if (this.isEnabled) {
      this.unlockAndStart();
    } else {
      this.stopAmbience();
      this.stopRegistrationVoice();
    }
  }

  setVolume(nextVol) {
    this.volume = clamp01(nextVol);
    if (this.ctx && this.masterGain && this.isEnabled) {
      this.masterGain.gain.setTargetAtTime(
        this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
    if (this.bgAudio && this.isEnabled) {
      this.fadeBgVolume(this.getTargetBgVolume(), 90);
    }
    if (this.voiceAudio) {
      this.voiceAudio.volume = clamp01(Math.max(0.55, this.volume));
    }
  }

  async startAmbience() {
    if (!this.isEnabled) return false;
    const audio = this.ensureBgAudio();
    if (!audio) return false;

    if (!audio.paused) {
      this.isPlayingAmbience = true;
      this.fadeBgVolume(this.getTargetBgVolume(), 220);
      return true;
    }

    if (this.bgStartPromise) {
      return this.bgStartPromise;
    }

    this.bgStartPromise = (async () => {
      try {
        audio.volume = 0;
        await audio.play();
        this.isPlayingAmbience = true;
        this.fadeBgVolume(this.getTargetBgVolume(), 650);
        return true;
      } catch {
        this.isPlayingAmbience = false;
        return false;
      } finally {
        this.bgStartPromise = null;
      }
    })();

    return this.bgStartPromise;
  }

  stopAmbience() {
    if (!this.bgAudio) return;
    this.fadeBgVolume(0, 260, { pauseOnZero: true });
  }

  /**
   * Synchronously primes the confirmation voice `<audio>` inside the Submit button click
   * gesture so mobile & desktop browsers allow playback right after the API responds.
   */
  primeRegistrationVoice() {
    const audio = this.ensureVoiceAudio();
    if (!audio) return;
    try {
      audio.load();
      audio.muted = true;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!this.isVoicePlaying) {
            audio.pause();
            audio.currentTime = 0;
          }
          audio.muted = false;
        }).catch(() => {
          audio.muted = false;
        });
      } else {
        audio.muted = false;
      }
    } catch {
      audio.muted = false;
    }
  }

  async playRegistrationSuccessVoice({ force = false, onStateChange = null } = {}) {
    if (!this.isEnabled && !force) {
      onStateChange?.(false);
      return false;
    }

    const audio = this.ensureVoiceAudio();
    if (!audio) {
      onStateChange?.(false);
      return false;
    }

    this.voiceCallbacks = onStateChange;

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      audio.volume = clamp01(Math.max(0.55, this.volume));

      this.isVoicePlaying = true;
      this.fadeBgVolume(this.getTargetBgVolume(true), 200);
      await audio.play();
      onStateChange?.(true);
      return true;
    } catch {
      this.isVoicePlaying = false;
      this.fadeBgVolume(this.getTargetBgVolume(false), 260);
      onStateChange?.(false);
      return false;
    }
  }

  stopRegistrationVoice() {
    if (!this.voiceAudio) return;
    try {
      this.voiceAudio.pause();
      this.voiceAudio.currentTime = 0;
    } catch {
      // ignore audio stop errors
    }
    this.isVoicePlaying = false;
    this.fadeBgVolume(this.getTargetBgVolume(false), 300);
    this.voiceCallbacks?.(false);
  }

  triggerEerieTempleChime() {
    const ctx = this.ctx;
    if (!ctx || !this.isEnabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const partials = [293.66, 415.3, 622.25, 880.0];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 3, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 3.0);

      const g = ctx.createGain();
      const peak = 0.05 / (idx + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8 - idx * 0.35);

      osc.connect(g);
      g.connect(this.masterGain);
      g.connect(this.delayIn);
      osc.start(now);
      osc.stop(now + 3.1);
    });
  }

  playHover() {
    if (!this.isEnabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 95) return;
    this.lastHoverAt = nowMs;

    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.085);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(g);
    g.connect(this.delayIn);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playClick() {
    if (!this.isEnabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastClickAt < 65) return;
    this.lastClickAt = nowMs;

    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(118, now);
    thud.frequency.exponentialRampToValueAtTime(46, now + 0.14);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.14, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.18);

    const metallic = ctx.createOscillator();
    metallic.type = 'sine';
    metallic.frequency.setValueAtTime(587.33, now);
    metallic.frequency.exponentialRampToValueAtTime(293.66, now + 0.22);

    const metalGain = ctx.createGain();
    metalGain.gain.setValueAtTime(0.055, now);
    metalGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    metallic.connect(metalGain);
    metalGain.connect(this.delayIn);
    metallic.start(now);
    metallic.stop(now + 0.26);
  }

  playRouteTransition() {
    if (!this.isEnabled) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.6, now);
      bp.frequency.setValueAtTime(160, now);
      bp.frequency.exponentialRampToValueAtTime(860, now + 0.24);
      bp.frequency.exponentialRampToValueAtTime(120, now + 0.85);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      g.connect(this.delayIn);
      src.start(now);
      src.stop(now + 0.92);
    }

    const portalSub = ctx.createOscillator();
    portalSub.type = 'sine';
    portalSub.frequency.setValueAtTime(73.4, now);
    portalSub.frequency.exponentialRampToValueAtTime(36.7, now + 0.7);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.11, now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    portalSub.connect(subG);
    subG.connect(this.masterGain);
    portalSub.start(now);
    portalSub.stop(now + 0.8);
  }

  playDepthCreak() {
    if (!this.isEnabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastCreakAt < 1800) return;
    this.lastCreakAt = nowMs;

    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(64, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.55);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(140, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    sub.connect(lp);
    lp.connect(g);
    g.connect(this.delayIn);
    sub.start(now);
    sub.stop(now + 0.65);
  }
}

export const horrorAudio = new HorrorAudioEngine();
