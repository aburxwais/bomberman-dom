import { gamePlayers, powerupItems } from "../../server/gameState";
import type { PlayerState, PowerupItem } from "../../server/gameState";
import { TypedSocketServer } from "server/sockets/types";

const POWERUP_CHANCES: Record<PowerupItem["type"], number> = {
  extraBomb: 0.25, // 25% chance
  extraRange: 0.2, // 20% chance
  speed: 0.15, // 15% chance
  extraLife: 0.15, // 15% chance
  detonator: 0.15, // 15% chance
  passBomb: 0.05, // 5% chance
  invincible: 0.05 // 5% chance
  // MAKE SURE IT SUMS TO 1.0 LOL
};

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function removePowerup(player: PlayerState, powerup: PowerupItem["type"]) {
  switch (powerup) {
    case "extraBomb":
      player.extraBomb = false;
      break;
    case "extraRange":
      player.extraRange = false;
      break;
    case "speed":
      player.speedUntil = 0;
      break;
    case "extraLife":
      // Don't remove extra life once granted
      break;
    case "detonator":
      player.detonator = false;
      break;
    case "passBomb":
      player.passBomb = 0;
      break;
    case "invincible":
      player.invulnerableUntil = 0;
      break;
  }
}

export function applyPowerup(
  player: PlayerState,
  powerup: PowerupItem["type"]
) {
  // Remove the previous powerup if one exists
  if (player.currentPowerup) {
    removePowerup(player, player.currentPowerup);
  }

  // Apply the new powerup
  switch (powerup) {
    case "extraBomb":
      player.extraBomb = true;
      break;
    case "extraRange":
      player.extraRange = true;
      break;
    case "speed":
      player.speedUntil = Date.now() + 5000; // 5 seconds of speed boost
      break;
    case "extraLife":
      player.lives = Math.min(player.lives + 1, 3);
      break;
    case "detonator":
      player.detonator = true;
      break;

    case "passBomb":
      player.passBomb = Date.now() + 10000; // 10 seconds of bomb pass
      break;
    case "invincible":
      player.invulnerableUntil = Date.now() + 10000; // 5 seconds of invincibility
      break;

  }

  // Update the current powerup tracker
  player.currentPowerup = powerup;
}

export function checkPowerupPickup(
  playerId: string,
  tilex: number,
  tiley: number,
  io: TypedSocketServer
): { id: string; type: PowerupItem["type"]; shouldDetonate?: boolean } | null {
  const powerup = Array.from(powerupItems.values()).find(
    (p) => p.x === tilex && p.y === tiley
  ); // check which powerup is on this tile if there is one
  if (!powerup) return null; // no powerup here

  const player = gamePlayers.get(playerId);
  if (!player) return null; // should never happen but just in case

  // Check if picking up a different powerup while having an active detonator bomb
  let shouldDetonate = false;
  if (player.currentPowerup === "detonator" && powerup.type !== "detonator") {
    // Player is picking up a different powerup while having detonator
    shouldDetonate = true;
  }

  applyPowerup(player, powerup.type);
  debugPlayerPowerups(playerId);
  powerupItems.delete(powerup.id); // remove the powerup from the game state

  io.to("game").emit("powerup:despawn", { id: powerup.id });
  io.to("game").emit("player:powerup", { id: playerId, type: powerup.type });

  return { id: playerId, type: powerup.type, shouldDetonate };
}

export function resetPowerups(player: PlayerState) {
  player.currentPowerup = null;
  player.extraBomb = false;
  player.extraRange = false;
  player.speedUntil = 0;
  player.extraLife = false;
  player.detonator = false;
  player.passBomb = 0;
}

export function removeExpiredPowerups() {
}

function debugPlayerPowerups(playerId: string) {
  const player = gamePlayers.get(playerId);
  if (!player) return;

  const now = Date.now();
  const active: Record<string, boolean | number | string> = {};

  if (player.extraBomb) active.extraBomb = true;
  if (player.extraRange) active.extraRange = true;
  if (player.detonator) active.detonator = true;
  if (player.passBomb) active.passBomb = true;
  if (player.extraLife) active.extraLife = player.lives;

  if (player.speedUntil && player.speedUntil > now) {
    active.speed = `${((player.speedUntil - now) / 1000).toFixed(1)}s left`;
  }

  console.log(`[debug] Powerups for ${playerId}:`, active);
}

function randomPowerupType(): PowerupItem["type"] {
  const r = Math.random();
  let sum = 0;
  for (const [type, chance] of Object.entries(POWERUP_CHANCES)) {
    sum += chance;
    if (r <= sum) return type as PowerupItem["type"];
  }
  // fallback, should never happen if chances sum to 1
  return "extraBomb"; // if powerup is always extraBomb, something is wrong
}

export function spawnPowerup(io: TypedSocketServer, x: number, y: number) {
  if (Math.random() > 0.8) return; // 80% chance to spawn a powerup
  // testing individual powerups below:
  // const type: PowerupItem["type"] = "extraRange";
  const type = randomPowerupType();

  const id = generateUUID();

  const powerup = { id, type, x, y };
  powerupItems.set(id, powerup);

  io.to("game").emit("powerup:spawn", powerup);
}