// ============================================================
// Audio Manager - BGM & SFX System
// ============================================================

export interface AudioManager {
  bgmVolume: number;
  sfxVolume: number;
  currentBgm: HTMLAudioElement | null;
  sfxElements: Map<string, HTMLAudioElement>;
  unlocked: boolean;
  pendingBgmUrl: string | null;
  pendingBgmLoop: boolean;
  lastSfxPlayedAt: Map<string, number>;
  unlock(): void;
  playBgm(url: string, loop?: boolean): void;
  stopBgm(): void;
  playSfx(key: string, url: string): void;
  setBgmVolume(volume: number): void;
  setSfxVolume(volume: number): void;
}

export function createAudioManager(): AudioManager {
  const sfxElements = new Map<string, HTMLAudioElement>();
  const lastSfxPlayedAt = new Map<string, number>();

  return {
    bgmVolume: 0.6,
    sfxVolume: 0.7,
    currentBgm: null,
    sfxElements,
    unlocked: false,
    pendingBgmUrl: null,
    pendingBgmLoop: true,
    lastSfxPlayedAt,

    unlock() {
      this.unlocked = true;

      if (this.pendingBgmUrl) {
        const url = this.pendingBgmUrl;
        const loop = this.pendingBgmLoop;
        this.pendingBgmUrl = null;
        this.playBgm(url, loop);
      }
    },

    playBgm(url: string, loop = true) {
      if (this.currentBgm) {
        this.currentBgm.pause();
        this.currentBgm.currentTime = 0;
      }

      const bgm = new Audio(url);
      bgm.preload = "auto";
      bgm.loop = loop;
      bgm.volume = this.bgmVolume;

      // 最初のユーザー操作前は予約だけして再生しない
      if (!this.unlocked) {
        this.pendingBgmUrl = url;
        this.pendingBgmLoop = loop;
        this.currentBgm = bgm;
        return;
      }

      bgm.play().catch((e) => {
        console.warn("BGM autoplay blocked", e);
      });

      this.currentBgm = bgm;
    },

    stopBgm() {
      if (this.currentBgm) {
        this.currentBgm.pause();
        this.currentBgm.currentTime = 0;
        this.currentBgm = null;
      }
      this.pendingBgmUrl = null;
    },

    playSfx(key: string, url: string) {
      if (!this.unlocked) return;

      const now = performance.now();

      // 同じ効果音の連打を少し間引く
      const last = this.lastSfxPlayedAt.get(key) ?? 0;
      if (now - last < 60) return;
      this.lastSfxPlayedAt.set(key, now);

      let audio = sfxElements.get(key);

      if (!audio) {
        audio = new Audio(url);
        audio.preload = "auto";
        audio.volume = this.sfxVolume;
        sfxElements.set(key, audio);
      }

      // cloneNode だと連打で荒れやすいので新規Audioで鳴らす
      const sfx = new Audio(url);
      sfx.preload = "auto";
      sfx.volume = this.sfxVolume;
      sfx.currentTime = 0;
      sfx.play().catch(() => {});
    },

    setBgmVolume(volume: number) {
      this.bgmVolume = Math.max(0, Math.min(1, volume));
      if (this.currentBgm) {
        this.currentBgm.volume = this.bgmVolume;
      }
    },

    setSfxVolume(volume: number) {
      this.sfxVolume = Math.max(0, Math.min(1, volume));
      sfxElements.forEach((audio) => {
        audio.volume = this.sfxVolume;
      });
    },
  };
}
