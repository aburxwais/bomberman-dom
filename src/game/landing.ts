import { createSignal } from "mini";
import { getSocket } from "../lib/socket";
import { Skin } from "../shared/skins";
import { Direction } from "./types";
import { getSprite } from "./sprites";

// Types
interface ActivePlayer {
  id: string;
  username: string;
  skin: Skin;
}

// State signals
export const errorMessage = createSignal("");
export const isConnecting = createSignal(false);
export const isWaiting = createSignal(false);
export const activePlayerCount = createSignal(0);
export const waitingPlayerCount = createSignal(0);
export const waitingPlayers = createSignal<string[]>([]);
export const activePlayers = createSignal<ActivePlayer[]>([]);
export const timerActive = createSignal(false);
export const timeLeft = createSignal(0);
export const gameOngoing = createSignal(false);

// DOM Update Functions
export function updateError(view: HTMLElement) {
  const host = view.querySelector("#error-container") as HTMLElement | null;
  if (!host) return;
  const msg = errorMessage.get();
  host.textContent = msg;
  if (msg) host.classList.remove("hidden");
  else host.classList.add("hidden");
}

export function updateConnecting(view: HTMLElement) {
  const inputEl = view.querySelector("#username") as HTMLInputElement | null;
  const btnEl = view.querySelector("#join-btn") as HTMLButtonElement | null;
  const labelEl = view.querySelector("#join-btn-label") as HTMLElement | null;

  const connecting = isConnecting.get();
  const waiting = isWaiting.get();

  if (inputEl) inputEl.disabled = connecting || waiting;
  if (btnEl) btnEl.disabled = connecting || waiting;
  if (labelEl) {
    labelEl.textContent = connecting
      ? "Connecting..."
      : waiting
      ? "Waiting..."
      : "Join Game";
  }
}

export function updateGameStatus(view: HTMLElement) {
  const activeCountEl = view.querySelector("#active-count") as HTMLElement | null;
  const waitingCountEl = view.querySelector("#waiting-count") as HTMLElement | null;
  const noActiveEl = view.querySelector("#no-active") as HTMLElement | null;

  if (activeCountEl)
    activeCountEl.textContent = String(activePlayerCount.get());
  if (waitingCountEl)
    waitingCountEl.textContent = String(waitingPlayerCount.get());
  if (noActiveEl) {
    noActiveEl.style.display = activePlayerCount.get() > 0 ? "none" : "block";
  }
}

export function updateActivePlayersList(view: HTMLElement) {
  const activePlayersListEl = view.querySelector("#active-players-list") as HTMLElement | null;
  const noActiveEl = view.querySelector("#no-active") as HTMLElement | null;
  if (!activePlayersListEl) return;

  const players = activePlayers.get();
  
  // Clear existing content
  activePlayersListEl.innerHTML = '';
  
  if (players.length === 0) {
    if (noActiveEl) noActiveEl.style.display = "block";
  } else {
    if (noActiveEl) noActiveEl.style.display = "none";
    players.forEach((player) => {
      const spriteUrl = getSprite(player.skin, Direction.Down, { isRunning: false, frame: 0 });
      const playerDiv = document.createElement('div');
      playerDiv.className = 'flex items-center gap-2 text-sm';
      
      const img = document.createElement('img');
      img.src = spriteUrl;
      img.alt = `${player.skin} character`;
      img.className = 'w-6 h-6 object-contain';
      
      const span = document.createElement('span');
      span.className = 'text-white';
      span.textContent = player.username;
      
      playerDiv.appendChild(img);
      playerDiv.appendChild(span);
      activePlayersListEl.appendChild(playerDiv);
    });
  }
}

export function updateWaitingList(view: HTMLElement) {
  const listEl = view.querySelector("#waiting-list") as HTMLElement | null;
  const noWaitingEl = view.querySelector("#no-waiting") as HTMLElement | null;
  if (!listEl) return;

  const players = waitingPlayers.get();

  // Clear previous (except placeholder)
  Array.from(listEl.children).forEach((child) => {
    if ((child as HTMLElement).id !== "no-waiting") child.remove();
  });

  if (players.length === 0) {
    if (noWaitingEl) noWaitingEl.style.display = "block";
  } else {
    if (noWaitingEl) noWaitingEl.style.display = "none";
    players.forEach((player, index) => {
      const playerDiv = document.createElement('div');
      playerDiv.className = 'text-sm border-b border-gray-200 py-3';
      playerDiv.textContent = `${index + 1}. ${player}`;
      listEl.appendChild(playerDiv);
    });
  }
}

