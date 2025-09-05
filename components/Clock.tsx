import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

export const Clock: React.FC = () => {
  const [time, setTime] = useState(new Date());
  const { language } = useLanguage();

  useEffect(() => {
    const timerId = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, []);
  
  const locale = language === 'am' ? 'am-ET' : language;

  return (
    <div className="bg-gray-900/50 text-rose-300 font-mono text-lg px-4 py-2 rounded-lg border border-gray-700 shadow-lg">
      {time.toLocaleTimeString(locale)}
    </div>
  );
};