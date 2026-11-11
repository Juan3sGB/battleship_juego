import { describeLastShot } from '../game/messages';
import type { GameState } from '../game/types';

export default function GameStatus({ state }: { state: GameState }) {
  const message = describeLastShot(state.lastShot, state.players);
  const result = state.lastShot?.result ?? 'idle';

  return (
    <div>
      <strong>Turno de {state.players[state.activePlayer].name}</strong>
      <p className={`status-msg status-msg--${result}`}>
        {message ?? 'Golpea el área rival para destruir sus naves y ganar la partida.'}
      </p>
    </div>
  );
}