export function updateTimer(view: HTMLElement) {
  const timerContainer = view.querySelector("#timer-container") as HTMLElement | null;
  if (!timerContainer) return;

  const show = timerActive.get() || gameOngoing.get();
  timerContainer.style.display = show ? "block" : "none";

  if (!show) {
    timerContainer.innerHTML = "";
    return;
  }

  if (gameOngoing.get()) {
    timerContainer.innerHTML = `
      <div class="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
        <div class="text-lg">Game in Progress</div>
        <div class="text-base text-green-600">Players are currently in game</div>
      </div>
    `;
  } else {
    timerContainer.innerHTML = `
      <div class="bg-orange-100 border border-orange-400 text-orange-700 px-4 py-2 rounded">
        <div class="text-lg">Game starting in:</div>
        <div class="text-3xl text-orange-600 timer-display">${timeLeft.get()}</div>
      </div>
    `;
  }
}

// Socket Event Handlers
export function setupSocketListeners() {
  const socket = getSocket();

  socket.on("lobby:counter", (data: { count: number; waitingCount: number }) => {
    activePlayerCount.set(data.count);
    waitingPlayerCount.set(data.waitingCount);
  });

  socket.on("lobby:waiting-list", (data: { waitingPlayers: string[]; position?: number }) => {
    waitingPlayers.set(data.waitingPlayers);
    waitingPlayerCount.set(data.waitingPlayers.length);
  });

  socket.on("lobby:timer", (data: { timeLeft: number; isActive: boolean }) => {
    timeLeft.set(data.timeLeft);
    timerActive.set(data.isActive);

    if (!data.isActive) {
      if (data.timeLeft <= 0) {
        timerActive.set(false);
      }
    }
  });

  socket.on("game:start", () => {
    gameOngoing.set(true);
    timerActive.set(false);
  });

  socket.on("game:end", () => {
    gameOngoing.set(false);
  });

  socket.on("lobby:player:join", (data: { id: string; username: string; skin: Skin; x: number; y: number; facing: Direction }) => {
    const currentPlayers = activePlayers.get();
    const existingIndex = currentPlayers.findIndex(p => p.id === data.id);
    
    if (existingIndex === -1) {
      const newPlayers = [...currentPlayers, { id: data.id, username: data.username, skin: data.skin }];
      activePlayers.set(newPlayers);
      activePlayerCount.set(newPlayers.length);
    } else {
      const updatedPlayers = [...currentPlayers];
      updatedPlayers[existingIndex] = { id: data.id, username: data.username, skin: data.skin };
      activePlayers.set(updatedPlayers);
    }
  });

  socket.on("lobby:player:leave", (data: { id: string }) => {
    const currentPlayers = activePlayers.get();
    const filteredPlayers = currentPlayers.filter(p => p.id !== data.id);
    activePlayers.set(filteredPlayers);
    activePlayerCount.set(filteredPlayers.length);
  });

  socket.on("lobby:active-players", (data: { players: {id: string; username: string; skin: Skin}[] }) => {
    activePlayers.set(data.players);
    activePlayerCount.set(data.players.length);
  });

  // Connect immediately for status updates
  if (!socket.connected) socket.connect();
}

// Subscribe to state changes and update DOM
export function subscribeToUpdates(view: HTMLElement) {
  errorMessage.subscribe(() => updateError(view));
  isConnecting.subscribe(() => updateConnecting(view));
  isWaiting.subscribe(() => updateConnecting(view));
  activePlayerCount.subscribe(() => updateGameStatus(view));
  waitingPlayerCount.subscribe(() => updateGameStatus(view));
  activePlayers.subscribe(() => updateActivePlayersList(view));
  waitingPlayers.subscribe(() => updateWaitingList(view));
  timerActive.subscribe(() => updateTimer(view));
  timeLeft.subscribe(() => updateTimer(view));
  gameOngoing.subscribe(() => updateTimer(view));
}

// Initialize all updates
export function initializeUpdates(view: HTMLElement) {
  updateError(view);
  updateConnecting(view);
  updateGameStatus(view);
  updateActivePlayersList(view);
  updateWaitingList(view);
  updateTimer(view);
}