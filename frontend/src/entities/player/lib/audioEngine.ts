class AudioEngine {
  private audio: HTMLAudioElement;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
  }

  get element() {
    return this.audio;
  }

  async load(src: string) {
    if (this.audio.src !== src) {
      this.audio.src = src;
      this.audio.load();
    }
  }

  async play() {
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
}

export const audioEngine = new AudioEngine();
