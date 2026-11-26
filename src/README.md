# Batalla Naval - Documentación actualizada

Este proyecto es una versión web del clásico juego de batalla naval para dos jugadores. Está desarrollado con React + TypeScript + Vite y usa un patrón basado en `useReducer` para centralizar el estado del juego. La lógica del juego está separada de la interfaz y se organiza en módulos dentro de `src/game`, mientras que los componentes visuales viven en `src/components`.

La documentación que sigue refleja los cambios recientes del proyecto, especialmente:

- posibilidad de poner el nombre de cada jugador;
- tablas más limpias y menos saturadas visualmente;
- eliminación del tablero auxiliar que mostraba posiciones seleccionadas o coordenadas extra;
- flujo de juego más claro para la colocación, el turno y el disparo.

## 1. Qué hace la aplicación

La app permite:

- elegir el nombre de cada jugador;
- colocar una flota de barcos sobre el tablero;
- confirmar la flota de cada jugador;
- alternar turnos;
- disparar a la zona enemiga;
- detectar aciertos, errores, hundimientos y ganador;
- reiniciar la partida desde el principio.

La lógica principal no está mezclada con la interfaz: `App.tsx` decide qué pantalla mostrar según la fase del juego, y los archivos de `src/game` contienen las reglas y el estado del partido.

## 2. Estructura del proyecto

```text
src/
  App.tsx
  main.tsx
  index.css
  components/
    Board.tsx
    FleetTray.tsx
    GameOver.tsx
    GameStatus.tsx
    ShipPlacement.tsx
    TurnScreen.tsx
  game/
    board.ts
    constants.ts
    messages.ts
    reducer.ts
    rules.ts
    types.ts
```

## 3. Cómo ejecutar la app

Desde la raíz del proyecto:

```bash
npm install
npm run dev
```

Luego abre la URL que indique Vite, normalmente `http://localhost:5173`.

Para compilarla:

```bash
npm run build
```

## 4. Flujo general del juego

La aplicación tiene cuatro fases importantes:

- `placement`: cada jugador coloca su flota.
- `transition`: pantalla de espera entre turnos.
- `playing`: la batalla está activa.
- `gameOver`: alguien ha perdido y termina la partida.

Todo el juego vive en un único objeto llamado `GameState`, que se modifica con acciones tipo `PLACE_SHIP`, `FIRE`, `CONTINUE` y `NEW_GAME`.

## 5. Cambios recientes en el proyecto

### 5.1 Nombres personalizados de los jugadores

Una de las mejoras más importantes es que cada jugador ya no está limitado a tener nombres fijos como "Jugador 1" y "Jugador 2". El juego puede trabajar con nombres personalizados, y esos nombres se usan en:

- la pantalla de colocación;
- la pantalla de turno;
- la barra de estado;
- la pantalla final de victoria.

Esto hace que la partida sea más clara y más personalizable.

### 5.2 Eliminación del tablero extra de posiciones

Otro cambio importante fue quitar el tablero o vista auxiliar que mostraba coordenadas seleccionadas o posiciones extra fuera del juego principal. La intención fue hacer la interfaz más limpia y enfocada en la experiencia del usuario:

- menos ruido visual;
- más claridad durante la colocación de barcos;
- mejor enfoque en el tablero principal del combate.

En otras palabras, el jugador ya no ve una segunda cuadrícula o panel de posiciones; todo se concentra en la cuadrícula activa del juego.

### 5.3 Mejor integración entre interfaz y lógica

El estado y la UI están conectados a través de acciones y reducer. Esto permite que al cambiar de fase del juego, la interfaz reaccione automáticamente sin duplicar lógica ni mezclar reglas de negocio con componentes visuales.

## 6. Explicación detallada de cada archivo

### `src/main.tsx`

Es el punto de entrada de la aplicación React.

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

Qué hace cada parte:

- `StrictMode` activa comprobaciones extra durante el desarrollo.
- `createRoot` monta la app en el DOM.
- `App` es el componente principal.
- `index.css` importa el estilo visual del proyecto.
- `document.getElementById('root')` busca el elemento raíz donde se dibuja la app.

### `src/App.tsx`

Este es el componente central que decide qué pantalla se muestra según el estado del juego.

