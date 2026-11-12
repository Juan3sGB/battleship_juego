You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

# Batalla Naval - Documentación del proyecto

Este proyecto es una versión web de un juego de batalla naval para dos jugadores. Está desarrollado con React + TypeScript + Vite y usa un reducer para controlar el estado global del juego. La lógica principal está separada en archivos dentro de `src/game`, mientras que la interfaz está dividida en componentes dentro de `src/components`.

El objetivo de este README es explicar, de forma clara y ordenada, qué hace cada parte del código y cómo encaja todo en el flujo del juego.

## 1. Qué hace la aplicación

La aplicación permite:

- colocar una flota de barcos para cada jugador;
- confirmar la flota;
- alternar turnos;
- disparar a la cuadrícula enemiga;
- detectar aciertos, fallos y hundimientos;
- detectar al ganador;
- reiniciar la partida.

La lógica de juego no está mezclada con la interfaz: el componente principal `App.tsx` sólo decide qué pantalla mostrar según el estado actual, mientras que `game/reducer.ts` y `game/rules.ts` contienen la lógica del tablero y de las reglas del juego.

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

También puedes compilarla con:

```bash
npm run build
```

## 4. Flujo general del juego

El flujo está dividido en cuatro fases:

- `placement`: cada jugador coloca sus barcos.
- `transition`: pantalla de espera entre turnos.
- `playing`: batalla activa.
- `gameOver`: termina la partida.

El estado completo del juego se guarda en un único objeto TypeScript llamado `GameState` y se modifica con un `useReducer`.

## 5. Explicación detallada de cada archivo

### `src/main.tsx`

