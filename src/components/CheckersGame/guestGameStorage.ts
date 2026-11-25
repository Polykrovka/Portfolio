const STORAGE_KEY = 'checkers-guest-game';

export type GuestGameSave = {
  roomCode: string;
};

export function loadGuestGame(): GuestGameSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as GuestGameSave;
  } catch {
    return null;
  }
}

export function saveGuestGame(save: GuestGameSave) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

export function clearGuestGame() {
  localStorage.removeItem(STORAGE_KEY);
}