```tsx
import { useReducer, type ReactNode } from 'react';
import Board from './components/Board';
import GameOver from './components/GameOver';
import GameStatus from './components/GameStatus';
import ShipPlacement from './components/ShipPlacement';
import TurnScreen from './components/TurnScreen';
import { createInitialGameState } from './game/board';
import { describeLastShot } from './game/messages';
import { gameReducer, otherPlayer } from './game/reducer';
import FleetTray from './components/FleetTray';
```

Importaciones clave:

- `useReducer` gestiona el estado del juego.
- `createInitialGameState` prepara el estado base.
- `gameReducer` aplica las reglas del juego.
- `otherPlayer` devuelve al rival del jugador activo.
- `describeLastShot` genera el texto del último tiro.

```tsx
export default function App() {
  const [state, dispatch] = useReducer(gameReducer, null, () =>
    createInitialGameState()
  );
```

Aquí se crea el estado global del juego. `state` contiene toda la información del tablero, los jugadores, el turno y la última acción. `dispatch` envía acciones que modifican ese estado.

```tsx
  const activePlayer = state.players[state.activePlayer];
  const bothReady = state.players.every((p) => p.fleetConfirmed);
  const newGame = () => dispatch({ type: 'NEW_GAME' });
```

- `activePlayer` es el jugador actual.
- `bothReady` indica si ya ambos confirmaron sus flotas.
- `newGame` reinicia la partida entera.

Luego se define `screen`, que puede cambiar según la fase del juego:

```tsx
  let screen: ReactNode = null;
```

#### Fase `placement`

```tsx
  if (state.phase === 'placement') {
    screen = (
      <ShipPlacement
        player={activePlayer}
        onPlace={(size, start, orientation) =>
          dispatch({ type: 'PLACE_SHIP', size, start, orientation })
        }
        onRemove={(size) => dispatch({ type: 'REMOVE_SHIP', size })}
        onConfirm={() => dispatch({ type: 'CONFIRM_FLEET' })}
      />
    );
  }
```

Cuando estamos en la fase de colocación, se muestra el componente de colocación de barcos. El jugador activo puede:

- colocar un barco;
- quitarlo;
- confirmar su flota.

#### Fase `transition`

```tsx
  } else if (state.phase === 'transition') {
    screen = (
      <TurnScreen
        playerName={activePlayer.name}
        subtitle={bothReady ? 'Es tu turno de disparar' : 'Coloca tu flota'}
        message={describeLastShot(state.lastShot, state.players)}
        onContinue={() => dispatch({ type: 'CONTINUE' })}
      />
    );
  }
```

En la fase de transición se muestra un mensaje de turno. Dependiendo de si ambos ya están listos, el texto cambia para indicar si corresponde colocar o disparar.

#### Fase `playing`

```tsx
  } else if (state.phase === 'playing') {
    const enemy = state.players[otherPlayer(state.activePlayer)];
    screen = (
      <section className="arena">
        <div className="boards">
          <div className="side">
            <h3 className="side__name">
              {enemy.name} <small>(dispara aquí)</small>
            </h3>
            <Board
              board={enemy.board}
              hideShips
              onCellClick={(target) => dispatch({ type: 'FIRE', target })}
            />
            <FleetTray ships={enemy.ships} />
          </div>

          <div className="side">
            <h3 className="side__name">{activePlayer.name}</h3>
            <Board board={activePlayer.board} ships={activePlayer.ships} />
            <FleetTray ships={activePlayer.ships} />
          </div>
        </div>

        <div className="statusbar">
          <GameStatus state={state} />
          <button className="btn" onClick={newGame}>Nueva partida</button>
        </div>
      </section>
    );
  }
```

Durante la partida se muestran dos tableros:

- el tablero enemigo, ocultando los barcos para que no se vea la flota rival;
- el tablero propio, mostrando la flota y los golpes recibidos.

Además se muestra la barra de estado con el turno actual y el botón para reiniciar la partida.

#### Fase `gameOver`

```tsx
  } else if (state.phase === 'gameOver' && state.winner !== null) {
    screen = (
      <GameOver
        winnerName={state.players[state.winner].name}
        message={describeLastShot(state.lastShot, state.players)}
        onNewGame={newGame}
      />
    );
  }
```

Cuando alguien pierde todos sus barcos, aparece la pantalla final con el nombre del ganador.

```tsx
  return (
    <main className="app">
      <div className="screen" key={`${state.phase}-${state.activePlayer}`}>
        {screen}
      </div>
    </main>
  );
}
```

La interfaz se renderiza según la fase actual y el jugador activo.