Este es el punto de entrada de la aplicación React.

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App/>
  </StrictMode>,
)
```

Qué hace cada línea:

- `import { StrictMode } from 'react'`: importa el componente especial de React que activa comprobaciones extra durante el desarrollo.
- `import { createRoot } from 'react-dom/client'`: crea la raíz de la aplicación en React 18+.
- `import App from './App'`: importa el componente principal de la interfaz.
- `import './index.css'`: carga los estilos globales del proyecto.
- `document.getElementById('root')!`: busca el elemento HTML con id `root`; el `!` indica que TypeScript asume que ese elemento existe.
- `createRoot(...).render(...)`: monta la aplicación dentro del DOM.
- `<StrictMode>`: envuelve la app para detectar errores y efectos secundarios no deseados durante el desarrollo.
- `<App />`: renderiza el componente principal de la aplicación.

### `src/App.tsx`

Este archivo es el cerebro de la interfaz. Aquí se decide qué pantalla mostrar según la fase del juego.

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

Explicación:

- `useReducer`: Hook de React para manejar el estado con lógica centralizada.
- `type ReactNode`: tipo de TypeScript para JSX que puede ser cualquier nodo renderizable.
- Se importan todos los componentes visuales.
- `createInitialGameState` crea el estado inicial del juego.
- `describeLastShot` genera el mensaje de texto tras un disparo.
- `gameReducer` contiene todas las acciones del juego.
- `otherPlayer` devuelve el índice del rival.

```tsx
export default function App() {
  const [state, dispatch] = useReducer(gameReducer, null, () =>
    createInitialGameState()
  );
```

Esto es la pieza central de la app:

- `useReducer(gameReducer, null, ...)`: crea un estado con un reducer.
- El tercer parámetro `() => createInitialGameState()` fuerza que el estado inicial se genere al arrancar la partida.
- `state` guarda todo el estado del juego.
- `dispatch` envía acciones como `PLACE_SHIP`, `FIRE`, `NEW_GAME`, etc.

```tsx
  const activePlayer = state.players[state.activePlayer];
  const bothReady = state.players.every((p) => p.fleetConfirmed);
  const newGame = () => dispatch({ type: 'NEW_GAME' });
```

- `activePlayer`: jugador cuyo turno se está ejecutando.
- `bothReady`: comprueba si ambos jugadores ya confirmaron su flota.
- `newGame`: acción que reinicia la partida.

```tsx
  let screen: ReactNode = null;
```

`screen` es una variable que se rellena con el componente correcto según la fase del juego.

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

Cuando el juego está en fase `placement`:

- muestra el componente `ShipPlacement`.
- `player={activePlayer}` asegura que se coloca la flota del jugador activo.
- `onPlace` dispara la acción `PLACE_SHIP` con tamaño, posición inicial y orientación.
- `onRemove` dispara `REMOVE_SHIP` para borrar un barco ya colocado.
- `onConfirm` dispara `CONFIRM_FLEET` cuando el jugador ha terminado su flota.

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

Fase `transition`:

- muestra una pantalla de turno.
- `playerName` es el nombre del jugador que sigue.
- `subtitle` cambia según si ambos ya han confirmado su flota o aún falta al otro.
- `message` muestra el último disparo en texto.
- `onContinue` dispara `CONTINUE` para pasar a la siguiente fase.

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

Durante la batalla:

- `enemy` es el rival del jugador activo.
- El primer tablero representa el tablero del enemigo, que se ve oculto con `hideShips` para que no se vean los barcos del rival.
- `onCellClick` dispara `FIRE` cuando el jugador hace clic en una casilla rival.
- `FleetTray` muestra los barcos del enemigo y del jugador propio para la vida de la flota.
- `GameStatus` muestra el estado del turno y el último disparo.
- El botón `Nueva partida` reinicia el juego.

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

Cuando termina la partida:

- se muestra `GameOver`.
- `winnerName` es el nombre del ganador.
- `message` se reutiliza para mostrar el último disparo.
- `onNewGame` reinicia la partida.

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

La vista final:

- envuelve la pantalla seleccionada en `main.app`.
- `screen` cambia dinámicamente según la fase actual.
- La clave `key={`${state.phase}-${state.activePlayer}`}` fuerza un re-render cuando cambia la fase o el turno.

### `src/game/types.ts`

Este archivo define los tipos fundamentales del juego. Son los “contratos” de la aplicación.

```ts
export type CellState = 'water' | 'ship' | 'hit' | 'miss';
```

`CellState` representa el estado de cada casilla del tablero:

- `water`: agua sin disparar.
- `ship`: contiene un barco.
- `hit`: casilla impactada por un disparo.
- `miss`: casilla fallida.

```ts
export type Orientation = 'horizontal' | 'vertical';
```

Define si un barco se coloca de forma horizontal o vertical.

```ts
export type PlayerIndex = 0 | 1;
```

Se usa para referenciar a cada jugador con un índice seguro: 0 o 1.

```ts
export interface Coordinate {
  row: number;
  col: number;
}
```

Un punto del tablero viene dado por fila y columna.

```ts
export type Board = CellState[][];
```

Cada tablero es una matriz de filas y columnas.

```ts
export interface Ship {
  id: string;
  size: number;
  positions: Coordinate[];
  sunk: boolean;
}
```

- `id`: identificador del barco, por ejemplo `ship-5`.
- `size`: tamaño del barco.
- `positions`: todas las casillas ocupadas por el barco.
- `sunk`: indica si ya fue hundido.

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

- un nombre;
- su tablero propio;
- sus barcos;
- los disparos que ya hizo;
- un indicador de si confirmó la flota.

```ts
export type GamePhase =
  | 'placement'
  | 'transition'
  | 'playing'
  | 'gameOver';
```

Representa las fases del juego.

```ts
export interface LastShot {
  by: PlayerIndex;
  at: Coordinate;
  result: 'hit' | 'miss';
  sankShipId?: string;
}
```

Guarda la última jugada del turno actual, para poder mostrarla en pantalla.

```ts
export interface GameState {
  phase: GamePhase;
  players: [Player, Player];
  activePlayer: PlayerIndex;
  winner: PlayerIndex | null;
  lastShot: LastShot | null;
}
```

Este es el centro del estado del juego:

- `phase`: fase actual.
- `players`: dos jugadores.
- `activePlayer`: jugador activo.
- `winner`: ganador o `null` si aún no termina.
- `lastShot`: último disparo para mensajes visuales.

### `src/game/constants.ts`

```ts
export const BOARD_SIZE = 6;
```

El tablero tiene 6x6 casillas.

```ts
export const FLEET_SIZES = [5, 4, 3] as const;
```

Cada jugador tiene una flota con barcos de 5, 4 y 3 casillas.

```ts
export const TOTAL_SHIP_CELLS = FLEET_SIZES.reduce((a, b) => a + b, 0);
```

Calcula cuántas casillas en total ocupan los barcos de la flota: 5 + 4 + 3 = 12.

### `src/game/board.ts`

Este archivo genera el tablero inicial y el estado base del juego.

```ts
import { BOARD_SIZE } from './constants';
import type { Board, GameState, Player } from './types';
```

Importa la constante del tablero y los tipos necesarios.

```ts
export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => 'water' as const)
  );
}
```

Crea una matriz 6x6 llenada de agua. Es la base del tablero.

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

Inicializa al jugador con:

- nombre;
- tablero vacío;
- sin barcos;
- sin disparos realizados;
- flota no confirmada.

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

Este es el estado inicial del juego:

- fase `placement`;
- dos jugadores;
- el activo es el jugador 1;
- todavía no hay ganador;
- no hay disparos previos.

### `src/game/messages.ts`

Este archivo formatea los mensajes narrativos del último disparo.

```ts
import type { Coordinate, LastShot, Player } from './types';
```

```ts
export function formatCoordinate({ row, col }: Coordinate): string {
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}
```

Convierte una coordenada `(row, col)` en una notación tipo `A1`, `B3`, etc.

Ejemplo:

- `col = 0` -> `A`
- `row = 0` -> `1`
- resultado: `A1`

```ts
export function describeLastShot(
  lastShot: LastShot | null,
  players: [Player, Player]
): string | null {
  if (!lastShot) return null;
```

Si no hubo disparos, devuelve `null`.

```ts
  const who = players[lastShot.by].name;
  const where = formatCoordinate(lastShot.at);
```

- `who`: nombre del jugador que disparó.
- `where`: coordenada formateada.

```ts
    if (lastShot.result === 'miss') return `💧 ${who} disparó (${where}): ¡agua!`;
```

Si falló, devuelve un mensaje con gota azul.

```ts
  if (lastShot.sankShipId) {
    const size = lastShot.sankShipId.replace('ship-', '');
    return `🔥 ${who} disparó (${where}): ¡hundido! Cayó el barco de ${size}.`;
  }
```

Si el disparo hundió un barco, se extrae el tamaño del id `ship-5` -> `5`.

```ts
  return `💥 ${who} disparó (${where}): ¡tocado!`;
}
```

Si fue un impacto pero no hundió un barco, se registra como "tocado".

### `src/game/rules.ts`

Este archivo es la lógica del motor del juego. Aquí se definen todas las reglas: colocación, disparos, hundimiento y fin de partida.

```ts
import { BOARD_SIZE, FLEET_SIZES } from './constants';
import type { Board, Coordinate, Orientation, Player, Ship } from './types';
```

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

Calcula todas las casillas que ocupa un barco desde la posición inicial.

- Horizontal: aumenta la columna.
- Vertical: aumenta la fila.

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

Comprueba si un barco:

- cabe dentro del tablero;
- no sale de los límites;
- no pisa sobre otro barco ya existente.

#### `getRemainingSizes`

```ts
export function getRemainingSizes(player: Player): number[] {
  const placed = player.ships.map((s) => s.size);
  return FLEET_SIZES.filter((size) => !placed.includes(size));
}
```

Devuelve los tamaños de barco que aún faltan por poner.

#### `isFleetComplete`

```ts
export function isFleetComplete(player: Player): boolean {
  return getRemainingSizes(player).length === 0;
}
```

Un jugador ha terminado su flota cuando ya tiene los tres barcos colocados.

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
```

