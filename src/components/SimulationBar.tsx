import { Clock, Package, Pause, Play, Thermometer } from 'lucide-react';

interface SimulationBarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  simSpeed: 1 | 2 | 5 | 10;
  onChangeSpeed: (speed: 1 | 2 | 5 | 10) => void;
  simTimeMin: number;
  tempC: number;
  onChangeTemp: (tempC: number) => void;
  cargoKg: number;
  onChangeCargo: (cargoKg: number) => void;
  activeMissionCount: number;
  completedJobsCount: number;
}

const SPEEDS: Array<1 | 2 | 5 | 10> = [1, 2, 5, 10];

export function SimulationBar({
  isPlaying,
  onTogglePlay,
  simSpeed,
  onChangeSpeed,
  simTimeMin,
  tempC,
  onChangeTemp,
  cargoKg,
  onChangeCargo,
  activeMissionCount,
  completedJobsCount,
}: SimulationBarProps) {
  const hours = Math.floor(simTimeMin / 60);
  const mins = Math.floor(simTimeMin % 60);

  return (
    <div className="h-12 shrink-0 border-t border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-4 text-xs">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition ${
            isPlaying
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          }`}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {isPlaying ? 'Pause' : 'Play'}
        </button>

        <div className="flex items-center rounded-md border border-slate-700 bg-slate-950 p-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                simSpeed === s
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <span className="flex items-center gap-1.5 text-slate-300 font-mono">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          {String(hours).padStart(2, '0')}:{String(mins).padStart(2, '0')}
        </span>
      </div>

      {/* Temperature & Cargo Sliders */}
      <div className="flex items-center gap-6">
        <label className="flex items-center gap-2 text-slate-300">
          <Thermometer className="h-3.5 w-3.5 text-sky-400" />
          <span>Temp:</span>
          <input
            type="range"
            min={0}
            max={45}
            value={tempC}
            onChange={(e) => onChangeTemp(Number(e.target.value))}
            className="w-24 accent-sky-400"
          />
          <span className="w-9 text-right font-mono text-sky-300">{tempC}°C</span>
        </label>

        <label className="flex items-center gap-2 text-slate-300">
          <Package className="h-3.5 w-3.5 text-emerald-400" />
          <span>Cargo:</span>
          <input
            type="range"
            min={0}
            max={400}
            step={10}
            value={cargoKg}
            onChange={(e) => onChangeCargo(Number(e.target.value))}
            className="w-24 accent-emerald-400"
          />
          <span className="w-12 text-right font-mono text-emerald-300">{cargoKg} kg</span>
        </label>
      </div>

      <div className="hidden lg:flex items-center gap-3 text-slate-400">
        <span>
          Active: <strong className="text-blue-400">{activeMissionCount}</strong>
        </span>
        <span>
          Completed: <strong className="text-emerald-400">{completedJobsCount}</strong>
        </span>
      </div>
    </div>
  );
}