### `src/game/types.ts`

Este archivo define los tipos principales que usa la lógica del juego.

```ts
export type CellState = 'water' | 'ship' | 'hit' | 'miss';
export type Orientation = 'horizontal' | 'vertical';
export type PlayerIndex = 0 | 1;
```

- `CellState`: define cada posible estado de una casilla.
- `Orientation`: orientación del barco.
- `PlayerIndex`: índice que identifica a cada jugador.

```ts
export interface Coordinate {
  row: number;
  col: number;
}
```

Representa una posición del tablero con fila y columna.

```ts
export type Board = CellState[][];
```

Un tablero es una matriz de casillas.

```ts
export interface Ship {
  id: string;
  size: number;
  positions: Coordinate[];
  sunk: boolean;
}
```

Cada barco guarda:

- un id;
- su tamaño;
- las posiciones ocupadas;
- si ya está hundido.

```ts
export interface Player {
  name: string;
  board: Board;
  ships: Ship[];
  shotsFired: Coordinate[];
  fleetConfirmed: boolean;
}
```

Cada jugador tiene:

- nombre;
- tablero propio;
- barcos listos;
- disparos realizados;
- flota confirmada o no.

```ts
export type GamePhase =
  | 'placement'
  | 'transition'
  | 'playing'
  | 'gameOver';
```

La aplicación puede estar en estas fases.

```ts
export interface LastShot {
  by: PlayerIndex;
  at: Coordinate;
  result: 'hit' | 'miss';
  sankShipId?: string;
}
```

Este objeto guarda información del último disparo para construir mensajes informativos.

```ts
export interface GameState {
  phase: GamePhase;
  players: [Player, Player];
  activePlayer: PlayerIndex;
  winner: PlayerIndex | null;
  lastShot: LastShot | null;
}
```

Este es el estado global del juego.

### `src/game/constants.ts`

```ts
export const BOARD_SIZE = 6;
export const FLEET_SIZES = [5, 4, 3] as const;
export const TOTAL_SHIP_CELLS = FLEET_SIZES.reduce((a, b) => a + b, 0);
```

- `BOARD_SIZE` define el tamaño del tablero.
- `FLEET_SIZES` define los tamaños de los barcos.
- `TOTAL_SHIP_CELLS` calcula la cantidad total de casillas ocupadas por la flota.

### `src/game/board.ts`

Este archivo crea el tablero y el estado inicial del juego.

```ts
import { BOARD_SIZE } from './constants';
import type { Board, GameState, Player } from './types';
```

```ts
export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => 'water' as const)
  );
}
```

Genera un tablero 6x6 completamente lleno de agua.

```ts
export function createPlayer(name: string): Player {
  return {
    name,
    board: createEmptyBoard(),
    ships: [],
    shotsFired: [],
    fleetConfirmed: false,
  };
}
```

Prepara al jugador con su nombre, tablero vacío y estado inicial.

```ts
export function createInitialGameState(): GameState {
  return {
    phase: 'placement',
    players: [createPlayer('Jugador 1'), createPlayer('Jugador 2')],
    activePlayer: 0,
    winner: null,
    lastShot: null,
  };
}
```

Este es el estado inicial del juego. Aunque el proyecto permite personalizar nombres, esta función crea la base con dos jugadores por defecto.

### `src/game/messages.ts`

Este archivo se encarga de construir los mensajes del último disparo.

```ts
import type { Coordinate, LastShot, Player } from './types';
```

```ts
export function formatCoordinate({ row, col }: Coordinate): string {
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}
```

Convierte una posición numérica en una coordenada visual como `A1`, `B3`, etc.

```ts
export function describeLastShot(
  lastShot: LastShot | null,
  players: [Player, Player]
): string | null {
  if (!lastShot) return null;

  const who = players[lastShot.by].name;
  const where = formatCoordinate(lastShot.at);

  if (lastShot.result === 'miss') return `💧 ${who} disparó (${where}): ¡agua!`;

  if (lastShot.sankShipId) {
    const size = lastShot.sankShipId.replace('ship-', '');
    return `🔥 ${who} disparó (${where}): ¡hundido! Cayó el barco de ${size}.`;
  }

  return `💥 ${who} disparó (${where}): ¡tocado!`;
}
```

Este texto se usa luego en el estado, en el turno y en la pantalla final para contar lo que ocurrió.

### `src/game/rules.ts`

