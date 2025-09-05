import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { supportedLanguages } from '../utils/i18n';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onClearChat: () => void;
    onExportChat: () => void;
    onClearAllData: () => void;
    toggleTheme: () => void;
    currentTheme: 'light' | 'dark';
    changeFontSize: (direction: 'increase' | 'decrease') => void;
    systemInstruction: string;
    onSystemInstructionChange: (newInstruction: string) => void;
    autoTTS: boolean;
    onToggleAutoTTS: () => void;
    speechRate: number;
    onSpeechRateChange: (rate: number) => void;
    onSummarizeChat: () => void;
    onShowAbout: () => void;
    aiPersona: string;
    onAiPersonaChange: (persona: string) => void;
}

const ToolButton: React.FC<{ icon: string; label: string; onClick: () => void; disabled?: boolean; }> = ({ icon, label, onClick, disabled }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className="flex flex-col items-center justify-center space-y-2 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-center"
    >
        <i className={`fas ${icon} text-2xl text-rose-500 dark:text-rose-400`}></i>
        <span className="text-xs text-gray-700 dark:text-gray-300">{label}</span>
    </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = (props) => {
    const { isOpen, onClose, systemInstruction, onSystemInstructionChange } = props;
    const { t, language, setLanguage } = useLanguage();
    const [isEditingPrompt, setIsEditingPrompt] = useState(false);
    const [prompt, setPrompt] = useState(systemInstruction);

    if (!isOpen) return null;

    const handleSavePrompt = () => {
        onSystemInstructionChange(prompt);
        setIsEditingPrompt(false);
    }
    
    const handleClearChat = () => {
        props.onClearChat();
        onClose();
    }
    
    const handleClearData = () => {
        props.onClearAllData();
        onClose();
    }


    return (
        <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 flex items-center justify-center"
            onClick={onClose}
        >
            <div 
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-2xl m-4 transform transition-all"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                        {isEditingPrompt ? t('editSystemPrompt') : t('settings')}
                    </h2>
                    <button onClick={isEditingPrompt ? () => setIsEditingPrompt(false) : onClose} className="text-gray-500 hover:text-rose-500 dark:hover:text-rose-400">
                        <i className={`fas ${isEditingPrompt ? 'fa-arrow-left' : 'fa-times'} text-xl`}></i>
                    </button>
                </div>

                {isEditingPrompt ? (
                    <div className="p-6 space-y-4">
                         <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t('systemPromptDesc')}
                        </p>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            rows={6}
                            className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg p-3 text-sm text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                        <button onClick={handleSavePrompt} className="w-full bg-rose-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-rose-700 transition-colors">
                            {t('saveAndRestart')}
                        </button>
                    </div>
                ) : (
                    <div className="p-6">
                        <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                            <ToolButton
                                icon={props.currentTheme === 'dark' ? 'fa-sun' : 'fa-moon'}
                                label={t('toggleTheme')}
                                onClick={props.toggleTheme}
                            />
                             <ToolButton
                                icon="fa-comment-slash"
                                label={t('clearChat')}
                                onClick={handleClearChat}
                            />
                            <div className="flex flex-col items-center justify-center space-y-2 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
                                <div className="flex items-center space-x-3">
                                    <button onClick={() => props.changeFontSize('decrease')} className="text-gray-600 dark:text-gray-300 hover:text-rose-500 dark:hover:text-rose-400"><i className="fas fa-minus"></i></button>
                                    <i className="fas fa-font text-2xl text-rose-500 dark:text-rose-400"></i>
                                    <button onClick={() => props.changeFontSize('increase')} className="text-gray-600 dark:text-gray-300 hover:text-rose-500 dark:hover:text-rose-400"><i className="fas fa-plus"></i></button>
                                </div>
                                <span className="text-xs text-gray-700 dark:text-gray-300">{t('fontSize')}</span>
                            </div>
                           
                            <ToolButton icon="fa-download" label={t('exportChat')} onClick={props.onExportChat} />
                            <ToolButton icon="fa-robot" label={t('editPrompt')} onClick={() => setIsEditingPrompt(true)} />
                             <ToolButton
                                icon="fa-trash-alt"
                                label={t('clearAppData')}
                                onClick={handleClearData}
                            />
                             <ToolButton
                                icon={props.autoTTS ? 'fa-volume-up' : 'fa-volume-mute'}
                                label={t('autoRead')}
                                onClick={props.onToggleAutoTTS}
                            />
                             <ToolButton
                                icon="fa-file-alt"
                                label={t('summarizeChat')}
                                onClick={() => {
                                    props.onSummarizeChat();
                                    onClose();
                                }}
                            />
                             <ToolButton
                                icon="fa-info-circle"
                                label={t('about')}
                                onClick={() => {
                                    props.onShowAbout();
                                    onClose();
                                }}
                            />
                            <div className="flex flex-col items-center justify-center space-y-1 p-2 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
                                <label htmlFor="language-select" className="text-xs text-gray-700 dark:text-gray-300 mb-1">{t('language')}</label>
                                <select 
                                    id="language-select"
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    className="bg-gray-200 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs p-1 w-full focus:outline-none focus:ring-1 focus:ring-rose-500"
                                >
                                    {supportedLanguages.map(lang => (
                                        <option key={lang.code} value={lang.code}>{lang.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col items-center justify-center space-y-1 p-2 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
                                <label htmlFor="persona-select" className="text-xs text-gray-700 dark:text-gray-300 mb-1">{t('aiPersona')}</label>
                                <select
                                    id="persona-select"
                                    value={props.aiPersona}
                                    onChange={(e) => props.onAiPersonaChange(e.target.value)}
                                    className="bg-gray-200 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs p-1 w-full focus:outline-none focus:ring-1 focus:ring-rose-500"
                                >
                                    <option value="helpful">{t('helpfulAssistant')}</option>
                                    <option value="entertaining">{t('entertainingCompanion')}</option>
                                </select>
                            </div>
                             <div className="flex flex-col items-center justify-center space-y-1 p-2 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
                                <div className="flex justify-between items-center w-full px-1">
                                    <label htmlFor="speech-speed" className="text-xs text-gray-700 dark:text-gray-300">{t('speechSpeed')}</label>
                                    <span className="text-xs font-mono text-gray-500 dark:text-gray-400">{props.speechRate.toFixed(1)}x</span>
                                </div>
                                 <input
                                    id="speech-speed"
                                    type="range"
                                    min="0.5"
                                    max="2"
                                    step="0.1"
                                    value={props.speechRate}
                                    onChange={(e) => props.onSpeechRateChange(parseFloat(e.target.value))}
                                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-600 mt-1"
                                />
                            </div>

                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
