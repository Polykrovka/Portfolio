import type { PieceColor } from './usePeerConnection';

const HOST_KEY = 'checkers-host-game';
const GUEST_KEY = 'checkers-guest-game';
const SOLO_KEY = 'checkers-solo-game';

export type HostGameSave = {
  gameState: Record<string, unknown>;
  isWhiteTurn: boolean;
  hostColor: PieceColor;
  roomCode: string;
};

export type GuestGameSave = {
  roomCode: string;
};

export type SoloGameSave = {
  gameState: Record<string, unknown>;
  isWhiteTurn: boolean;
};

function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function saveJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadHostGame() {
  return loadJson<HostGameSave>(HOST_KEY);
}

export function saveHostGame(save: HostGameSave) {
  saveJson(HOST_KEY, save);
}

export function clearHostGame() {
  localStorage.removeItem(HOST_KEY);
}

export function loadGuestGame() {
  return loadJson<GuestGameSave>(GUEST_KEY);
}

export function saveGuestGame(save: GuestGameSave) {
  saveJson(GUEST_KEY, save);
}

export function clearGuestGame() {
  localStorage.removeItem(GUEST_KEY);
}

export function loadSoloGame() {
  return loadJson<SoloGameSave>(SOLO_KEY);
}

export function saveSoloGame(save: SoloGameSave) {
  saveJson(SOLO_KEY, save);
}

export function clearSoloGame() {
  localStorage.removeItem(SOLO_KEY);
}

export function clearAllGames() {
  clearHostGame();
  clearGuestGame();
  clearSoloGame();
}