Aquí está la lógica más importante del juego: validación de barcos, disparos y fin de partida.

#### `getShipPositions`

```ts
export function getShipPositions(
  start: Coordinate,
  size: number,
  orientation: Orientation
): Coordinate[] {
  return Array.from({ length: size }, (_, i) => ({
    row: start.row + (orientation === 'vertical' ? i : 0),
    col: start.col + (orientation === 'horizontal' ? i : 0),
  }));
}
```

Calcula todas las casillas que ocupa un barco según su orientación.

#### `canPlaceShip`

```ts
export function canPlaceShip(
  board: Board,
  start: Coordinate,
  size: number,
  orientation: Orientation
): boolean {
  const positions = getShipPositions(start, size, orientation);

  return positions.every(
    ({ row, col }) =>
      row >= 0 &&
      row < BOARD_SIZE &&
      col >= 0 &&
      col < BOARD_SIZE &&
      board[row][col] === 'water'
  );
}
```

Verifica si un barco puede colocarse sin salirse del tablero y sin solaparse con otro.

#### `getRemainingSizes`

```ts
export function getRemainingSizes(player: Player): number[] {
  const placed = player.ships.map((s) => s.size);
  return FLEET_SIZES.filter((size) => !placed.includes(size));
}
```

Devuelve qué tamaños de barco faltan por colocar.

#### `placeShip`

```ts
export function placeShip(
  player: Player,
  size: number,
  start: Coordinate,
  orientation: Orientation
): Player {
  if (player.fleetConfirmed) return player;
  if (!getRemainingSizes(player).includes(size)) return player;
  if (!canPlaceShip(player.board, start, size, orientation)) return player;

  const positions = getShipPositions(start, size, orientation);

  const board = player.board.map((row) => [...row]);
  positions.forEach(({ row, col }) => {
    board[row][col] = 'ship';
  });

  const ship: Ship = {
    id: `ship-${size}`,
    size,
    positions,
    sunk: false,
  };

  return { ...player, board, ships: [...player.ships, ship] };
}
```

Coloca el barco en el tablero solo si la posición es válida.

#### `removeShip`

```ts
export function removeShip(player: Player, size: number): Player {
  if (player.fleetConfirmed) return player;

  const ship = player.ships.find((s) => s.size === size);
  if (!ship) return player;

  const board = player.board.map((row) => [...row]);
  ship.positions.forEach(({ row, col }) => {
    board[row][col] = 'water';
  });

  return {
    ...player,
    board,
    ships: player.ships.filter((s) => s.size !== size),
  };
}
```

Quita un barco ya colocado para volver a posicionarlo.

#### `confirmFleet`

```ts
export function confirmFleet(player: Player): Player {
  if (!isFleetComplete(player)) return player;
  return { ...player, fleetConfirmed: true };
}
```

Bloquea la flota cuando ya está completa.

#### `canFireAt`

```ts
export function canFireAt(attacker: Player, target: Coordinate): boolean {
  const inBounds =
    target.row >= 0 &&
    target.row < BOARD_SIZE &&
    target.col >= 0 &&
    target.col < BOARD_SIZE;

  const alreadyShot = attacker.shotsFired.some(
    (s) => s.row === target.row && s.col === target.col
  );

  return inBounds && !alreadyShot;
}
```

No permite disparar dos veces a la misma celda ni salir del tablero.

#### `receiveShot`

```ts
export function receiveShot(defender: Player, target: Coordinate): ShotOutcome {
  const { row, col } = target;
  const board = defender.board.map((r) => [...r]);

  if (board[row][col] !== 'ship') {
    board[row][col] = 'miss';
    return { defender: { ...defender, board }, result: 'miss' };
  }

  board[row][col] = 'hit';

  const hitShip = defender.ships.find((s) =>
    s.positions.some((p) => p.row === row && p.col === col)
  );

  const nowSunk =
    hitShip !== undefined &&
    hitShip.positions.every((p) => board[p.row][p.col] === 'hit');

  const ships = defender.ships.map((s) =>
    s === hitShip && nowSunk ? { ...s, sunk: true } : s
  );

  return {
    defender: { ...defender, board, ships },
    result: 'hit',
    sankShipId: nowSunk ? hitShip.id : undefined,
  };
}
```

Aplica el disparo y decide si ha sido impacto, fallo o hundimiento.

#### `hasLost`

