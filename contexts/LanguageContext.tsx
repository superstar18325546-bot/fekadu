import React, { createContext, useState, useContext, useEffect, useMemo } from 'react';
import { getTranslator, supportedLanguages } from '../utils/i18n';

interface LanguageContextType {
    language: string;
    setLanguage: (language: string) => void;
    // FIX: Update the type of `t` to allow for an optional `replacements` argument.
    // This aligns the type with its implementation in `getTranslator` and fixes
    // type errors where `t` is called with two arguments.
    t: (key: string, replacements?: Record<string, string>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [language, setLanguageState] = useState<string>(() => {
        // 1. Check for a user's explicit choice in localStorage
        const savedLang = localStorage.getItem('appLanguage');
        if (savedLang && supportedLanguages.some(l => l.code === savedLang)) {
            return savedLang;
        }
        // 2. If no choice, detect from browser settings
        const browserLang = navigator.language.split('-')[0]; // e.g., 'en-US' becomes 'en'
        if (supportedLanguages.some(l => l.code === browserLang)) {
            return browserLang;
        }
        // 3. Fallback to English if browser language is not supported
        return 'en';
    });

    const setLanguage = (lang: string) => {
        localStorage.setItem('appLanguage', lang);
        setLanguageState(lang);
    };

    useEffect(() => {
        document.documentElement.lang = language;
        document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    }, [language]);
    
    const t = useMemo(() => getTranslator(language), [language]);

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = (): LanguageContextType => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};