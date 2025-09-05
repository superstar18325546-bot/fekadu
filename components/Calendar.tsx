import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

// Helper to format date as YYYY-MM-DD key
const formatDateKey = (date: Date): string => {
    return date.toISOString().split('T')[0];
};

export const Calendar: React.FC = () => {
    const { t, language } = useLanguage();
    const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [events, setEvents] = useState<Record<string, string[]>>({});
    const [newEvent, setNewEvent] = useState('');

    // Load events from localStorage on initial render
    useEffect(() => {
        try {
            const storedEvents = localStorage.getItem('calendarEvents');
            if (storedEvents) {
                setEvents(JSON.parse(storedEvents));
            }
        } catch (error) {
            console.error("Failed to parse events from localStorage", error);
        }
    }, []);

    // Save events to localStorage whenever they change
    useEffect(() => {
        localStorage.setItem('calendarEvents', JSON.stringify(events));
    }, [events]);


    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize today's date

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const locale = language === 'am' ? 'am-ET' : language;
    const daysOfWeek = t('days').split(',');

    const handlePrevMonth = () => {
        setCurrentMonthDate(new Date(year, month - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentMonthDate(new Date(year, month + 1, 1));
    };

    const handleDateClick = (day: number) => {
        const clickedDate = new Date(year, month, day);
        setSelectedDate(clickedDate);
    };

    const handleAddEvent = (e: React.FormEvent) => {
        e.preventDefault();
        if (newEvent.trim() && selectedDate) {
            const dateKey = formatDateKey(selectedDate);
            const updatedEvents = { ...events };
            if (!updatedEvents[dateKey]) {
                updatedEvents[dateKey] = [];
            }
            updatedEvents[dateKey].push(newEvent.trim());
            setEvents(updatedEvents);
            setNewEvent('');
        }
    };
    
    const handleDeleteEvent = (dateKey: string, eventIndex: number) => {
        const updatedEvents = { ...events };
        if (updatedEvents[dateKey]) {
            updatedEvents[dateKey].splice(eventIndex, 1);
            if (updatedEvents[dateKey].length === 0) {
                delete updatedEvents[dateKey];
            }
            setEvents(updatedEvents);
        }
    };

    const blanks = Array(firstDayOfMonth).fill(null);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    
    const selectedDateKey = selectedDate ? formatDateKey(selectedDate) : null;
    const eventsForSelectedDate = selectedDateKey ? events[selectedDateKey] || [] : [];

    return (
        <div className="bg-gray-800/50 p-6 rounded-2xl border border-rose-500/20 shadow-2xl w-full max-w-sm mx-auto flex flex-col h-full">
            {/* Calendar Header */}
            <div className="flex justify-between items-center mb-4">
                <button onClick={handlePrevMonth} className="text-gray-400 hover:text-rose-400 transition-colors">
                    <i className="fas fa-chevron-left"></i>
                </button>
                <h2 className="text-xl font-semibold text-rose-300">
                    {currentMonthDate.toLocaleString(locale, { month: 'long' })} {year}
                </h2>
                <button onClick={handleNextMonth} className="text-gray-400 hover:text-rose-400 transition-colors">
                    <i className="fas fa-chevron-right"></i>
                </button>
            </div>
            
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2 text-center">
                {daysOfWeek.map(day => (
                    <div key={day} className="font-medium text-xs text-gray-500 uppercase">{day}</div>
                ))}
                {blanks.map((_, index) => (
                    <div key={`blank-${index}`} />
                ))}
                {days.map(day => {
                    const date = new Date(year, month, day);
                    const dateKey = formatDateKey(date);
                    const isToday = date.getTime() === today.getTime();
                    const isSelected = selectedDate ? date.getTime() === selectedDate.getTime() : false;
                    const hasEvents = events[dateKey] && events[dateKey].length > 0;

                    let dayClasses = "w-10 h-10 flex items-center justify-center rounded-full cursor-pointer transition-all duration-200 relative";
                    if (isToday) {
                        dayClasses += " bg-rose-500 text-white font-bold shadow-lg";
                    } else if (isSelected) {
                        dayClasses += " ring-2 ring-rose-400 text-rose-300";
                    } else {
                        dayClasses += " text-gray-300 hover:bg-gray-700";
                    }

                    return (
                        <div
                            key={day}
                            className={dayClasses}
                            onClick={() => handleDateClick(day)}
                        >
                            {day}
                            {hasEvents && !isToday && <div className="absolute bottom-1 w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>}
                        </div>
                    );
                })}
            </div>
            
            {/* Events Section */}
            <div className="mt-6 border-t border-rose-500/20 pt-4 flex-1 overflow-y-auto">
                {selectedDate ? (
                    <div>
                        <h3 className="text-lg font-semibold text-gray-200 mb-3">
                           {t('eventsFor')} {selectedDate.toLocaleDateString(locale, { month: 'long', day: 'numeric' })}
                        </h3>
                        <div className="space-y-2 mb-4 min-h-[50px]">
                            {eventsForSelectedDate.length > 0 ? (
                                eventsForSelectedDate.map((event, index) => (
                                    <div key={index} className="bg-gray-700/50 p-2 rounded-md text-sm text-gray-300 flex justify-between items-center group">
                                        <span>{event}</span>
                                        <button 
                                            onClick={() => handleDeleteEvent(selectedDateKey!, index)} 
                                            className="text-gray-500 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
                                            aria-label="Delete event"
                                        >
                                            <i className="fas fa-trash-alt fa-xs"></i>
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <p className="text-gray-500 text-sm">{t('noEvents')}</p>
                            )}
                        </div>
                        <form onSubmit={handleAddEvent} className="flex space-x-2">
                             <input
                                type="text"
                                value={newEvent}
                                onChange={(e) => setNewEvent(e.target.value)}
                                placeholder={t('addEventPlaceholder')}
                                className="flex-1 bg-gray-700 border border-gray-600 rounded-lg py-2 px-3 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
                            />
                            <button type="submit" className="bg-rose-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-rose-700 transition-colors">
                                {t('addEvent')}
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="text-center text-gray-500 pt-8">
                        <p>{t('selectDatePrompt')}</p>
                    </div>
                )}
            </div>
        </div>
    );
};