```ts
export function hasLost(player: Player): boolean {
  return player.ships.length > 0 && player.ships.every((s) => s.sunk);
}
```

Cuando todos los barcos de un jugador están hundidos, pierde la partida.

### `src/game/reducer.ts`

Este archivo contiene la lógica principal del flujo del partido. Es el “motor” del juego.

```ts
import { canFireAt, confirmFleet, hasLost, isFleetComplete, placeShip, receiveShot, removeShip } from './rules';
import type { Coordinate, GameState, LastShot, Orientation, Player, PlayerIndex } from './types';
import { createInitialGameState } from './board';
```

```ts
export type GameAction =
  | { type: 'PLACE_SHIP'; size: number; start: Coordinate; orientation: Orientation }
  | { type: 'REMOVE_SHIP'; size: number }
  | { type: 'CONFIRM_FLEET' }
  | { type: 'FIRE'; target: Coordinate }
  | { type: 'CONTINUE' }
  | { type: 'NEW_GAME' };
```

Se definen todas las acciones del juego.

```ts
export function otherPlayer(index: PlayerIndex): PlayerIndex {
  return index === 0 ? 1 : 0;
}
```

Devuelve el rival del jugador actual.

```ts
function updateActivePlayer(
  state: GameState,
  update: (player: Player) => Player
): GameState {
  const players = [...state.players] as [Player, Player];
  players[state.activePlayer] = update(players[state.activePlayer]);
  return { ...state, players };
}
```

Actualiza solo al jugador activo sin tocar al otro.

```ts
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'PLACE_SHIP': {
      if (state.phase !== 'placement') return state;
      return updateActivePlayer(state, (p) =>
        placeShip(p, action.size, action.start, action.orientation)
      );
    }
```

Coloca un barco si estamos en la fase de colocación.

```ts
    case 'REMOVE_SHIP': {
      if (state.phase !== 'placement') return state;
      return updateActivePlayer(state, (p) => removeShip(p, action.size));
    }
```

Quita un barco del jugador activo.

```ts
    case 'CONFIRM_FLEET': {
      if (state.phase !== 'placement') return state;
      if (!isFleetComplete(state.players[state.activePlayer])) return state;

      const confirmed = updateActivePlayer(state, confirmFleet);
      return {
        ...confirmed,
        phase: 'transition',
        activePlayer: otherPlayer(state.activePlayer),
      };
    }
```

Cuando la flota está completa, se confirma y se pasa al otro jugador.

```ts
    case 'FIRE': {
      if (state.phase !== 'playing') return state;

      const attackerIndex = state.activePlayer;
      const defenderIndex = otherPlayer(attackerIndex);
      const attacker = state.players[attackerIndex];

      if (!canFireAt(attacker, action.target)) return state;

      const outcome = receiveShot(state.players[defenderIndex], action.target);

      const players = [...state.players] as [Player, Player];
      players[attackerIndex] = {
        ...attacker,
        shotsFired: [...attacker.shotsFired, action.target],
      };
      players[defenderIndex] = outcome.defender;

      const lastShot: LastShot = {
        by: attackerIndex,
        at: action.target,
        result: outcome.result,
        sankShipId: outcome.sankShipId,
      };

      const next = { ...state, players, lastShot };

      if (hasLost(outcome.defender)) {
        return { ...next, phase: 'gameOver', winner: attackerIndex };
      }

      if (outcome.result === 'hit') return next;

      return { ...next, phase: 'transition', activePlayer: defenderIndex };
    }
```

Aquí se resuelve el disparo. Si acierta, el mismo jugador sigue; si falla, cambia el turno.

```ts
    case 'CONTINUE': {
      if (state.phase !== 'transition') return state;
      const bothReady = state.players.every((p) => p.fleetConfirmed);
      return { ...state, phase: bothReady ? 'playing' : 'placement' };
    }
```

Al pulsar continuar, se decide si empieza la batalla o si le toca al siguiente jugador colocar su flota.

```ts
    case 'NEW_GAME':
      return createInitialGameState();

    default:
      return state;
  }
}
```

Reinicia toda la partida.

### `src/components/Board.tsx`

Este componente dibuja el tablero principal del juego.

```tsx
import type { CSSProperties } from 'react';
import type { Board as BoardGrid, Coordinate, Ship } from '../game/types';
```

