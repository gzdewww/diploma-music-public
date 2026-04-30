class AudioEngine {
  private audio: HTMLAudioElement;
  private audioContext: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private frequencyData: Uint8Array<ArrayBuffer> | null = null;
  private timeDomainData: Float32Array<ArrayBuffer> | null = null;
  private spectrumBarsCache = new Map<number, Float32Array>();
  private waveformBinsCache = new Map<number, Float32Array>();

  constructor() {
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'metadata';
  }

  get element() {
    return this.audio;
  }

  private ensureAnalysisGraph() {
    if (typeof window === 'undefined' || typeof AudioContext === 'undefined') {
      return;
    }

    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    if (!this.sourceNode) {
      this.sourceNode = this.audioContext.createMediaElementSource(this.audio);
    }

    if (!this.analyserNode) {
      const analyser = this.audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.84;

      this.sourceNode.connect(analyser);
      analyser.connect(this.audioContext.destination);

      this.analyserNode = analyser;
      this.frequencyData = new Uint8Array(analyser.frequencyBinCount) as Uint8Array<ArrayBuffer>;
      this.timeDomainData = new Float32Array(analyser.fftSize) as Float32Array<ArrayBuffer>;
    }
  }

  async load(src: string) {
    if (this.audio.src !== src) {
      this.audio.src = src;
      this.audio.load();
    }

    this.ensureAnalysisGraph();
  }

  async play() {
    this.ensureAnalysisGraph();

    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    await this.audio.play();
  }

  pause() {
    this.audio.pause();
  }

  seek(seconds: number) {
    this.audio.currentTime = seconds;
  }

  setVolume(value: number) {
    this.audio.volume = Math.min(1, Math.max(0, value));
  }

  hasActiveAudioContext() {
    return this.audioContext?.state === 'running' && Boolean(this.analyserNode);
  }

  getSpectrumBars(count: number) {
    this.ensureAnalysisGraph();

    if (!this.analyserNode || !this.frequencyData || count <= 0) {
      return null;
    }

    const frequencyData = this.frequencyData;
    this.analyserNode.getByteFrequencyData(frequencyData);

    const bars = this.spectrumBarsCache.get(count) ?? new Float32Array(count);
    this.spectrumBarsCache.set(count, bars);

    const maxIndex = frequencyData.length - 1;
    const minIndex = 2;

    for (let index = 0; index < count; index += 1) {
      const leftRatio = Math.pow(index / count, 1.32);
      const rightRatio = Math.pow((index + 1) / count, 1.32);

      const start = Math.floor(minIndex + leftRatio * (maxIndex - minIndex));
      const end = Math.max(start + 1, Math.floor(minIndex + rightRatio * (maxIndex - minIndex)));

      let total = 0;
      let samples = 0;

      for (let cursor = start; cursor < end; cursor += 1) {
        total += frequencyData[cursor] ?? 0;
        samples += 1;
      }

      const average = samples > 0 ? total / samples : 0;
      const normalized = average / 255;
      const shaped = Math.pow(normalized, 0.92);
      const next = Math.min(1, Math.max(0.008, shaped));
      const previous = bars[index] ?? next;
      bars[index] = previous + (next - previous) * 0.24;
    }

    return bars;
  }

  getWaveformBins(count: number) {
    this.ensureAnalysisGraph();

    if (!this.analyserNode || !this.timeDomainData || count <= 0) {
      return null;
    }

    const timeDomainData = this.timeDomainData;
    this.analyserNode.getFloatTimeDomainData(timeDomainData);

    const bins = this.waveformBinsCache.get(count) ?? new Float32Array(count);
    this.waveformBinsCache.set(count, bins);

    const samplesPerBin = Math.max(1, Math.floor(timeDomainData.length / count));

    for (let index = 0; index < count; index += 1) {
      const start = index * samplesPerBin;
      const end = Math.min(timeDomainData.length, start + samplesPerBin);

      let sumSquares = 0;
      let peak = 0;
      let samples = 0;

      for (let cursor = start; cursor < end; cursor += 1) {
        const sample = timeDomainData[cursor] ?? 0;
        const abs = Math.abs(sample);
        if (abs > peak) {
          peak = abs;
        }

        sumSquares += sample * sample;
        samples += 1;
      }

      const rms = samples > 0 ? Math.sqrt(sumSquares / samples) : 0;
      const energy = Math.min(1, Math.max(0.008, Math.max(rms * 1.72, peak * 0.94)));
      const previous = bins[index] ?? energy;
      bins[index] = previous + (energy - previous) * 0.38;
    }

    return bins;
  }
}

export const audioEngine = new AudioEngine();

