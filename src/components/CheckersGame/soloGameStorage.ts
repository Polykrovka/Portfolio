const STORAGE_KEY = 'checkers-solo-game';

export type SoloGameSave = {
  gameState: Record<string, unknown>;
  isWhiteTurn: boolean;
};

export function loadSoloGame(): SoloGameSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as SoloGameSave;
  } catch {
    return null;
  }
}

export function saveSoloGame(save: SoloGameSave) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

export function clearSoloGame() {
  localStorage.removeItem(STORAGE_KEY);
}