```tsx
interface BoardProps {
  board: BoardGrid;
  ships?: Ship[];
  hideShips?: boolean;
  onCellClick?: (target: Coordinate) => void;
  onCellHover?: (target: Coordinate | null) => void;
  preview?: { cells: Coordinate[]; valid: boolean };
}
```

El tablero puede:

- ser interactivo o solo visual;
- ocultar barcos del enemigo;
- mostrar una vista previa de posición;
- detectar clics y hover.

```tsx
function buildHulls(ships: Ship[]): Map<string, string> {
  const hulls = new Map<string, string>();
  ships.forEach((ship) => {
    const [first, second] = ship.positions;
    const vertical = second !== undefined && second.row !== first.row;
    ship.positions.forEach((pos, i) => {
      const part =
        i === 0 ? 'start' : i === ship.positions.length - 1 ? 'end' : 'mid';
      hulls.set(`${pos.row}-${pos.col}`, `hull hull--${vertical ? 'v' : 'h'} hull--${part}`);
    });
  });
  return hulls;
}
```

Genera clases visuales para dar forma a cada parte del barco.

```tsx
  const interactive = onCellClick !== undefined;
  const size = board.length;
  const hulls = buildHulls(ships);
```

La cuadrícula se renderiza con tamaño dinámico y clases que permiten dibujar las casillas según su contenido.

La parte importante es que la interfaz se ha simplificado para enfocarse en el tablero activo y en el preview de la colocación, sin mostrar una segunda cuadrícula de posiciones o un tablero auxiliar de selección.

### `src/components/ShipPlacement.tsx`

Este componente permite colocar cada barco antes de iniciar la batalla.

```tsx
import { useState } from 'react';
import Board from './Board';
import { FLEET_SIZES } from '../game/constants';
import {
  canPlaceShip,
  getRemainingSizes,
  getShipPositions,
  isFleetComplete,
} from '../game/rules';
import type { Coordinate, Orientation, Player } from '../game/types';
```

```tsx
export default function ShipPlacement({
  player,
  onPlace,
  onRemove,
  onConfirm,
}: ShipPlacementProps) {
  const [selectedSize, setSelectedSize] = useState<number | null>(
    () => getRemainingSizes(player)[0] ?? null
  );
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  const [hover, setHover] = useState<Coordinate | null>(null);
```

El componente guarda:

- el barco que está seleccionado;
- la orientación actual;
- la casilla del ratón por donde se mueve el cursor.

```tsx
  const preview =
    selectedSize !== null && hover !== null
      ? {
          cells: getShipPositions(hover, selectedSize, orientation),
          valid: canPlaceShip(player.board, hover, selectedSize, orientation),
        }
      : undefined;
```

Esto permite ver, antes de validar, si la colocación es correcta.

```tsx
  const handleCellClick = (start: Coordinate) => {
    if (selectedSize === null) return;
    if (!canPlaceShip(player.board, start, selectedSize, orientation)) return;

    onPlace(selectedSize, start, orientation);

    setSelectedSize(
      getRemainingSizes(player).find((s) => s !== selectedSize) ?? null
    );
  };
```

Si la posición es válida, se coloca el barco y se pasa automáticamente al siguiente disponible.

También se ofrece la posibilidad de quitar un barco ya colocado y volver a ponerlo si hace falta.

### `src/components/FleetTray.tsx`

Muestra la flota restante del jugador o enemigo.

```tsx
export default function FleetTray({ ships }: { ships: Ship[] }) {
  const sorted = [...ships].sort((a, b) => b.size - a.size);

  return (
    <div className="tray">
      {sorted.map((ship) => (
        <div
          key={ship.id}
          className={`tray__ship${ship.sunk ? ' tray__ship--sunk' : ''}`}
          title={`Barco de ${ship.size}${ship.sunk ? ' (hundido)' : ''}`}
        >
          {Array.from({ length: ship.size }, (_, i) => (
            <span
              key={i}
              className={`tray__part${i === ship.size - 1 ? ' tray__part--bow' : ''}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
