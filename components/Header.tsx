import React, { useState } from 'react';
import { Clock } from './Clock';
import { SettingsModal } from './SettingsModal';
import { useLanguage } from '../contexts/LanguageContext';

interface HeaderProps {
    onClearChat: () => void;
    onExportChat: () => void;
    onClearAllData: () => void;
    toggleTheme: () => void;
    currentTheme: 'light' | 'dark';
    changeFontSize: (direction: 'increase' | 'decrease') => void;
    systemInstruction: string;
    onSystemInstructionChange: (newInstruction: string) => void;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    autoTTS: boolean;
    onToggleAutoTTS: () => void;
    speechRate: number;
    onSpeechRateChange: (rate: number) => void;
    onSummarizeChat: () => void;
    onShowAbout: () => void;
    aiPersona: string;
    onAiPersonaChange: (persona: string) => void;
}

export const Header: React.FC<HeaderProps> = (props) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <>
      <header className="bg-white/80 dark:bg-gray-800/50 backdrop-blur-sm border-b border-rose-500/30 p-4 flex justify-between items-center sticky top-0 z-30 gap-4">
        <div className="flex items-center space-x-3 flex-shrink-0">
          <span className="text-4xl text-rose-500 dark:text-rose-400">🫀</span>
          <h1 className="text-2xl font-bold tracking-wider text-gray-800 dark:text-gray-100 hidden md:block">
            {t('ethioAI')}
          </h1>
        </div>
        <div className="flex-1 min-w-0">
            <div className="relative">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input
                    type="search"
                    placeholder={t('searchChat')}
                    value={props.searchTerm}
                    onChange={(e) => props.onSearchChange(e.target.value)}
                    className="w-full bg-gray-200 dark:bg-gray-700/80 border border-transparent rounded-full py-2 pl-10 pr-4 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                />
            </div>
        </div>
        <div className="flex items-center space-x-4">
          <Clock />
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="text-gray-500 dark:text-gray-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors" 
            aria-label={t('settings')}
          >
              <i className="fas fa-cog text-xl"></i>
          </button>
        </div>
      </header>
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        {...props}
      />
    </>
  );
};
