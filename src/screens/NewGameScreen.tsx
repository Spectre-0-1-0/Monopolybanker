import React, { useState } from 'react';
import { ArrowLeft, UserPlus, Trash2, Check, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import {
  MIN_PLAYERS,
  MAX_PLAYERS,
  STARTING_BALANCE,
  CURRENCY_SYMBOL,
  TOKEN_COLOUR_OPTIONS,
} from '../data/boardData';

interface NewGameScreenProps {
  onBack: () => void;
  onGameStarted: () => void;
}

interface PlayerDraft {
  name: string;
  colour: string;
}

const DEFAULT_NAMES = ['Asha', 'Ravi', 'Kiran', 'Meera'];

export const NewGameScreen: React.FC<NewGameScreenProps> = ({
  onBack,
  onGameStarted,
}) => {
  const { startNewGame } = useGameStore();

  const [players, setPlayers] = useState<PlayerDraft[]>([
    { name: DEFAULT_NAMES[0], colour: TOKEN_COLOUR_OPTIONS[0].hex },
    { name: DEFAULT_NAMES[1], colour: TOKEN_COLOUR_OPTIONS[1].hex },
  ]);

  const [nameErrors, setNameErrors] = useState<string[]>([]);

  const handleAddPlayer = () => {
    if (players.length >= MAX_PLAYERS) return;
    const nextIdx = players.length;
    // pick next unused color if possible
    const usedColours = new Set(players.map((p) => p.colour));
    const nextColour =
      TOKEN_COLOUR_OPTIONS.find((c) => !usedColours.has(c.hex))?.hex ||
      TOKEN_COLOUR_OPTIONS[nextIdx % TOKEN_COLOUR_OPTIONS.length].hex;

    setPlayers([
      ...players,
      {
        name: DEFAULT_NAMES[nextIdx] || `Player ${nextIdx + 1}`,
        colour: nextColour,
      },
    ]);
  };

  const handleRemovePlayer = (index: number) => {
    if (players.length <= MIN_PLAYERS) return;
    setPlayers(players.filter((_, idx) => idx !== index));
  };

  const handleNameChange = (index: number, newName: string) => {
    const updated = [...players];
    updated[index] = { ...updated[index], name: newName };
    setPlayers(updated);
  };

  const handleColourChange = (index: number, newColour: string) => {
    const updated = [...players];
    updated[index] = { ...updated[index], colour: newColour };
    setPlayers(updated);
  };

  const handleStart = () => {
    // Validate names
    const errors: string[] = [];
    players.forEach((p, i) => {
      if (!p.name.trim()) {
        errors[i] = 'Name is required';
      }
    });

    if (errors.some(Boolean)) {
      setNameErrors(errors);
      return;
    }

    try {
      startNewGame(players);
      onGameStarted();
    } catch (e) {
      console.error('Error starting game:', e);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-925 text-slate-100 w-full max-w-[390px] mx-auto px-3.5 sm:px-4 py-4 safe-top safe-bottom overflow-x-hidden">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <button
          onClick={onBack}
          className="p-2 text-slate-400 hover:text-white rounded-xl bg-slate-900 border border-slate-800 touch-target flex items-center justify-center transition-colors"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h2 className="text-lg font-bold font-display uppercase tracking-wider text-slate-100">
            Player Setup
          </h2>
          <div className="text-xs text-monopoly-teal-light font-mono">
            {players.length} of {MAX_PLAYERS} Players
          </div>
        </div>

        <div className="w-10" />
      </div>

      {/* Starting Balance Reminder Banner */}
      <div className="mt-4 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-monopoly-gold shadow-gold-glow" />
          <span className="text-xs text-slate-300 font-medium">
            Starting Bank Balance:
          </span>
        </div>
        <div className="font-lcd text-base font-bold text-teal-400 bg-slate-950 px-3 py-1 rounded-lg border border-teal-500/30">
          {CURRENCY_SYMBOL}{STARTING_BALANCE}
        </div>
      </div>

      {/* Players List */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4">
        {players.map((player, idx) => (
          <div
            key={idx}
            className="p-4 rounded-2xl bg-slate-900 border border-slate-800/80 shadow-md transition-all relative overflow-hidden"
          >
            {/* Top Player Colour Bar */}
            <div
              className="absolute top-0 left-0 right-0 h-1.5"
              style={{ backgroundColor: player.colour }}
            />

            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: player.colour }}
                >
                  P{idx + 1}
                </div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Player {idx + 1}
                </span>
              </div>

              {players.length > MIN_PLAYERS && (
                <button
                  onClick={() => handleRemovePlayer(idx)}
                  className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                  aria-label={`Remove Player ${idx + 1}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Name Input */}
            <div className="mb-3">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1 uppercase tracking-wide">
                Player Name
              </label>
              <input
                type="text"
                value={player.name}
                maxLength={18}
                onChange={(e) => {
                  handleNameChange(idx, e.target.value);
                  if (nameErrors[idx]) {
                    const updated = [...nameErrors];
                    delete updated[idx];
                    setNameErrors(updated);
                  }
                }}
                placeholder={`Player ${idx + 1}`}
                className="w-full bg-slate-950 border border-slate-700 focus:border-monopoly-teal rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-monopoly-teal"
              />
              {nameErrors[idx] && (
                <span className="text-[11px] text-red-400 mt-1 block">
                  {nameErrors[idx]}
                </span>
              )}
            </div>

            {/* Token Colour Chooser */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-2 uppercase tracking-wide">
                Token Colour
              </label>
              <div className="flex flex-wrap gap-2.5">
                {TOKEN_COLOUR_OPTIONS.map((c) => {
                  const isSelected = player.colour === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => handleColourChange(idx, c.hex)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                        isSelected
                          ? 'ring-2 ring-white scale-110 shadow-lg'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    >
                      {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        {/* Add Player Button */}
        {players.length < MAX_PLAYERS && (
          <button
            onClick={handleAddPlayer}
            className="w-full border-2 border-dashed border-slate-700 hover:border-monopoly-teal rounded-2xl py-3.5 px-4 text-slate-400 hover:text-monopoly-teal-light flex items-center justify-center gap-2 font-semibold text-sm transition-colors touch-target"
          >
            <UserPlus className="w-5 h-5" />
            <span>Add Player ({players.length}/{MAX_PLAYERS})</span>
          </button>
        )}
      </div>

      {/* Start Button */}
      <div className="pt-3 border-t border-slate-800">
        <button
          onClick={handleStart}
          className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-monopoly-gold to-yellow-500 hover:from-yellow-400 hover:to-yellow-500 text-slate-950 font-bold text-lg rounded-2xl py-4 px-6 shadow-xl shadow-yellow-950/40 border border-yellow-300/40 transition-all touch-target active:scale-[0.98]"
        >
          <Sparkles className="w-5 h-5 text-slate-950" />
          <span>START BANKING UNIT</span>
        </button>
        <p className="text-[11px] text-center text-slate-500 mt-2">
          Credits {CURRENCY_SYMBOL}{STARTING_BALANCE} to each player & prepares board
        </p>
      </div>
    </div>
  );
};