Esta función sólo coloca el barco si:

- la flota del jugador no está bloqueada;
- el tamaño todavía no fue colocado;
- la posición es válida.

```ts
  const positions = getShipPositions(start, size, orientation);

  const board = player.board.map((row) => [...row]);
  positions.forEach(({ row, col }) => {
    board[row][col] = 'ship';
  });
```

Copia el tablero para no mutar el original y marca cada posición ocupada por un barco.

```ts
  const ship: Ship = {
    id: `ship-${size}`,
    size,
    positions,
    sunk: false,
  };

  return { ...player, board, ships: [...player.ships, ship] };
}
```

Crea el objeto del barco con su id, tamaño, posiciones y estado `sunk`.

#### `removeShip`

```ts
export function removeShip(player: Player, size: number): Player {
  if (player.fleetConfirmed) return player;
```

No se permite quitar un barco una vez la flota está confirmada.

```ts
  const ship = player.ships.find((s) => s.size === size);
  if (!ship) return player;
```

Busca el barco del tamaño pedido.

```ts
  const board = player.board.map((row) => [...row]);
  ship.positions.forEach(({ row, col }) => {
    board[row][col] = 'water';
  });
```

Limpia las casillas del barco en el tablero.

```ts
  return {
    ...player,
    board,
    ships: player.ships.filter((s) => s.size !== size),
  };
}
```

Devuelve el jugador sin ese barco.

#### `confirmFleet`

```ts
export function confirmFleet(player: Player): Player {
  if (!isFleetComplete(player)) return player;
  return { ...player, fleetConfirmed: true };
}
```

Solo bloquea la flota si ya se completó por completo.

#### `ShotOutcome`

```ts
export interface ShotOutcome {
  defender: Player;
  result: 'hit' | 'miss';
  sankShipId?: string;
}
```

Define el resultado del disparo.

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

Permite disparar sólo si:

- la casilla está dentro del tablero;
- no se ha disparado antes esa misma posición.

#### `receiveShot`

```ts
export function receiveShot(defender: Player, target: Coordinate): ShotOutcome {
  const { row, col } = target;
  const board = defender.board.map((r) => [...r]);
```

Se copia el tablero para que el cambio se aplique sin mutar la versión original.

```ts
  if (board[row][col] !== 'ship') {
    board[row][col] = 'miss';
    return { defender: { ...defender, board }, result: 'miss' };
  }
```

Si la casilla estaba en agua, la jugada es fallida y se marca como `miss`.

```ts
  board[row][col] = 'hit';
```

Si había un barco, se marca como impacto.

```ts
  const hitShip = defender.ships.find((s) =>
    s.positions.some((p) => p.row === row && p.col === col)
  );
```

Busca qué barco fue alcanzado.

```ts
  const nowSunk =
    hitShip !== undefined &&
    hitShip.positions.every((p) => board[p.row][p.col] === 'hit');
```

