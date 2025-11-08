import { bombs, gamePlayers, powerupItems } from "../../server/gameState";
import type { PlayerState, PowerupItem } from "../../server/gameState";
import { TypedSocketServer } from "server/sockets/types";
import { getRandomSafeTiles } from "./map";
import { createBomb, explodeBomb } from "./bomb";
import { playerOverlapsBomb } from "./collision";

const POWERUP_CHANCES: Record<PowerupItem["type"], number> = {
  extraBomb: 0.25,      // 25% 
  extraRange: 0.25,     // 25% 
  speed: 0.14,          // 14% 
  detonator: 0.13,      // 13% 
  passBomb: 0.10,       // 10%
  invincible: 0.07,     // 7%
  extraLife: 0.05,      // 5% 
  nuke: 0.01,            // 1%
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
    case "nuke":
      break; // nuke has no ongoing effect to remove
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
    case "nuke":
      break; // nuke is handled separately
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

  if (powerup.type == "nuke") {
    powerupItems.delete(powerup.id); // remove the powerup from the game state
    io.to("game").emit("powerup:despawn", { id: powerup.id });

    io.to("game").emit("nuke:countdown", { 
      triggeredBy: playerId,
      username: player.username,
      countdown: 8 
    });

    setTimeout(() => {
      const numBombs = 35 + Math.floor(Math.random() * 5); // 35–39 bombs
      const tiles = getRandomSafeTiles(numBombs);
    
      tiles.forEach((tile) => {
        const nukeBombId = generateUUID();
        const range = 1;
        const nukeBomb = createBomb(playerId, tile.x, tile.y, range, { id: nukeBombId });
        
        const initialOverlapPlayers = new Set<string>();
        gamePlayers.forEach((gp, pid) => {
          const overlaps = playerOverlapsBomb(gp.x, gp.y, tile.x, tile.y);
          if (overlaps) {
            initialOverlapPlayers.add(pid);
          }
        })
        nukeBomb.allowedPassPlayers = initialOverlapPlayers;
        nukeBomb.allowOwnerPass = true; 
        bombs.set(nukeBombId, nukeBomb);
    
        io.to("game").emit("player:placeBomb", {
          id: playerId,
          bombId: nukeBombId,
          x: tile.x,
          y: tile.y,
          range,
        });

        io.to("game").emit("bomb:update", {
          bombId: nukeBombId,
          allowedPassPlayers: Array.from(initialOverlapPlayers),
        });
    
        setTimeout(() => {
          const b = bombs.get(nukeBombId);
          if (b && b.state === "planted") {
            explodeBomb(io, bombs, gamePlayers, nukeBombId, "game");
          }
        }, 3000);
      });
    
      io.to("game").emit("nuke:activated", {});
      
    }, 5000); // 5 second countdown
    return { id: playerId, type: powerup.type };
  }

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
  // const type: PowerupItem["type"] = "nuke";
  const type = randomPowerupType();

  const id = generateUUID();

  const powerup = { id, type, x, y };
  powerupItems.set(id, powerup);

  io.to("game").emit("powerup:spawn", powerup);
}