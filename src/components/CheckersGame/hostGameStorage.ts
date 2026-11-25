import type { PieceColor } from './usePeerConnection';

const STORAGE_KEY = 'checkers-host-game';

export type HostGameSave = {
  gameState: Record<string, unknown>;
  isWhiteTurn: boolean;
  hostColor: PieceColor;
  roomCode: string;
};

export function loadHostGame(): HostGameSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as HostGameSave;
  } catch {
    return null;
  }
}

export function saveHostGame(save: HostGameSave) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

export function clearHostGame() {
  localStorage.removeItem(STORAGE_KEY);
}
