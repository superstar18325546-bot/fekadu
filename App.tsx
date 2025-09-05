import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { Chat } from '@google/genai';
import { Header } from './components/Header';
import { Calendar } from './components/Calendar';
import { ChatWindow } from './components/ChatWindow';
import { ChatInput } from './components/ChatInput';
import { createChat, ai } from './services/geminiService';
import { MessageRole } from './types';
import type { Message, Attachment } from './types';
import { useLanguage } from './contexts/LanguageContext';
import { CustomModal } from './components/CustomModal';

// --- Sound Utility ---
const playSound = (type: 'send' | 'receive') => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.01);

    if (type === 'send') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.1);
    } else {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + 0.02);
    }

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.1);
};


const App: React.FC = () => {
  const { t, language } = useLanguage();
  
  // --- AI Personas ---
  const personas = {
      helpful: 'You are Ethio AI, a friendly and helpful assistant. Format your responses with Markdown. Your responses should be informative and concise.',
      entertaining: 'You are Ethio AI, an entertaining and witty companion. Your responses should be fun, engaging, and filled with relevant emojis. Feel free to tell jokes, share fun facts, and maintain a lighthearted and friendly tone. Always aim to make the user smile.'
  };

  // --- State Initialization with localStorage ---
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('chatMessages') || '[]');
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('appTheme') || 'dark') as 'light' | 'dark');
  const [fontSize, setFontSize] = useState<14 | 16 | 18>(() => (parseInt(localStorage.getItem('fontSize') || '16', 10)) as 14 | 16 | 18);
  const [systemInstruction, setSystemInstruction] = useState(personas.helpful);
  const [aiPersona, setAiPersona] = useState<'helpful' | 'entertaining'>(() => (localStorage.getItem('aiPersona') || 'helpful') as 'helpful' | 'entertaining');
  const [searchTerm, setSearchTerm] = useState('');
  const [autoTTS, setAutoTTS] = useState<boolean>(() => JSON.parse(localStorage.getItem('autoTTS') || 'false'));
  const [speechRate, setSpeechRate] = useState<number>(() => parseFloat(localStorage.getItem('speechRate') || '1'));
  const [modalState, setModalState] = useState<{ type: 'none' | 'clearChat' | 'clearData' | 'summary' | 'about', content?: string }>({ type: 'none' });
  const [suggestions, setSuggestions] = useState<string[]>([]);
  
  const chatRef = useRef<Chat | null>(null);
  const stopGenerationRef = useRef<boolean>(false);

  // --- Persistence Effects ---
  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    localStorage.setItem('appTheme', theme);
  }, [theme]);
  
  useEffect(() => {
    localStorage.setItem('chatMessages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('fontSize', String(fontSize));
  }, [fontSize]);
  
  useEffect(() => {
    localStorage.setItem('speechRate', String(speechRate));
  }, [speechRate]);

  useEffect(() => {
    localStorage.setItem('autoTTS', JSON.stringify(autoTTS));
  }, [autoTTS]);
  
  useEffect(() => {
    localStorage.setItem('aiPersona', aiPersona);
    setSystemInstruction(personas[aiPersona]);
    setMessages([]); // Clear chat when persona changes
  }, [aiPersona]);
  
  // Initialize chat on first render or when systemInstruction changes
  useEffect(() => {
    chatRef.current = createChat(systemInstruction);
  }, [systemInstruction]);

  // Personalized Greeting & Notification Permission Effect
   useEffect(() => {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
    }

    const sendInitialGreeting = async (prompt: string) => {
        setIsLoading(true);
        try {
            const chat = chatRef.current;
            if (!chat) throw new Error("Chat not initialized");

            const result = await chat.sendMessage({ message: prompt });
            const greetingMessage: Message = {
                id: crypto.randomUUID(),
                role: MessageRole.MODEL,
                content: result.text
            };
            setMessages([greetingMessage]);

        } catch (error) {
            console.error("Error sending initial greeting:", error);
            const errorMessage: Message = {
                id: crypto.randomUUID(),
                role: MessageRole.MODEL,
                content: "Welcome to Ethio AI! How can I help you today?"
            };
            setMessages([errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const initializeGreeting = async () => {
        if (messages.length > 0) {
            setIsInitializing(false);
            return;
        }

        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
            });
            const { latitude, longitude } = position.coords;

            const geoResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`);
            if (!geoResponse.ok) throw new Error("Failed to fetch location data");
            const geoData = await geoResponse.json();
            const country = geoData.address.country || 'your location';

            const hour = new Date().getHours();
            let timeOfDay = 'day';
            if (hour < 12) timeOfDay = 'morning';
            else if (hour < 18) timeOfDay = 'afternoon';
            else timeOfDay = 'evening';

            const initialPrompt = `Generate a short, friendly, single-paragraph welcome message. The user is in ${country}. Greet them for the ${timeOfDay}. Keep it concise and welcoming.`;
            await sendInitialGreeting(initialPrompt);

        } catch (error) {
            console.warn("Could not get location, using generic greeting.", error);
            await sendInitialGreeting("Generate a short, friendly, single-paragraph welcome message.");
        } finally {
            setIsInitializing(false);
        }
    };

    initializeGreeting();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  const generateSuggestions = async (userPrompt: string, modelResponse: string) => {
    try {
        const prompt = `Based on the last user prompt and AI response, generate 3 short, relevant follow-up questions or actions the user might take next.
        User: "${userPrompt}"
        AI: "${modelResponse}"
        Provide the output as a JSON array of strings. Example: ["Tell me more.", "How does that work?", "What's another example?"]`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        
        const suggestionsArray = JSON.parse(response.text);
        if (Array.isArray(suggestionsArray) && suggestionsArray.every(s => typeof s === 'string')) {
            setSuggestions(suggestionsArray.slice(0, 4)); // Max 4 suggestions
        }

    } catch (e) {
        console.error("Failed to generate suggestions:", e);
        setSuggestions([]); // Clear on error
    }
  };

  const handleReminder = useCallback(async (userInput: string) => {
      const userMessage: Message = { id: crypto.randomUUID(), role: MessageRole.USER, content: userInput };
      setMessages(prev => [...prev, userMessage]);
      setIsLoading(true);

      const modelMessage: Message = { id: crypto.randomUUID(), role: MessageRole.MODEL, content: t('parsingReminder') };
      setMessages(prev => [...prev, modelMessage]);

      try {
          const prompt = `Parse the following user request to set a reminder into a JSON object. The user's request is: "${userInput}". The JSON object should have "task" (string) and "delay" in seconds (number). For example, for "/remind me to check email in 5 minutes", the output should be {"task": "check email", "delay": 300}. If you cannot parse it, return {"error": "Could not understand the reminder."}.`;

          const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: { responseMimeType: 'application/json' }
          });
          
          const jsonResponse = JSON.parse(response.text);

          if (jsonResponse.error || !jsonResponse.task || typeof jsonResponse.delay !== 'number') {
              throw new Error(jsonResponse.error || "Invalid reminder format.");
          }

          const { task, delay } = jsonResponse;
          const delayMs = delay * 1000;

          if ('Notification' in window && Notification.permission === 'granted') {
              setTimeout(() => {
                  new Notification(t('reminderTitle'), { body: task });
              }, delayMs);
          }
          
          const formatDuration = (seconds: number): string => {
              if (seconds < 60) return `${seconds} second(s)`;
              if (seconds < 3600) return `${Math.round(seconds / 60)} minute(s)`;
              return `${Math.round(seconds / 3600)} hour(s)`;
          }

          const confirmationText = t('reminderSet', { task, time: formatDuration(delay) });
          setMessages(prev => {
              const newMessages = [...prev];
              newMessages[newMessages.length - 1].content = confirmationText;
              return newMessages;
          });

      } catch (e) {
          console.error(e);
          const errorText = t('reminderError');
           setMessages(prev => {
              const newMessages = [...prev];
              newMessages[newMessages.length - 1].content = errorText;
              return newMessages;
          });
      } finally {
          setIsLoading(false);
      }
  }, [t]);


  const handleSendMessage = useCallback(async (userInput: string, file?: Attachment | null) => {
    if (!userInput.trim() && !file) return;

    if (userInput.trim().toLowerCase().startsWith('/remind')) {
        handleReminder(userInput);
        return;
    }
    
    playSound('send');
    setSuggestions([]);
    stopGenerationRef.current = false;
    const loadingMessageOptions = t('loadingMessages').split(',');
    setLoadingMessage(loadingMessageOptions[Math.floor(Math.random() * loadingMessageOptions.length)]);
    setIsLoading(true);
    
    const userMessage: Message = { 
        id: crypto.randomUUID(),
        role: MessageRole.USER, 
        content: userInput,
        ...(file && { attachment: file })
    };
    setMessages(prev => [...prev, userMessage]);

    try {
        const chat = chatRef.current;
        if (!chat) throw new Error("Chat not initialized");

        const messageParts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [];
        
        if (file) {
            messageParts.push({
                inlineData: {
                    mimeType: file.mimeType,
                    data: file.data,
                },
            });
        }
        if (userInput.trim()) {
            messageParts.push({ text: userInput.trim() });
        }
        
        const stream = await chat.sendMessageStream({ message: messageParts });

        let modelResponse = '';
        const modelMessageId = crypto.randomUUID();
        setMessages(prev => [...prev, { id: modelMessageId, role: MessageRole.MODEL, content: '' }]);
        let firstChunk = true;

        for await (const chunk of stream) {
            if (firstChunk) {
                playSound('receive');
                firstChunk = false;
            }
            if (stopGenerationRef.current) break;
            modelResponse += chunk.text;
            setMessages(prev => {
                const newMessages = [...prev];
                const msgIndex = newMessages.findIndex(m => m.id === modelMessageId);
                if (msgIndex !== -1) {
                    newMessages[msgIndex] = {
                        ...newMessages[msgIndex],
                        content: modelResponse,
                    };
                }
                return newMessages;
            });
        }
        
        if (!stopGenerationRef.current && modelResponse) {
            if (autoTTS) {
                const utterance = new SpeechSynthesisUtterance(modelResponse);
                utterance.rate = speechRate;
                utterance.lang = language;
                window.speechSynthesis.speak(utterance);
            }
            generateSuggestions(userInput, modelResponse);
        }

    } catch (error) {
        console.error("Error sending message:", error);
        const errorMessage: Message = {
            id: crypto.randomUUID(),
            role: MessageRole.MODEL,
            content: "Sorry, I encountered an error. Please try again."
        };
        setMessages(prev => [...prev, errorMessage]);
    } finally {
        setIsLoading(false);
    }
  }, [autoTTS, speechRate, language, t, handleReminder]);
  
  const handleStopGenerating = () => {
    stopGenerationRef.current = true;
    setIsLoading(false);
  }

  const handleFeedback = (messageId: string, feedback: 'liked' | 'disliked') => {
    setMessages(prev => prev.map(msg => msg.id === messageId ? { ...msg, feedback: msg.feedback === feedback ? null : feedback } : msg));
  };

  const handleReaction = (messageId: string, emoji: string) => {
    setMessages(prev => prev.map(msg => {
        if (msg.id === messageId) {
            const newReactions = { ...msg.reactions };
            newReactions[emoji] = (newReactions[emoji] || 0) + 1;
            return { ...msg, reactions: newReactions };
        }
        return msg;
    }));
  };

  // --- Settings Handlers ---
  const handleClearChat = () => {
    setMessages([]);
    setModalState({ type: 'none' });
  }
  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  const onToggleAutoTTS = () => setAutoTTS(prev => !prev);
  const changeFontSize = (direction: 'increase' | 'decrease') => {
    setFontSize(prev => {
        if (direction === 'increase' && prev < 18) return (prev + 2) as typeof fontSize;
        if (direction === 'decrease' && prev > 14) return (prev - 2) as typeof fontSize;
        return prev;
    });
  };
  const handleSystemInstructionChange = (newInstruction: string) => {
      setSystemInstruction(newInstruction);
      setMessages([]); // Restart chat
  }
  const handleExportChat = () => {
    const chatContent = messages.map(msg => `${msg.role.toUpperCase()}: ${msg.content}`).join('\n\n');
    const blob = new Blob([chatContent], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ethio-ai-chat-${new Date().toISOString()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
   const handleClearAllData = () => {
    localStorage.clear();
    setMessages([]);
    window.location.reload(); // Easiest way to reset everything
  };

  const handleSummarizeChat = async () => {
      if (messages.length < 2) return;
      setModalState({ type: 'summary', content: t('generatingSummary') });
      try {
        const chatHistory = messages
            .map(msg => `${msg.role === 'user' ? 'User' : 'AI'}: ${msg.content}`)
            .join('\n');
        
        const prompt = `Please provide a concise, bulleted summary of the following chat conversation:\n\n---\n${chatHistory}\n---`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt
        });

        setModalState({ type: 'summary', content: response.text });
      } catch (error) {
          console.error("Summarization error:", error);
          setModalState({ type: 'summary', content: t('summaryError') });
      }
  };

  const handleAiPersonaChange = (persona: string) => {
    // FIX: Type assertion to satisfy the state setter's expected type.
    setAiPersona(persona as 'helpful' | 'entertaining');
  };

  const filteredMessages = searchTerm
    ? messages.filter(msg => msg.content.toLowerCase().includes(searchTerm.toLowerCase()))
    : messages;

  const renderModal = () => {
      const { type, content } = modalState;
      const closeModal = () => setModalState({ type: 'none' });

      switch (type) {
          case 'clearChat':
              return (
                  <CustomModal isOpen={true} onClose={closeModal} title={t('clearChat')}>
                      <p>{t('clearChatConfirm')}</p>
                      <div className="mt-4 flex justify-end gap-2">
                          <button onClick={closeModal} className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200">Cancel</button>
                          <button onClick={handleClearChat} className="px-4 py-2 rounded-lg bg-red-600 text-white">Confirm</button>
                      </div>
                  </CustomModal>
              );
          case 'clearData':
              return (
                  <CustomModal isOpen={true} onClose={closeModal} title={t('clearAppData')}>
                      <p>{t('clearDataConfirm')}</p>
                      <div className="mt-4 flex justify-end gap-2">
                          <button onClick={closeModal} className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200">Cancel</button>
                          <button onClick={handleClearAllData} className="px-4 py-2 rounded-lg bg-red-600 text-white">Confirm</button>
                      </div>
                  </CustomModal>
              );
          case 'about':
                return (
                    <CustomModal isOpen={true} onClose={closeModal} title={t('aboutTitle')}>
                        <p className="whitespace-pre-wrap">{t('aboutContent')}</p>
                    </CustomModal>
                );
          case 'summary':
                return (
                    <CustomModal isOpen={true} onClose={closeModal} title={t('summaryTitle')}>
                         <div className="whitespace-pre-wrap max-h-96 overflow-y-auto">{content}</div>
                    </CustomModal>
                );
          default:
              return null;
      }
  }


  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-100 transition-colors duration-300">
      <Header 
        onClearChat={() => setModalState({ type: 'clearChat' })}
        onExportChat={handleExportChat}
        onClearAllData={() => setModalState({ type: 'clearData' })}
        toggleTheme={toggleTheme}
        currentTheme={theme}
        changeFontSize={changeFontSize}
        systemInstruction={systemInstruction}
        onSystemInstructionChange={handleSystemInstructionChange}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        autoTTS={autoTTS}
        onToggleAutoTTS={onToggleAutoTTS}
        speechRate={speechRate}
        onSpeechRateChange={setSpeechRate}
        onSummarizeChat={handleSummarizeChat}
        onShowAbout={() => setModalState({ type: 'about' })}
        aiPersona={aiPersona}
        // FIX: Replaced direct state setter with a handler to resolve type mismatch.
        onAiPersonaChange={handleAiPersonaChange}
      />
      <main className="flex flex-1 overflow-hidden">
        <aside className="w-1/4 min-w-[320px] p-4 hidden md:flex justify-center border-r border-rose-500/20">
            <Calendar />
        </aside>
        <section className="flex flex-col flex-1 bg-white/50 dark:bg-gray-800/30">
          <ChatWindow messages={filteredMessages} isLoading={isLoading} isInitializing={isInitializing} fontSize={fontSize} searchTerm={searchTerm} speechRate={speechRate} onFeedback={handleFeedback} onReaction={handleReaction} loadingMessage={loadingMessage} />
          <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} onStopGenerating={handleStopGenerating} suggestions={suggestions} />
        </section>
      </main>
      {renderModal()}
    </div>
  );
};

export default App;