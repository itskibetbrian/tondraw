"use client";

type SoundKey = "spin" | "win_small" | "win_big" | "jackpot" | "free_spin" | "nothing" | "click";

type HowlInstance = {
  play: () => void;
  stop: () => void;
  mute: (muted: boolean) => void;
  playing: () => boolean;
};

const STORAGE_KEY = "tondraw.sound.muted";

const soundConfig: Record<SoundKey, { src: string; loop?: boolean; volume?: number }> = {
  spin: { src: "/sounds/spin.mp3", loop: true, volume: 0.45 },
  win_small: { src: "/sounds/win_small.mp3", volume: 0.5 },
  win_big: { src: "/sounds/win_big.mp3", volume: 0.65 },
  jackpot: { src: "/sounds/jackpot.mp3", volume: 0.8 },
  free_spin: { src: "/sounds/free_spin.mp3", volume: 0.55 },
  nothing: { src: "/sounds/nothing.mp3", volume: 0.45 },
  click: { src: "/sounds/click.mp3", volume: 0.35 },
};

function createSilentHowl(): HowlInstance {
  return {
    play: () => undefined,
    stop: () => undefined,
    mute: () => undefined,
    playing: () => false,
  };
}

class SoundManagerImpl {
  private muted = false;
  private sounds = new Map<SoundKey, HowlInstance>();

  constructor() {
    if (typeof window !== "undefined") {
      this.muted = window.localStorage.getItem(STORAGE_KEY) === "true";
    }
  }

  private buildHowl(sound: SoundKey): HowlInstance {
    if (typeof window === "undefined") {
      return createSilentHowl();
    }

    const { Howl } = require("howler") as {
      Howl: new (config: { src: string[]; loop?: boolean; volume?: number }) => HowlInstance;
    };
    const config = soundConfig[sound];
    const howl = new Howl({
      src: [config.src],
      loop: config.loop ?? false,
      volume: config.volume ?? 0.5,
    });
    howl.mute(this.muted);
    return howl;
  }

  private getHowl(sound: SoundKey): HowlInstance {
    const existing = this.sounds.get(sound);
    if (existing) {
      return existing;
    }

    const howl = this.buildHowl(sound);
    this.sounds.set(sound, howl);
    return howl;
  }

  play(sound: SoundKey): void {
    const howl = this.getHowl(sound);
    if (sound === "spin" && howl.playing()) {
      return;
    }
    howl.play();
  }

  stop(sound: SoundKey): void {
    this.sounds.get(sound)?.stop();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, String(muted));
    }
    this.sounds.forEach((howl) => howl.mute(muted));
  }

  isMuted(): boolean {
    return this.muted;
  }
}

export const SoundManager = new SoundManagerImpl();
