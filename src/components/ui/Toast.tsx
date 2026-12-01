import React, { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { sound } from '../../utils/audio';
import { haptics } from '../../utils/haptics';

export const Toast: React.FC = () => {
  const { toast, clearToast, undo, undoStack } = useGameStore();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => {
      clearToast();
    }, 4000);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[396px] animate-fadeIn">
      <div
        className={`bg-housing-raised border rounded-[14px] px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-3 ${
          toast.tone === 'error' ? 'border-minus' : 'border-housing-edge'
        }`}
      >
        <span
          className={`font-sans text-xs font-medium leading-snug ${
            toast.tone === 'error' ? 'text-minus' : 'text-ink'
          }`}
        >
          {toast.text}
        </span>

        <div className="flex items-center gap-2 flex-shrink-0">
          {toast.canUndo && undoStack.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.keyClick();
                haptics.keyClick();
                undo();
                clearToast();
              }}
              className="px-2.5 py-1 rounded-lg bg-housing border border-housing-edge font-display text-[11px] font-bold text-teal-light hover:text-ink uppercase tracking-wider"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={clearToast}
            className="text-text-muted hover:text-ink text-xs font-bold px-1"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
};
