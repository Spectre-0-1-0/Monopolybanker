import React from 'react';
import { Home } from 'lucide-react';

interface HouseReminderProps {
  message: string;
  onDismiss?: () => void;
}

export const HouseReminder: React.FC<HouseReminderProps> = ({
  message,
  onDismiss,
}) => {
  return (
    <div
      onClick={onDismiss}
      className={`bg-gold-bg border border-gold rounded-[12px] px-3 py-2 flex items-center gap-2.5 text-gold-text ${
        onDismiss ? 'cursor-pointer' : ''
      }`}
    >
      <Home className="w-4 h-4 text-gold flex-shrink-0" />
      <span className="font-sans text-xs font-semibold leading-snug">
        {message}
      </span>
    </div>
  );
};
