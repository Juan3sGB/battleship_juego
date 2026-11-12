import { BOARD_SIZE } from './constants';
import type { Board, GameState, Player } from './types';

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => 'water' as const)
  );
}

export function createPlayer(name: string): Player {
  return {
    name,
    board: createEmptyBoard(),
    ships: [],
    shotsFired: [],
    fleetConfirmed: false,
  };
}

export function createInitialGameState(
  names: [string, string] = ['Jugador 1', 'Jugador 2']
): GameState {
  return {
    phase: 'setup',
    players: [createPlayer(names[0]), createPlayer(names[1])],
    activePlayer: 0,
    winner: null,
    lastShot: null,
  };
}