Comprueba si todas las casillas del barco ya están golpeadas. Si es así, el barco está hundido.

```ts
  const ships = defender.ships.map((s) =>
    s === hitShip && nowSunk ? { ...s, sunk: true } : s
  );
```

Marca el barco como hundido si corresponde.

```ts
  return {
    defender: { ...defender, board, ships },
    result: 'hit',
    sankShipId: nowSunk ? hitShip.id : undefined,
  };
}
```

Devuelve el estado del defensor tras el impacto, el resultado y el id del barco hundido si lo hubo.

#### `hasLost`

```ts
export function hasLost(player: Player): boolean {
  return player.ships.length > 0 && player.ships.every((s) => s.sunk);
}
```

Un jugador pierde cuando todos sus barcos han sido hundidos.

### `src/game/reducer.ts`

Este archivo actúa como el “motor del estado” del juego. El reducer recibe un estado y una acción y devuelve el siguiente estado.

```ts
import { canFireAt, confirmFleet, hasLost, isFleetComplete, placeShip, receiveShot, removeShip } from './rules';
import type { Coordinate, GameState, LastShot, Orientation, Player, PlayerIndex } from './types';
import { createInitialGameState } from './board';
```

Importa las reglas y el estado inicial.

```ts
export type GameAction =
  | { type: 'PLACE_SHIP'; size: number; start: Coordinate; orientation: Orientation }
  | { type: 'REMOVE_SHIP'; size: number }
  | { type: 'CONFIRM_FLEET' }
  | { type: 'FIRE'; target: Coordinate }
  | { type: 'CONTINUE' }
  | { type: 'NEW_GAME' };
```

Define todas las acciones del juego:

- poner un barco;
- quitar un barco;
- confirmar flota;
- disparar;
- continuar al siguiente turno;
- reiniciar partida.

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

Actualiza únicamente el jugador activo conservando el resto.

```ts
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
```

Se usa un `switch` para ejecutar una lógica distinta según la acción recibida.

#### Caso `PLACE_SHIP`

```ts
    case 'PLACE_SHIP': {
      if (state.phase !== 'placement') return state;
      return updateActivePlayer(state, (p) =>
        placeShip(p, action.size, action.start, action.orientation)
      );
    }
```

Solo permite colocar un barco si la fase es `placement`.

#### Caso `REMOVE_SHIP`

```ts
    case 'REMOVE_SHIP': {
      if (state.phase !== 'placement') return state;
      return updateActivePlayer(state, (p) => removeShip(p, action.size));
    }
```

Elimina el barco del tamaño indicado del jugador activo.

#### Caso `CONFIRM_FLEET`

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

Si la flota está completa:

- confirma la flota del jugador activo;
- cambia a `transition`;
- pasa el turno al otro jugador.

#### Caso `FIRE`

```ts
        case 'FIRE': {
      if (state.phase !== 'playing') return state;

      const attackerIndex = state.activePlayer;
      const defenderIndex = otherPlayer(attackerIndex);
      const attacker = state.players[attackerIndex];
```

El atacante es el jugador activo, el defensor es el rival.

```ts
      if (!canFireAt(attacker, action.target)) return state;
```

Se ignora el disparo si no es válido, por ejemplo:

- la celda está fuera del tablero;
- ya se había disparado ahí antes.

```ts
      const outcome = receiveShot(state.players[defenderIndex], action.target);
```

Se procesa el impacto contra el tablero del defensor.

```ts
      const players = [...state.players] as [Player, Player];
      players[attackerIndex] = {
        ...attacker,
        shotsFired: [...attacker.shotsFired, action.target],
      };
      players[defenderIndex] = outcome.defender;
```

- guarda el disparo en `shotsFired` del atacante;
- actualiza el estado del defensor con el resultado del ataque.

```ts
      const lastShot: LastShot = {
        by: attackerIndex,
        at: action.target,
        result: outcome.result,
        sankShipId: outcome.sankShipId,
      };
```

Guarda el último disparo para mostrarlo más tarde.

```ts
      const next = { ...state, players, lastShot };
```

Genera el siguiente estado intermedio.

```ts
      if (hasLost(outcome.defender)) {
        return { ...next, phase: 'gameOver', winner: attackerIndex };
      }
```

Si el defensor pierde todos sus barcos, termina la partida.

```ts
      if (outcome.result === 'hit') return next;
```

Si el disparo fue un acierto, el mismo jugador sigue disparando y no cambia el turno.

```ts
      return { ...next, phase: 'transition', activePlayer: defenderIndex };
    }
```

Si fue un fallo, pasa a la fase de transición y cambia de turno.

#### Caso `CONTINUE`

```ts
    case 'CONTINUE': {
      if (state.phase !== 'transition') return state;
      const bothReady = state.players.every((p) => p.fleetConfirmed);
      return { ...state, phase: bothReady ? 'playing' : 'placement' };
    }
```