```

Sirve para dar una visión rápida de cuántos barcos quedan y qué tamaño tienen.

### `src/components/GameStatus.tsx`

Este componente muestra el estado del turno y el último mensaje del juego.

```tsx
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
```

Aquí se actualiza el nombre del jugador vivo y el texto del último movimiento.

### `src/components/GameOver.tsx`

Pantalla final de victoria.

```tsx
export default function GameOver({ winnerName, message, onNewGame }: GameOverProps) {
  return (
    <section className="panel centered">
      <div className="big-emoji" aria-hidden>🏆</div>
      <h2 className="title gameover__title">¡{winnerName} ganó la batalla!</h2>
      {message && <p className="subtitle">{message}</p>}
      <button className="btn" onClick={onNewGame}>Nueva partida</button>
    </section>
  );
}
```

Muestra el ganador con su nombre personalizado y permite comenzar otra partida.

### `src/components/TurnScreen.tsx`

Pantalla intermedia entre turnos.

```tsx
export default function TurnScreen({ playerName, subtitle, message, onContinue }: TurnScreenProps) {
  return (
    <section className="panel centered">
      {message && <p className="callout">{message}</p>}
      <div className="big-emoji" aria-hidden>🛳️</div>
      <h2 className="title">Turno de {playerName}</h2>
      <p className="subtitle">{subtitle}</p>
      <p className="subtitle">Pasa la computadora y pulsa continuar cuando estés listo.</p>
      <button className="btn" onClick={onContinue}>Continuar</button>
    </section>
  );
}
```

Se usa para pasar el control de turnos de forma clara y legible para el usuario.

### `src/index.css`

Estilo visual del proyecto.

```css
:root {
  --cell: 3.4rem;
  --label: 2.4rem;
  --ink: #04202f;
  --muted: #17506f;
  --line: #000;
  --frame: #0a6aa8;
  --card: rgba(255, 255, 255, 0.82);
  --ok: rgba(47, 191, 113, 0.6);
  --bad: rgba(229, 72, 77, 0.6);
}
```

Define las variables de diseño para:

- tamaño de celda;
- colores del mar;
- líneas del tablero;
- color de comprobación válida/inválida.

```css
.board {
  display: grid;
  grid-template-columns: repeat(var(--n), var(--cell));
  border-top: 2px solid var(--line);
  border-left: 2px solid var(--line);
}
```

La cuadrícula del tablero se crea con una estructura CSS Grid. Cada celda es una posición del juego.

```css
.cell--preview-ok { background: var(--ok) !important; }
.cell--preview-bad { background: var(--bad) !important; }
```

Estas clases indican si la posición del barco es válida o no durante la colocación.

```css
.cell--hit::after {
  content: '';
  position: absolute;
  inset: 6%;
  background: radial-gradient(circle, #fff6b0 0 16%, #ffc233 36%, #f0771a 62%, #b83a0a 85%, #6d1f05 100%);
  animation: pop 0.35s ease;
}
```

Dibuja la explosión del impacto.

```css
.cell--miss::after {
  content: '';
  position: absolute;
  inset: 19%;
  border-radius: 55% 45% 50% 50% / 60% 55% 45% 40%;
  background: radial-gradient(circle at 35% 30%, #d6f1ff 0 10%, #3b9be0 35%, #0d4a8c 100%);
  animation: ripple 0.45s ease;
}
```

Dibuja la gota de agua cuando el disparo falla.

La parte visual del juego ha sido simplificada para que el foco esté en el tablero principal, sin elementos extra que distraigan del combate.

## 7. Resumen del flujo del juego

1. El usuario entra a la app.
2. Se inicia el estado base del juego.
3. Se coloca la flota del primer jugador.
4. Se confirma la flota y pasa al siguiente jugador.
5. Se inicia la batalla.
6. El jugador activo elige una casilla enemiga.
7. El reducer valida el disparo.
8. Si fue un impacto, el mismo jugador puede seguir.
9. Si fue agua, cambia el turno.
10. Cuando todos los barcos de un jugador están hundidos, termina la partida.

## 8. Conclusión

La estructura de este proyecto está pensada para separar muy bien la lógica del juego, la interfaz y el estilo visual. Eso hace que sea más fácil:

- entender cómo funciona la mecánica del juego;
- modificar reglas o añadir nuevas acciones;
- mantener la UI con menos errores;
- adaptar el proyecto para más funciones futuras.

Entre las mejoras que se pueden hacer después están:

- nombre editable al inicio y persistente por partida;
- más tipos de tableros o tamaños de cuadrícula;
- modo de un jugador contra la máquina;
- sonidos y animaciones adicionales;
- modo multijugador online.

Este README refleja la versión actual del proyecto, donde el enfoque está en una experiencia de juego limpia, clara y centrada en la acción del tablero principal, con nombres personalizados para cada jugador y sin otro panel de posiciones distractor.
