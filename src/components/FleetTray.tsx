import type { Ship } from '../game/types';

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