Cuando el jugador pulsa continuar:

- si ambos ya confirmaron la flota, empieza la batalla;
- si no, el siguiente jugador debe colocar su flota.

#### Caso `NEW_GAME`

```ts
    case 'NEW_GAME':
      return createInitialGameState();
```

Reinicia la partida por completo.

#### Caso por defecto

```ts
    default:
      return state;
  }
}
```

Si una acción no coincide, devuelve el estado actual sin cambios.

### `src/components/Board.tsx`

Este componente dibuja cualquier tablero del juego. Es reusable para:

- tablero propio;
- tablero enemigo;
- tablero de preview durante la colocación.

```ts
import type { CSSProperties } from 'react';
import type { Board as BoardGrid, Coordinate, Ship } from '../game/types';
```

Crea el tipo `Board` importado desde `game/types` para no confundirse con el componente `Board`.

```ts
interface BoardProps {
  board: BoardGrid;
  ships?: Ship[];
  hideShips?: boolean;
  onCellClick?: (target: Coordinate) => void;
  onCellHover?: (target: Coordinate | null) => void;
  preview?: { cells: Coordinate[]; valid: boolean };
}
```

Define las props del componente:

- `board`: matriz de casillas;
- `ships`: barcos para dibujar sobre el tablero;
- `hideShips`: oculta los barcos del enemigo;
- `onCellClick`: callback al pulsar una celda;
- `onCellHover`: callback al pasar el ratón;
- `preview`: vista previa de un barco mientras se coloca.

```ts
function buildHulls(ships: Ship[]): Map<string, string> {
  const hulls = new Map<string, string>();
```

Es una utilidad que genera clases CSS para dibujar la forma del casco de cada barco en cada celda.

```ts
  ships.forEach((ship) => {
    const [first, second] = ship.positions;
    const vertical = second !== undefined && second.row !== first.row;
```

Calcula si el barco está orientado vertical u horizontal.

```ts
    ship.positions.forEach((pos, i) => {
      const part =
        i === 0 ? 'start' : i === ship.positions.length - 1 ? 'end' : 'mid';
      hulls.set(`${pos.row}-${pos.col}`, `hull hull--${vertical ? 'v' : 'h'} hull--${part}`);
    });
  });
  return hulls;
}
```

Cada casilla del barco recibe una clase según si es proa, centro o popa.

```ts
const STATE_LABEL = { water: 'agua', ship: 'barco', hit: 'tocado', miss: 'agua disparada' } as const;
```

Mapea cada estado para que el atributo `aria-label` describa correctamente la celda.

```ts
export default function Board({
  board,
  ships = [],
  hideShips = false,
  onCellClick,
  onCellHover,
  preview,
}: BoardProps) {
```

El componente principal del tablero.

```ts
  const interactive = onCellClick !== undefined;
  const size = board.length;
  const hulls = buildHulls(ships);
```

- `interactive` determina si la cuadrícula es clicable.
- `size` es el tamaño del tablero.
- `hulls` contiene la información visual de cada casco del barco.

```tsx
  return (
    <div className="board-frame" style={{ '--n': size } as CSSProperties}>
      <div className="board-cols" aria-hidden>
        {Array.from({ length: size }, (_, i) => (
          <span key={i} className="axis">{String.fromCharCode(65 + i)}</span>
        ))}
      </div>
```

Crea la rejilla del tablero con ejes de letras A, B, C... y números 1,2,3...

```tsx
      <div className="board-rows" aria-hidden>
        {Array.from({ length: size }, (_, i) => (
          <span key={i} className="axis">{i + 1}</span>
        ))}
      </div>
```

Añade los números verticales para identificar filas.

```tsx
      <div
        className={`board${interactive ? ' board--interactive' : ''}`}
        onMouseLeave={() => onCellHover?.(null)}
      >
```

La cuadrícula principal. Si es interactiva, añade la clase `board--interactive`.

```tsx
        {board.map((cells, row) =>
          cells.map((cell, col) => {
            const visible = hideShips && cell === 'ship' ? 'water' : cell;
            const alreadyShot = visible === 'hit' || visible === 'miss';
            const hull = visible === 'ship' || visible === 'hit' ? hulls.get(`${row}-${col}`) : undefined;
```

Esta parte es clave:

- si `hideShips` está activo, los barcos del oponente se ocultan como agua;
- `alreadyShot` identifica si esa casilla ya fue disparada;
- `hull` decide si la celda debe dibujar un casco de barco.

```tsx
            const inPreview = preview?.cells.some((c) => c.row === row && c.col === col) ?? false;
            const previewClass = inPreview
              ? preview?.valid ? ' cell--preview-ok' : ' cell--preview-bad'
              : '';
```

Si hay una vista previa de barco en pantalla, se aplica una clase verde o roja según si la colocación es válida o no.

