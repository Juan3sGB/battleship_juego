import { useState, type FormEvent } from 'react';

const DEFAULTS: [string, string] = ['Jugador 1', 'Jugador 2'];

interface SetupScreenProps {
  initialNames: [string, string];
  onStart: (names: [string, string]) => void;
}

export default function SetupScreen({ initialNames, onStart }: SetupScreenProps) {
  const [name1, setName1] = useState(initialNames[0]);
  const [name2, setName2] = useState(initialNames[1]);

  const final1 = name1.trim() || DEFAULTS[0];
  const final2 = name2.trim() || DEFAULTS[1];
  const duplicated = final1.toLowerCase() === final2.toLowerCase();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!duplicated) onStart([final1, final2]);
  };

  return (
    <section className="panel centered setup">
      <div className="big-emoji" aria-hidden>⚓</div>
      <h2 className="title">Batalla Naval</h2>
      <p className="subtitle">Escriban sus nombres para comenzar.</p>

      <form onSubmit={handleSubmit}>
        <label className="field">
          Nombre del jugador 1
          <input
            value={name1}
            maxLength={20}
            autoFocus
            placeholder={DEFAULTS[0]}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName1(e.target.value)}
          />
        </label>

        <label className="field">
          Nombre del jugador 2
          <input
            value={name2}
            maxLength={20}
            placeholder={DEFAULTS[1]}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName2(e.target.value)}
          />
        </label>

        {duplicated && (
          <p className="field__error">Los dos jugadores deben tener nombres distintos.</p>
        )}

        <button type="submit" className="btn" disabled={duplicated}>
          Comenzar
        </button>
      </form>
    </section>
  );
}