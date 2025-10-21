const sounds = new Map<string, string>();             // key -> url
const playing = new Map<string, Set<HTMLAudioElement>>(); // key -> active audio elements
let muted = false;

export function registerSound(key: string, url: string) {
  sounds.set(key, url);
}

export function registerSounds(map: Record<string, string>) {
  for (const [k, v] of Object.entries(map)) registerSound(k, v);
}

type PlayOptions = {
  volume?: number;      // 0..1
  loop?: boolean;
  rate?: number;        // playbackRate
  fromStart?: boolean;  // restart at t=0 (default true)
};

export async function playSound(key: string, opts: PlayOptions = {}): Promise<HTMLAudioElement | null> {
  const url = sounds.get(key);
  if (!url) {
    console.warn(`[sound] Unknown sound key: ${key}`);
    return null;
  }

  const { volume = 1, loop = false, rate = 1, fromStart = true } = opts;

  const audio = new Audio(url);
  audio.loop = loop;
  audio.volume = muted ? 0 : volume;
  audio.playbackRate = rate;
  if (fromStart) audio.currentTime = 0;

  // Track playing instance for stopSound
  if (!playing.has(key)) playing.set(key, new Set());
  const bucket = playing.get(key)!;
  bucket.add(audio);

  const cleanup = () => bucket.delete(audio);
  audio.addEventListener("ended", cleanup);
  audio.addEventListener("pause", () => {
    if (audio.currentTime === 0 || audio.ended) cleanup();
  });

  try {
    await audio.play();
  } catch (e) {
    // Autoplay might be blocked until user interaction
    console.warn(`[sound] play failed for "${key}":`, (e as Error)?.message);
    bucket.delete(audio);
    return null;
  }

  return audio;
}

export function stopSound(key: string) {
  const bucket = playing.get(key);
  if (!bucket) return;
  for (const a of bucket) {
    try {
      a.pause();
      a.currentTime = 0;
    } catch (e) {
      console.warn(`[sound] stop failed for "${key}":`, e);
    }
  }
  bucket.clear();
}

export function stopAllSounds() {
  for (const key of playing.keys()) stopSound(key);
}

export function setMuted(isMuted: boolean) {
  muted = isMuted;
  // Update currently playing instances
  for (const bucket of playing.values()) {
    for (const a of bucket) a.volume = isMuted ? 0 : a.volume || 1;
  }
}

export function isMuted() {
  return muted;
}