```tsx
            return (
              <button
                key={`${row}-${col}`}
                className={`cell cell--${visible}${hull ? ` ${hull}` : ''}${previewClass}`}
                aria-label={`${String.fromCharCode(65 + col)}${row + 1}: ${STATE_LABEL[visible]}`}
                disabled={!interactive || alreadyShot}
                onClick={() => onCellClick?.({ row, col })}
                onMouseEnter={() => onCellHover?.({ row, col })}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
```

Cada casilla es un botón con:

- clase visual según su estado;
- texto accesible para lectores de pantalla;
- `disabled` si la celda ya fue atacada o la cuadrícula no es interactiva;
- `onClick` para disparar o colocar;
- `onMouseEnter` para mostrar preview de colocación.

### `src/components/FleetTray.tsx`

Este componente dibuja la “bandeja” que muestra los barcos de cada jugador.

```tsx
import type { Ship } from '../game/types';
```

```tsx
export default function FleetTray({ ships }: { ships: Ship[] }) {
  const sorted = [...ships].sort((a, b) => b.size - a.size);
```

Ordena los barcos del más grande al más pequeño para mostrarlos por tamaño.

```tsx
  return (
    <div className="tray">
      {sorted.map((ship) => (
        <div
          key={ship.id}
          className={`tray__ship${ship.sunk ? ' tray__ship--sunk' : ''}`}
          title={`Barco de ${ship.size}${ship.sunk ? ' (hundido)' : ''}`}
        >
```

Cada barco se representa como un conjunto de segmentos.

