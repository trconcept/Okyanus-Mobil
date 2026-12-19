export class OceanAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;

  // Deep underwater hydrophone bed + orbital gravity pull resonance + mini-boss encounter tension + echoing whale bus
  private deepBedGain: GainNode | null = null;
  private deepBedFilter: BiquadFilterNode | null = null;
  private deepBedSource: AudioBufferSourceNode | null = null;
  private deepSubOsc: OscillatorNode | null = null;
  private orbitPullGain: GainNode | null = null;
  private orbitPullOscA: OscillatorNode | null = null;
  private orbitPullOscB: OscillatorNode | null = null;
  private orbitPullFilter: BiquadFilterNode | null = null;
  private bossTensionGain: GainNode | null = null;
  private bossOscA: OscillatorNode | null = null;
  private bossOscB: OscillatorNode | null = null;
  private bossPulseLfo: OscillatorNode | null = null;
  private whaleInputGain: GainNode | null = null;

  private muted = false;
  private paused = false;
  private depth01 = 0;
  private activeWeather: 'clear' | 'storm' | 'blizzard' | 'ashfall' = 'clear';
  private bossActive = false;
  private lastBossKind: 'giant_squid' | 'mako_boss' | null = null;
  private bossCueCooldown = 0;
  private whaleTimer = 4.5;
  private bubbleTimer = 2.4;
  private pressurePulseTimer = 5.2;
  private whaleVariantIndex = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGain();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.syncGain();
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncGain();
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.48;
        this.masterGain.connect(this.ctx.destination);
        this.startOceanAmbience();
        this.startDeepUnderwaterBeds();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncGain();
  }

  private syncGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const active = !this.muted && !this.paused;

    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.48, now, 0.04);

    if (this.ambienceGain && this.ambienceFilter) {
      const weatherBoost = this.activeWeather === 'storm' || this.activeWeather === 'blizzard' ? 0.045 : 0;
      const surfaceTarget = active ? 0.088 * (1 - this.depth01 * 0.42) + weatherBoost : 0;
      const cutoff =
        360 - this.depth01 * 175 + (this.activeWeather === 'blizzard' ? 160 : this.activeWeather === 'storm' ? 95 : 0);
      this.ambienceGain.gain.setTargetAtTime(surfaceTarget, now, 0.25);
      this.ambienceFilter.frequency.setTargetAtTime(cutoff, now, 0.3);
    }

    if (this.deepBedGain) {
      const ashExtra = this.activeWeather === 'ashfall' ? 0.032 : 0;
      const deepTarget = active ? 0.016 + this.depth01 * 0.125 + ashExtra : 0;
      this.deepBedGain.gain.setTargetAtTime(deepTarget, now, 0.35);
    }
    if (this.deepBedFilter && this.deepSubOsc) {
      // Deeper hydrostatic pressure lowers resonant cutoff and drops sub-pressure pitch
      const pressCutoff = 135 - this.depth01 * 48;
      const pressFreq = 50 - this.depth01 * 12;
      this.deepBedFilter.frequency.setTargetAtTime(pressCutoff, now, 0.4);
      this.deepSubOsc.frequency.setTargetAtTime(pressFreq, now, 0.45);
    }

    if (this.orbitPullGain && !active) {
      this.orbitPullGain.gain.setTargetAtTime(0, now, 0.12);
    }

    if (this.bossTensionGain) {
      const bossTarget = active && this.bossActive ? 0.145 : 0;
      this.bossTensionGain.gain.setTargetAtTime(bossTarget, now, 0.45);
    }

    if (this.whaleInputGain) {
      this.whaleInputGain.gain.setTargetAtTime(active ? 1 : 0, now, 0.18);
    }
  }

  private startOceanAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Soft pink/brown noise for gentle Earth ocean surf swell
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      const env = Math.sin((i / length) * Math.PI);
      data[i] = lastOut * 2.8 * (0.65 + 0.35 * env);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;
    this.ambienceFilter = filter;

    // Gentle wave swell LFO
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.16;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.085;

    src.connect(filter);
    filter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.masterGain);
    src.start();
    this.ambienceSource = src;
  }

  private startDeepUnderwaterBeds(): void {
    if (!this.ctx || !this.masterGain) return;

    // 1. Deep underwater sub-current hydrophone bed (band-limited pressure rumble)
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 5;
    const buf = this.ctx.createBuffer(1, length, sampleRate);
    const ch = buf.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      brown = (brown + 0.012 * w) / 1.012;
      const cross = 0.7 + 0.3 * Math.sin((i / length) * Math.PI);
      ch[i] = brown * 4.2 * cross;
    }

    const deepSrc = this.ctx.createBufferSource();
    deepSrc.buffer = buf;
    deepSrc.loop = true;

    const deepLp = this.ctx.createBiquadFilter();
    deepLp.type = 'lowpass';
    deepLp.frequency.value = 115;
    deepLp.Q.value = 1.6;
    this.deepBedFilter = deepLp;

    const deepSubOsc = this.ctx.createOscillator();
    deepSubOsc.type = 'sine';
    deepSubOsc.frequency.value = 46;
    const deepSubGain = this.ctx.createGain();
    deepSubGain.gain.value = 0.24;

    this.deepBedGain = this.ctx.createGain();
    this.deepBedGain.gain.value = 0.01;

    deepSrc.connect(deepLp);
    deepLp.connect(this.deepBedGain);
    deepSubOsc.connect(deepSubGain);
    deepSubGain.connect(this.deepBedGain);
    this.deepBedGain.connect(this.masterGain);
    deepSrc.start();
    deepSubOsc.start();
    this.deepBedSource = deepSrc;
    this.deepSubOsc = deepSubOsc;

    // 1b. Dynamic continuous orbital gravity-pull current hum (modulates smoothly with orbit radius & gyre kind!)
    const orbitOscA = this.ctx.createOscillator();
    orbitOscA.type = 'sine';
    orbitOscA.frequency.value = 96;

    const orbitOscB = this.ctx.createOscillator();
    orbitOscB.type = 'triangle';
    orbitOscB.frequency.value = 144;

    const orbitFilter = this.ctx.createBiquadFilter();
    orbitFilter.type = 'bandpass';
    orbitFilter.frequency.value = 180;
    orbitFilter.Q.value = 2.2;

    const orbitGain = this.ctx.createGain();
    orbitGain.gain.value = 0;

    orbitOscA.connect(orbitFilter);
    orbitOscB.connect(orbitFilter);
    orbitFilter.connect(orbitGain);
    orbitGain.connect(this.masterGain);
    orbitOscA.start();
    orbitOscB.start();
    this.orbitPullOscA = orbitOscA;
    this.orbitPullOscB = orbitOscB;
    this.orbitPullFilter = orbitFilter;
    this.orbitPullGain = orbitGain;

    // 2. Mini-boss encounter underwater tension drone (slow pulsing binaural sub-bass)
    const bossOscA = this.ctx.createOscillator();
    bossOscA.type = 'sawtooth';
    bossOscA.frequency.value = 52;

    const bossOscB = this.ctx.createOscillator();
    bossOscB.type = 'triangle';
    bossOscB.frequency.value = 54.4;

    const bossLp = this.ctx.createBiquadFilter();
    bossLp.type = 'lowpass';
    bossLp.frequency.value = 148;
    bossLp.Q.value = 2.4;

    const bossPulseGain = this.ctx.createGain();
    bossPulseGain.gain.value = 0.7;

    const bossPulseLfo = this.ctx.createOscillator();
    bossPulseLfo.type = 'sine';
    bossPulseLfo.frequency.value = 1.15;
    const bossPulseDepth = this.ctx.createGain();
    bossPulseDepth.gain.value = 0.28;
    bossPulseLfo.connect(bossPulseDepth);
    bossPulseDepth.connect(bossPulseGain.gain);

    this.bossTensionGain = this.ctx.createGain();
    this.bossTensionGain.gain.value = 0;

    bossOscA.connect(bossLp);
    bossOscB.connect(bossLp);
    bossLp.connect(bossPulseGain);
    bossPulseGain.connect(this.bossTensionGain);
    this.bossTensionGain.connect(this.masterGain);
    bossOscA.start();
    bossOscB.start();
    bossPulseLfo.start();
    this.bossOscA = bossOscA;
    this.bossOscB = bossOscB;
    this.bossPulseLfo = bossPulseLfo;

    // 3. Spacious underwater echo bus for distant whale songs & abyssal calls
    const whaleIn = this.ctx.createGain();
    whaleIn.gain.value = 1;

    const delay = this.ctx.createDelay(1.2);
    delay.delayTime.value = 0.44;
    const echoLp = this.ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 560;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.42;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.55;

    whaleIn.connect(this.masterGain);
    whaleIn.connect(delay);
    delay.connect(echoLp);
    echoLp.connect(feedback);
    feedback.connect(delay);
    echoLp.connect(wetGain);
    wetGain.connect(this.masterGain);

    this.whaleInputGain = whaleIn;
  }

  public updateOrbitGravityPull(
    isOrbiting: boolean,
    gyreKind: string | null,
    tightness01: number,
    angularSpeed: number,
    currentsFrozen: boolean
  ): void {
    if (!this.ctx || !this.orbitPullGain || !this.orbitPullOscA || !this.orbitPullOscB || !this.orbitPullFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const active = !this.muted && !this.paused && isOrbiting && gyreKind !== null;
    if (!active) {
      this.orbitPullGain.gain.setTargetAtTime(0, now, 0.14);
      return;
    }

    const tight = Math.max(0, Math.min(1, tightness01));
    const speedFactor = Math.max(0.5, Math.min(2.2, angularSpeed / 1.8));
    let baseFreq = 92;
    let harmonicRatio = 1.5;
    let filterHz = 190 + tight * 180;
    let targetGain = 0.045 + tight * 0.045;

    if (gyreKind === 'whirlpool') {
      baseFreq = 78 + tight * 44;
      harmonicRatio = 1.498;
      filterHz = 160 + tight * 260;
      targetGain = 0.075 + tight * 0.065;
    } else if (gyreKind === 'volcanic') {
      baseFreq = 68 + tight * 26;
      harmonicRatio = 1.333;
      filterHz = 145 + tight * 145;
      targetGain = 0.062 + tight * 0.045;
    } else if (gyreKind === 'glacial') {
      baseFreq = 128 + tight * 46;
      harmonicRatio = 2.0;
      filterHz = 320 + tight * 260;
      targetGain = 0.048 + tight * 0.036;
    } else {
      baseFreq = 92 + tight * 32;
    }

    if (currentsFrozen) {
      baseFreq *= 0.72;
      filterHz *= 0.75;
      targetGain *= 0.45;
    }

    this.orbitPullOscA.frequency.setTargetAtTime(baseFreq * (0.88 + speedFactor * 0.14), now, 0.09);
    this.orbitPullOscB.frequency.setTargetAtTime(baseFreq * harmonicRatio, now, 0.09);
    this.orbitPullFilter.frequency.setTargetAtTime(filterHz, now, 0.1);
    this.orbitPullGain.gain.setTargetAtTime(targetGain, now, 0.12);
  }

  public updateAtmosphere(
    dt: number,
    depth01: number,
    nearbyBossKind: 'giant_squid' | 'mako_boss' | null,
    activeWeather: 'clear' | 'storm' | 'blizzard' | 'ashfall' = 'clear'
  ): void {
    const clampedDepth = Math.max(0, Math.min(1, depth01));
    const bossNow = nearbyBossKind !== null;
    const needsSync =
      Math.abs(clampedDepth - this.depth01) > 0.03 ||
      bossNow !== this.bossActive ||
      activeWeather !== this.activeWeather;

    this.depth01 = clampedDepth;
    this.bossActive = bossNow;
    this.activeWeather = activeWeather;
    if (needsSync) {
      this.syncGain();
    }

    if (this.bossCueCooldown > 0) {
      this.bossCueCooldown = Math.max(0, this.bossCueCooldown - dt);
    }

    // Trigger dramatic underwater encounter sting when first meeting a mini-boss
    if (nearbyBossKind && nearbyBossKind !== this.lastBossKind && this.bossCueCooldown <= 0) {
      this.playBossEncounter(nearbyBossKind);
      this.bossCueCooldown = 11;
    }
    this.lastBossKind = nearbyBossKind;

    if (!this.ctx || this.muted || this.paused) return;

    // Schedule delicate ambient underwater bubble murmurs
    this.bubbleTimer -= dt;
    if (this.bubbleTimer <= 0) {
      this.playUnderwaterBubble(0.55 + this.depth01 * 0.45);
      this.bubbleTimer = 2.6 + Math.random() * 3.4;
    }

    // Schedule deep-water hydrostatic ambient pressure groans in deeper twilight waters
    if (this.depth01 >= 0.32) {
      this.pressurePulseTimer -= dt * (0.7 + this.depth01 * 0.8);
      if (this.pressurePulseTimer <= 0) {
        this.playDeepPressurePulse(this.depth01);
        this.pressurePulseTimer = 6.2 + Math.random() * 5.4;
      }
    }

    // Schedule haunting distant whale songs across deeper waters
    const whaleRate = this.depth01 >= 0.25 ? 1.15 : 0.65;
    this.whaleTimer -= dt * whaleRate;
    if (this.whaleTimer <= 0) {
      const intensity = 0.52 + this.depth01 * 0.48;
      this.playWhaleSong(this.whaleVariantIndex % 3, intensity);
      this.whaleVariantIndex += 1;
      this.whaleTimer = 11.5 + Math.random() * 8.5;
    }
  }

  public playDeepPressurePulse(depth01: number): void {
    if (!this.ctx || !this.whaleInputGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    const intensity = Math.max(0.25, Math.min(1, depth01));

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const startHz = 56 - intensity * 14;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, startHz * 0.72), now + 1.85);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 110;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.11 * intensity, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.95);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.whaleInputGain);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  public playWhaleSong(variant = 0, intensity = 0.85): void {
    if (!this.ctx || !this.whaleInputGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    const gainScale = Math.max(0.25, Math.min(1.1, intensity));

    const playPhrase = (
      startOffset: number,
      duration: number,
      fStart: number,
      fPeak: number,
      fEnd: number,
      peakGain: number
    ) => {
      if (!this.ctx || !this.whaleInputGain) return;
      const t0 = now + startOffset;

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(fStart, t0);
      osc1.frequency.exponentialRampToValueAtTime(fPeak, t0 + duration * 0.42);
      osc1.frequency.exponentialRampToValueAtTime(fEnd, t0 + duration);

      // Soft harmonic overtone gives authentic humpback vocal resonance
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(fStart * 2.005, t0);
      osc2.frequency.exponentialRampToValueAtTime(fPeak * 1.995, t0 + duration * 0.42);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 2.0, t0 + duration);

      // Subtle organic vocal vibrato
      const vib = this.ctx.createOscillator();
      vib.frequency.value = 3.8 + Math.random() * 1.2;
      const vibGain = this.ctx.createGain();
      vibGain.gain.value = 3.6;
      vib.connect(vibGain);
      vibGain.connect(osc1.frequency);
      vibGain.connect(osc2.frequency);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.24;

      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(fPeak * 1.7, t0);
      formant.frequency.exponentialRampToValueAtTime(Math.max(140, fEnd * 1.45), t0 + duration);
      formant.Q.value = 2.6;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0008, t0);
      env.gain.linearRampToValueAtTime(peakGain * gainScale, t0 + duration * 0.24);
      env.gain.setValueAtTime(peakGain * gainScale * 0.85, t0 + duration * 0.62);
      env.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

      osc1.connect(formant);
      osc2.connect(overtoneGain);
      overtoneGain.connect(formant);
      formant.connect(env);
      env.connect(this.whaleInputGain);

      osc1.start(t0);
      osc2.start(t0);
      vib.start(t0);
      osc1.stop(t0 + duration + 0.08);
      osc2.stop(t0 + duration + 0.08);
      vib.stop(t0 + duration + 0.08);
    };

    if (variant === 0) {
      // Plaintive humpback rising moan & gentle downward sigh
      playPhrase(0, 3.1, 138, 246, 152, 0.13);
    } else if (variant === 1) {
      // Deep abyssal blue whale resonant groan
      playPhrase(0, 3.6, 88, 134, 76, 0.15);
    } else {
      // Two-phrase distant whale call & soft answering echo
      playPhrase(0, 1.85, 178, 272, 210, 0.11);
      playPhrase(1.35, 2.25, 204, 186, 136, 0.085);
    }
  }

  public playUnderwaterBubble(intensity = 0.8): void {
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    const count = Math.random() < 0.45 ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const t = now + i * (0.09 + Math.random() * 0.07);
      const base = this.pitchJitter(310 + Math.random() * 190, 0.1);
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 2.15, t + 0.068);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.042 * intensity, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.085);
    }
  }

  public playBossEncounter(kind: 'giant_squid' | 'mako_boss'): void {
    if (!this.ctx || !this.whaleInputGain || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    if (kind === 'giant_squid') {
      // Deep abyssal kraken horn groan + resonant hydrophone sonar ping
      const horn = this.ctx.createOscillator();
      horn.type = 'sawtooth';
      horn.frequency.setValueAtTime(78, now);
      horn.frequency.exponentialRampToValueAtTime(48, now + 1.45);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 1.45);

      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.001, now);
      hg.gain.linearRampToValueAtTime(0.22, now + 0.16);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

      horn.connect(lp);
      lp.connect(hg);
      hg.connect(this.whaleInputGain);
      horn.start(now);
      horn.stop(now + 1.6);

      // Eerie deep-sea sonar ping
      const ping = this.ctx.createOscillator();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(890, now + 0.18);
      ping.frequency.exponentialRampToValueAtTime(840, now + 0.95);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.001, now + 0.18);
      pg.gain.linearRampToValueAtTime(0.08, now + 0.2);
      pg.gain.exponentialRampToValueAtTime(0.0008, now + 1.05);
      ping.connect(pg);
      pg.connect(this.whaleInputGain);
      ping.start(now + 0.18);
      ping.stop(now + 1.1);
    } else {
      // Mako Boss: deep menacing pelagic predator double-thump + water pressure rush
      [0, 0.34].forEach((offset, idx) => {
        if (!this.ctx || !this.whaleInputGain) return;
        const t = now + offset;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 68 : 82, t);
        osc.frequency.exponentialRampToValueAtTime(36, t + 0.34);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.29, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

        osc.connect(g);
        g.connect(this.whaleInputGain);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
  }

  public playUiSelect(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(460, 0.05), now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.065);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSkinUnlock(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  private pitchJitter(base: number, pct = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  public playLaunch(intensity = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Crisp splash noise sweep
    const bufLen = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(this.pitchJitter(520), now);
    bp.frequency.exponentialRampToValueAtTime(1450 * Math.min(1.25, intensity), now + 0.18);
    bp.Q.value = 1.4;

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.26, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);

    // Droplet pitch bend
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(240), now);
    osc.frequency.exponentialRampToValueAtTime(this.pitchJitter(460), now + 0.12);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.16, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playCatch(combo: number, perfect: boolean, gyreKind?: string): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];
    const idx = Math.min(scale.length - 1, Math.max(0, combo - 1));
    const freq = this.pitchJitter(scale[idx], 0.02);

    // 1. Orbital gravity-well pull-in resonant whoosh
    const pullOsc = this.ctx.createOscillator();
    pullOsc.type = 'sine';
    const pullStart = gyreKind === 'whirlpool' ? 175 : gyreKind === 'volcanic' ? 118 : 148;
    const pullEnd = gyreKind === 'glacial' ? 285 : 94;
    pullOsc.frequency.setValueAtTime(pullStart, now);
    pullOsc.frequency.exponentialRampToValueAtTime(pullEnd, now + 0.19);
    const pullGain = this.ctx.createGain();
    pullGain.gain.setValueAtTime(0.001, now);
    pullGain.gain.linearRampToValueAtTime(0.15, now + 0.025);
    pullGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    pullOsc.connect(pullGain);
    pullGain.connect(this.masterGain);
    pullOsc.start(now);
    pullOsc.stop(now + 0.24);

    // 2. Melodic lock-in chime
    const osc = this.ctx.createOscillator();
    osc.type = gyreKind === 'glacial' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);

    if (perfect) {
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 1.5, now + 0.055);
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.001, now + 0.055);
      g2.gain.linearRampToValueAtTime(0.2, now + 0.075);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc2.connect(g2);
      g2.connect(this.masterGain);
      osc2.start(now + 0.055);
      osc2.stop(now + 0.46);
    }
  }

  public playPickup(kind?: string, streak = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pearlPentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const streakIdx = Math.min(pearlPentatonic.length - 1, Math.max(0, Math.round(streak) - 1));
    const base =
      kind === 'nautilus'
        ? 698.46
        : kind === 'pearl'
          ? pearlPentatonic[streakIdx]
          : 523.25;

    // Primary resonant crystal/pearl marimba tone
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(base, 0.025), now);
    osc.frequency.exponentialRampToValueAtTime(base * (kind === 'pearl' ? 1.18 : 1.32), now + 0.09);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);

    // Glistening harmonic overtone shimmer for pearls & nautilus shells
    if (kind === 'pearl' || kind === 'nautilus') {
      const shimmer = this.ctx.createOscillator();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(base * 2.0, now + 0.02);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.001, now + 0.02);
      sg.gain.linearRampToValueAtTime(0.075, now + 0.032);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      shimmer.connect(sg);
      sg.connect(this.masterGain);
      shimmer.start(now + 0.02);
      shimmer.stop(now + 0.28);
    }
  }

  public playPowerup(kind: 'stealth' | 'freeze'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs =
      kind === 'stealth' ? [440, 554.37, 659.25, 880] : [587.33, 739.99, 880, 1174.66];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      osc.type = kind === 'stealth' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      if (kind === 'freeze') {
        osc.frequency.exponentialRampToValueAtTime(f * 1.06, t + 0.28);
      }
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playSurge(speedRatio = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.85, Math.min(1.45, speedRatio));

    // 1. Sub-bass shark tail propulsion thump
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(112 * scale, now);
    thump.frequency.exponentialRampToValueAtTime(44, now + 0.19);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.24, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.24);

    // 2. Hydrodynamic cavitation rush noise
    const bufLen = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const t = i / bufLen;
      ch[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * (1 - t * 0.35);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1780 * scale, now + 0.22);
    bp.Q.value = 1.3;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);

    // 3. Rising hydrodynamic turbine sweep
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145 * scale, now);
    osc.frequency.exponentialRampToValueAtTime(460 * scale, now + 0.2);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now);
    lp.frequency.exponentialRampToValueAtTime(1950, now + 0.18);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playTelegraph(kind?: string): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const isBoss = kind === 'giant_squid' || kind === 'mako_boss';

    const osc = this.ctx.createOscillator();
    osc.type = isBoss || kind === 'swordfish' ? 'sawtooth' : 'sine';
    const startFreq =
      kind === 'giant_squid'
        ? 92
        : kind === 'mako_boss'
          ? 76
          : kind === 'swordfish'
            ? 145
            : kind === 'swell'
              ? 210
              : 420;
    const endFreq =
      kind === 'giant_squid'
        ? 148
        : kind === 'mako_boss'
          ? 122
          : kind === 'swordfish'
            ? 230
            : kind === 'swell'
              ? 320
              : 540;
    const dur = isBoss ? 0.42 : 0.24;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = isBoss ? 420 : 650;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isBoss ? 0.16 : 0.09, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.06);
  }

  public playSwimmersFlee(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(620, 0.06), now);
    osc.frequency.exponentialRampToValueAtTime(this.pitchJitter(940, 0.06), now + 0.09);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);

    const bufLen = Math.floor(this.ctx.sampleRate * 0.24);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const flutter = 0.55 + 0.45 * Math.sin((i / bufLen) * Math.PI * 7);
      ch[i] = (Math.random() * 2 - 1) * flutter * (1 - i / bufLen);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 1.2;

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.14, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playDamage(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.26);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);

    const bufLen = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.3));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 720;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playGameOver(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [329.63, 293.66, 246.94, 196.0];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playThermalBoost(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Deep hydrothermal seabed rumble sweeping upward
    const sub = this.ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(64, now);
    sub.frequency.exponentialRampToValueAtTime(168, now + 0.42);

    const subLp = this.ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.setValueAtTime(220, now);
    subLp.frequency.exponentialRampToValueAtTime(680, now + 0.36);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    sub.connect(subLp);
    subLp.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.58);

    // 2. Pressurized underwater thermal steam jet whoosh
    const dur = 0.52;
    const bufLen = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const t = i / bufLen;
      ch[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * (1 - t * 0.45);
    }
    const jet = this.ctx.createBufferSource();
    jet.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.42);
    bp.Q.value = 1.6;

    const jg = this.ctx.createGain();
    jg.gain.setValueAtTime(0.28, now);
    jg.gain.exponentialRampToValueAtTime(0.001, now + dur);

    jet.connect(bp);
    bp.connect(jg);
    jg.connect(this.masterGain);
    jet.start(now);

    // 3. Bright buoyant shimmer chord
    const notes = [392, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playQuestClaim(withSkin = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = withSkin ? [440, 554.37, 659.25, 880, 1108.73] : [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(withSkin ? 0.16 : 0.13, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playTrophyUnlock(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.068;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playShieldBlock(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [660, 990].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.24);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now + idx * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.03);
      osc.stop(now + 0.3);
    });
  }

  public playVolcanoErupt(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.48);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public dispose(): void {
    try {
      this.ambienceSource?.stop();
      this.deepBedSource?.stop();
      this.deepSubOsc?.stop();
      this.orbitPullOscA?.stop();
      this.orbitPullOscB?.stop();
      this.bossOscA?.stop();
      this.bossOscB?.stop();
      this.bossPulseLfo?.stop();
      this.ctx?.close();
    } catch {
      // ignore audio teardown errors
    }
    this.ctx = null;
  }
}
