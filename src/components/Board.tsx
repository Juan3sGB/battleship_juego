import type { CSSProperties } from 'react';
import type { Board as BoardGrid, Coordinate, Ship } from '../game/types';

interface BoardProps {
  board: BoardGrid;
  ships?: Ship[];                                    // solo en el tablero propio
  hideShips?: boolean;                               // true para el tablero enemigo
  onCellClick?: (target: Coordinate) => void;
  onCellHover?: (target: Coordinate | null) => void;
  preview?: { cells: Coordinate[]; valid: boolean };
}

/** Para cada casilla con barco: orientación y si es popa, centro o proa. */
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

const STATE_LABEL = { water: 'agua', ship: 'barco', hit: 'tocado', miss: 'agua disparada' } as const;

export default function Board({
  board,
  ships = [],
  hideShips = false,
  onCellClick,
  onCellHover,
  preview,
}: BoardProps) {
  const interactive = onCellClick !== undefined;
  const size = board.length;
  const hulls = buildHulls(ships);

  return (
    <div className="board-frame" style={{ '--n': size } as CSSProperties}>
      <div className="board-cols" aria-hidden>
        {Array.from({ length: size }, (_, i) => (
          <span key={i} className="axis">{String.fromCharCode(65 + i)}</span>
        ))}
      </div>
      <div className="board-rows" aria-hidden>
        {Array.from({ length: size }, (_, i) => (
          <span key={i} className="axis">{i + 1}</span>
        ))}
      </div>

      <div
        className={`board${interactive ? ' board--interactive' : ''}`}
        onMouseLeave={() => onCellHover?.(null)}
      >
        {board.map((cells, row) =>
          cells.map((cell, col) => {
            const visible = hideShips && cell === 'ship' ? 'water' : cell;
            const alreadyShot = visible === 'hit' || visible === 'miss';
            const hull = visible === 'ship' || visible === 'hit' ? hulls.get(`${row}-${col}`) : undefined;

            const inPreview = preview?.cells.some((c) => c.row === row && c.col === col) ?? false;
            const previewClass = inPreview
              ? preview?.valid ? ' cell--preview-ok' : ' cell--preview-bad'
              : '';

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