```tsx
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

Cada segmento del barco genera una pieza visual. Si el barco está hundido, se aplana su aspecto con la clase `tray__ship--sunk`.

### `src/components/GameStatus.tsx`

Este componente muestra el estado del turno actual y el mensaje del último disparo.

```tsx
import { describeLastShot } from '../game/messages';
import type { GameState } from '../game/types';
```

```tsx
export default function GameStatus({ state }: { state: GameState }) {
  const message = describeLastShot(state.lastShot, state.players);
  const result = state.lastShot?.result ?? 'idle';
```

- `message` guarda el texto del último tiro.
- `result` identifica si la última acción fue `hit`, `miss` o ninguna.

```tsx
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

Muestra:

- quién es el jugador activo;
- el último mensaje de disparo o una frase por defecto.

### `src/components/GameOver.tsx`

Muestra la pantalla final cuando alguien gana la partida.

```tsx
interface GameOverProps {
  winnerName: string;
  message: string | null;
  onNewGame: () => void;
}
```

- `winnerName`: nombre del jugador que ganó.
- `message`: último disparo que se mostró.
- `onNewGame`: callback para empezar de cero.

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

- Muestra un icono de trofeo.
- Presenta el nombre del ganador.
- Muestra el último disparo.
- Tiene botón para empezar otra partida.

### `src/components/ShipPlacement.tsx`

Este componente es el editor de flota antes del inicio real de la partida.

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

Importa todo lo necesario para la colocación:

- estado local del componente;
- componente `Board`;
- tamaños de los barcos;
- funciones de reglas del juego;
- tipos del tablero.

```tsx
interface ShipPlacementProps {
  player: Player;
  onPlace: (size: number, start: Coordinate, orientation: Orientation) => void;
  onRemove: (size: number) => void;
  onConfirm: () => void;
}
```

Las props del componente:

- `player`: jugador activo;
- `onPlace`: callback para colocar un barco;
- `onRemove`: callback para quitarlo;
- `onConfirm`: callback para bloquear la flota.

```tsx
export default function ShipPlacement({
  player,
  onPlace,
  onRemove,
  onConfirm,
}: ShipPlacementProps) {
```

```tsx
  const [selectedSize, setSelectedSize] = useState<number | null>(
    () => getRemainingSizes(player)[0] ?? null
  );
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  const [hover, setHover] = useState<Coordinate | null>(null);
```

Aquí se define el estado local:

- `selectedSize`: barco que el usuario está seleccionando.
- `orientation`: orientación actual del barco.
- `hover`: coordenada sobre la que está el cursor.

```tsx
  const placedSizes = player.ships.map((s) => s.size);
```

Guarda los tamaños ya colocados para saber qué barcos ya están listos.

```tsx
  const preview =
    selectedSize !== null && hover !== null
      ? {
          cells: getShipPositions(hover, selectedSize, orientation),
          valid: canPlaceShip(player.board, hover, selectedSize, orientation),
        }
      : undefined;
```

Esto genera la vista previa del barco a colocar sobre el cursor.

- si la posición es válida, se pinta en verde;
- si es inválida, se pinta en rojo.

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

Cuando el usuario hace clic sobre una posición válida:

- se llama a `onPlace` para registrar el barco;
- selecciona automáticamente el siguiente barco que falta.

```tsx
  const handleRemove = (size: number) => {
    onRemove(size);
    setSelectedSize(size);
  };
```

Cuando se quita un barco, vuelve a dejarlo seleccionado para volver a ubicarlo.

```tsx
    return (
    <section className="panel">
      <h2 className="title">⚓ {player.name}: coloca tu flota</h2>
      <p className="subtitle">Elige un barco, la orientación y haz clic en el tablero.</p>
```

La pantalla de colocación presenta el nombre del jugador y las instrucciones.

```tsx
      <div className="placement">
        <div>
          <div className="fleet">
            {FLEET_SIZES.map((size) => {
              const placed = placedSizes.includes(size);
              const selected = selectedSize === size;
```

Se renderiza la lista de barcos disponibles. Cada uno puede estar:

- no colocado;
- seleccionado;
- ya colocado.

```tsx
              return (
                <div key={size} className="fleet__row">
                  <button
                    className={`fleet-btn${selected ? ' fleet-btn--selected' : ''}`}
                    disabled={placed}
                    onClick={() => setSelectedSize(size)}
                  >
```

Cada botón de barco permite elegirlo.

```tsx
                    <span className="tray__ship" aria-hidden>
                      {Array.from({ length: size }, (_, i) => (
                        <span
                          key={i}
                          className={`tray__part${i === size - 1 ? ' tray__part--bow' : ''}`}
                        />
                      ))}
                    </span>
                    Barco de {size}
                  </button>
```

Dibuja visualmente el tamaño del barco en la selección.

```tsx
                  {placed && (
                    <>
                      <span className="placed-tag">✓ colocado</span>
                      <button className="btn btn--ghost btn--small" onClick={() => handleRemove(size)}>
                        Quitar
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
```

Si el barco ya fue colocado, aparece la etiqueta “colocado” y el botón “Quitar”.

```tsx
          <button
            className="btn btn--ghost"
            onClick={() => setOrientation((o) => (o === 'horizontal' ? 'vertical' : 'horizontal'))}
          >
            🔄 Orientación: {orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
          </button>
        </div>
```

Permite alternar entre orientación horizontal y vertical.

```tsx
        <Board
          board={player.board}
          ships={player.ships}
          onCellClick={handleCellClick}
          onCellHover={setHover}
          preview={preview}
        />
      </div>
```

Renderiza el tablero del jugador con la vista previa del barco.

```tsx
      <div className="actions">
        <button className="btn" disabled={!isFleetComplete(player)} onClick={onConfirm}>
          Confirmar flota
        </button>
        <p className="subtitle">Al confirmar, la flota queda bloqueada y no podrás cambiarla.</p>
      </div>
    </section>
  );
}
```

El botón de confirmación:

- se habilita solo cuando el jugador ya tiene todos sus barcos;
- llama a `onConfirm` para bloquear la flota.

### `src/components/TurnScreen.tsx`

Esta pantalla aparece entre turnos para que el jugador pase el control y continue la partida.

```tsx
interface TurnScreenProps {
  playerName: string;
  subtitle: string;
  message?: string | null;
  onContinue: () => void;
}
```

- `playerName`: nombre del jugador del turno siguiente.
- `subtitle`: texto contextual.
- `message`: último disparo para informar al usuario.
- `onContinue`: callback para avanzar.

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

Muestra:

- un aviso del último disparo;
- una pantalla centrada con el turno actual;
- una instrucción de paso del jugador;
- botón Flush para continuar.

### `src/index.css`

Este archivo define la apariencia general del juego: fondo marino, cuadrículas, botones, etiquetas, piezas de barcos y animaciones.

#### Variables globales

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
```

Aquí se leen las variables que usan todo el proyecto:

- tamaño de cada celda;
- colores del mar y de la interfaz;
- bordes y fondos de paneles;
- verde/rojo para la vista previa.

```css
body {
  margin: 0;
  min-height: 100vh;
  background-color: #16b8ee;
  background-image: url("data:image/svg+xml,...");
  background-size: 700px 700px;
  animation: drift 90s linear infinite;
}
```

El cuerpo de la página tiene:

- fondo azul del mar;
- un patrón generado SVG para simular textura marina;
- animación lenta para dar sensación de movimiento.

#### Layout general

```css
.app {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 2rem 1rem;
}
```

Centra la pantalla principal y le da margen.

```css
.screen {
  width: 100%;
  max-width: 58rem;
  animation: fade-in 0.35s ease both;
}
```

Limita el ancho de la aplicación y modula la entrada con una animación.

```css
.panel {
  background: var(--card);
  border: 2px solid var(--frame);
  border-radius: 4px;
  padding: 1.5rem;
  box-shadow: 0 8px 24px rgba(0, 60, 100, 0.35);
  backdrop-filter: blur(3px);
}
```

Estiliza las “pantallas” tipo panel.

#### Botones

```css
.btn {
  background: rgba(255, 255, 255, 0.88);
  color: #000;
  border: 2px solid var(--frame);
  border-radius: 2px;
  padding: 0.5rem 1.2rem;
  font-weight: 700;
  transition: background 0.15s, transform 0.1s;
}
```

Los botones tienen estilo clásico de tablero marino: blanco, borde azul y efecto al pasar el cursor.

#### Tablero

```css
.board-frame {
  display: grid;
  grid-template-columns: var(--label) auto;
  grid-template-rows: var(--label) auto;
  width: max-content;
}
```

El tablero está organizado con una columna para letras y otra para el tablero real.

```css
.board {
  grid-row: 2;
  grid-column: 2;
  display: grid;
  grid-template-columns: repeat(var(--n), var(--cell));
  border-top: 2px solid var(--line);
  border-left: 2px solid var(--line);
  width: max-content;
}
```

Esto crea la cuadrícula de casillas a partir de una cantidad variable `--n`.

```css
.cell {
  position: relative;
  width: var(--cell);
  height: var(--cell);
  padding: 0;
  background: transparent;
  border: 0;
  border-right: 2px solid var(--line);
  border-bottom: 2px solid var(--line);
  transition: background 0.12s;
}
```

Cada casilla es un bloque que se ve como una celda del tablero.

```css
.cell--preview-ok { background: var(--ok) !important; }
.cell--preview-bad { background: var(--bad) !important; }
```

Cuando la vista previa es válida, la celda se pinta verde. Si no, roja.

#### Barcos y disparos

```css
.cell--ship::before,
.cell--hit::before,
.hull::before {
  content: '';
  position: absolute;
  inset: 0 -2px -2px 0;
  background: linear-gradient(...);
  clip-path: inset(8% round 5px);
}
```

Estas reglas dibujan la parte visible del barco con un degradado gris que simula un casco real.

```css
.cell--hit::after {
  content: '';
  position: absolute;
  inset: 6%;
  background: radial-gradient(...);
  clip-path: polygon(...);
  animation: pop 0.35s ease;
}
```

Cuando un barco es impactado, aparece una explosión visual con animación de “pop”.

```css
.cell--miss::after {
  content: '';
  position: absolute;
  inset: 19%;
  border-radius: 55% 45% 50% 50% / 60% 55% 45% 40%;
  background: radial-gradient(circle at 35% 30%, #d6f1ff 0 10%, #3b9be0 35%, #0d4a8c 100%);
  box-shadow: 0 0 6px rgba(0, 40, 90, 0.6);
  animation: ripple 0.45s ease;
}
```

Cuando el disparo falla, se dibuja una gota de agua con una animación llamada `ripple`.

#### Pantalla de batalla

```css
.boards { display: flex; justify-content: center; flex-wrap: wrap; gap: 4rem; }
```

Esto pone los dos tableros en paralelo, centrados y con separación.

```css
.tray { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin-top: 0.9rem; padding-left: var(--label); }
```

Muestra la pieza de flota del jugador o rival en una línea horizontal.

```css
.statusbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.5rem;
  margin-top: 1.75rem;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.78);
  border: 2px solid var(--frame);
}
```

La barra inferior muestra el estado del juego y un botón para reiniciar la partida.

#### Animaciones

```css
@keyframes drift { from { background-position: 0 0; } to { background-position: 700px 350px; } }
@keyframes fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes pop { 0% { transform: scale(0.4); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
@keyframes ripple { 0% { transform: scale(0.6); opacity: 0.2; } 100% { transform: scale(1); opacity: 1; } }
@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
```

Estas animaciones dan vida al juego:

- `drift` mueve el fondo marino;
- `fade-in` hace aparecer la pantalla;
- `pop` anima la explosión del impacto;
- `ripple` anima la gota del agua;
- `pulse` hace parpadear el título del ganador.

## 6. Resumen del flujo de juego

1. La app arranca en `App.tsx` con `createInitialGameState()`.
2. El estado inicial pone el juego en fase `placement`.
3. `ShipPlacement` permite al jugador colocar sus barcos.
4. `CONFIRM_FLEET` bloquea la flota y pasa al turno del otro jugador.
5. El reducer decide cuándo el juego entra en `playing`.
6. El jugador hace clic en el tablero enemigo.
7. `FIRE` valida el disparo y actualiza el estado.
8. Si hay acierto, el mismo jugador sigue.
9. Si hay fallo, cambia el turno y se muestra una pantalla de espera.
10. Cuando un jugador pierde todos sus barcos, se activa `gameOver`.

## 7. Conclusión

La estructura del proyecto está pensada para separar claramente:

- la lógica del juego (`src/game`),
- la interfaz (`src/components`),
- el estilo visual (`src/index.css`),
- y la composición final (`src/App.tsx`).

Esto hace que el código sea más fácil de mantener, depurar y ampliar. Si quieres, en una siguiente versión puedes añadir:

- IA para jugar contra la máquina,
- sonido,
- música de fondo,
- contador de turnos,
- más tamaños de tablero,
- modo de 1 jugador y 2 jugadores.

Es un proyecto bien organizado para aprender React, TypeScript y programación de juegos por turnos.
