import React, { useState } from 'react';
import { Trash2, Check, UserPlus } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import {
  MIN_PLAYERS,
  MAX_PLAYERS,
  STARTING_BALANCE,
  CURRENCY_SYMBOL,
  TOKEN_COLOUR_OPTIONS,
} from '../data/boardData';
import { DeviceShell } from '../components/ui/DeviceShell';
import { LcdPanel } from '../components/ui/LcdPanel';
import { Key } from '../components/ui/Key';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';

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
    sound.keyClick();
    haptics.keyClick();
    const nextIdx = players.length;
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
    sound.keyClick();
    haptics.keyClick();
    setPlayers(players.filter((_, idx) => idx !== index));
  };

  const handleNameChange = (index: number, newName: string) => {
    const updated = [...players];
    updated[index] = { ...updated[index], name: newName };
    setPlayers(updated);
  };

  const handleColourChange = (index: number, newColour: string) => {
    sound.keyClick();
    haptics.keyClick();
    const updated = [...players];
    updated[index] = { ...updated[index], colour: newColour };
    setPlayers(updated);
  };

  const handleStart = () => {
    const errors: string[] = [];
    players.forEach((p, i) => {
      if (!p.name.trim()) {
        errors[i] = 'Name required';
      }
    });

    if (errors.some(Boolean)) {
      sound.error();
      setNameErrors(errors);
      return;
    }

    startNewGame(players);
    onGameStarted();
  };

  return (
    <DeviceShell contextLabel="PLAYER SETUP">
      <div className="flex flex-col flex-1 gap-3 min-h-0">
        <LcdPanel
          compact
          topLine={`NEW GAME · ${players.length} OF ${MAX_PLAYERS} PLAYERS`}
          mainValue={`${CURRENCY_SYMBOL}${STARTING_BALANCE.toLocaleString('en-US')}`}
          statusLine="STARTING CREDIT PER PLAYER"
        />

        {/* Scrollable Player Draft Cards */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5 min-h-0">
          {players.map((player, idx) => (
            <div
              key={idx}
              className="p-3 rounded-[14px] bg-housing-raised border-2 border-housing-edge space-y-2"
              style={{ borderTopColor: player.colour, borderTopWidth: '4px' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: player.colour }}
                  />
                  <span className="font-display text-[11px] font-bold text-text-muted tracking-wider">
                    PLAYER {idx + 1}
                  </span>
                </div>

                {players.length > MIN_PLAYERS && (
                  <button
                    type="button"
                    onClick={() => handleRemovePlayer(idx)}
                    className="p-1 text-text-muted hover:text-minus rounded transition-colors"
                    aria-label={`Remove Player ${idx + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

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
                className="w-full bg-housing border border-housing-edge focus:border-teal-light rounded-lg px-3 py-2 font-sans text-sm font-semibold text-ink placeholder-text-muted focus:outline-none"
              />
              {nameErrors[idx] && (
                <div className="text-[11px] text-minus font-sans">
                  {nameErrors[idx]}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-0.5">
                {TOKEN_COLOUR_OPTIONS.map((c) => {
                  const isSelected = player.colour === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => handleColourChange(idx, c.hex)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform ${
                        isSelected
                          ? 'ring-2 ring-white scale-105'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    >
                      {isSelected && (
                        <Check className="w-4 h-4 text-white stroke-[3]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {players.length < MAX_PLAYERS && (
            <button
              type="button"
              onClick={handleAddPlayer}
              className="w-full py-3 rounded-[14px] border-2 border-dashed border-housing-edge hover:border-teal-light text-text-muted hover:text-teal-light font-display text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>ADD PLAYER ({players.length}/{MAX_PLAYERS})</span>
            </button>
          )}
        </div>

        {/* Bottom Keys */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <Key variant="dark" label="BACK" onClick={onBack} />
          <Key
            variant="event"
            label="START UNIT"
            caption={`+${CURRENCY_SYMBOL}${STARTING_BALANCE} each`}
            onClick={handleStart}
            className="col-span-2"
          />
        </div>
      </div>
    </DeviceShell>
  );
};
