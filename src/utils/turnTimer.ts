export const DEFAULT_TURN_SECONDS = 120;

export function canTickTurnClock(
  timerEnabled: boolean,
  phase: string,
  allSelected: boolean
): boolean {
  return timerEnabled && phase === 'drafting' && !allSelected;
}

export function tickTurnClock(timeLeft: number): number {
  return Math.max(0, timeLeft - 1);
}

export function shouldExpireTurn(
  timerEnabled: boolean,
  phase: string,
  allSelected: boolean,
  timeLeft: number
): boolean {
  return canTickTurnClock(timerEnabled, phase, allSelected) && timeLeft <= 0;
}

export function formatTurnClock(timeLeft: number): string {
  const safe = Math.max(0, Math.floor(timeLeft));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
