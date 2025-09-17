// this file is used to store the skins for the game, its just naming not the actual images

export const SKIN_IDS = ["rick", "bat",  "defaultRed", "viking", "walt", "jason", "solaire"] as const;

export type Skin = typeof SKIN_IDS[number];

export const ALL_SKINS: Skin[]= [...SKIN_IDS];

// randomized skins for each player but they cant share the same skin, they also have an option to change it to an unused skin
function Randomized<T>(arr: readonly T[]): T[] {
   const a = [...arr];
   for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
   }
   return a;
}

export function assignSkins(count: number, exclude: Set<Skin> = new Set()): Skin[] {
    const availableSkins = ALL_SKINS.filter(skin => !exclude.has(skin));
    if (count > availableSkins.length) {
        throw new Error("Not enough unique skins available");
    }
    return Randomized(availableSkins).slice(0, count);
}