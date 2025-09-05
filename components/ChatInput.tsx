import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { Attachment } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { SuggestionChips } from './SuggestionChips';

interface ChatInputProps {
  onSendMessage: (message: string, file?: Attachment | null) => void;
  isLoading: boolean;
  onStopGenerating: () => void;
  suggestions: string[];
}

// FIX: Use 'any' type for SpeechRecognition to resolve TypeScript errors for the non-standard Web Speech API.
let recognition: any | null = null;
if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
    // FIX: Cast window to 'any' to access SpeechRecognition properties.
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
}


export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading, onStopGenerating, suggestions }) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [fileData, setFileData] = useState<Attachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { language, t } = useLanguage();

  useEffect(() => {
      if(recognition) {
          recognition.lang = language;
      }
  }, [language]);

  // FIX: Use 'any' for the event type as SpeechRecognitionEvent is not a standard type.
  const handleTranscript = useCallback((event: any) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript;
    }
    setInput(prev => prev ? `${prev} ${transcript}` : transcript);
  }, []);
  
  const handleRecognitionEnd = useCallback(() => {
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (!recognition) return;

    recognition.addEventListener('result', handleTranscript);
    recognition.addEventListener('end', handleRecognitionEnd);
    recognition.addEventListener('error', handleRecognitionEnd);

    return () => {
        recognition?.removeEventListener('result', handleTranscript);
        recognition?.removeEventListener('end', handleRecognitionEnd);
        recognition?.removeEventListener('error', handleRecognitionEnd);
    }
  }, [handleTranscript, handleRecognitionEnd]);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const sendMessage = (message: string, file: Attachment | null = fileData) => {
    if ((message.trim() || file) && !isLoading) {
      onSendMessage(message.trim(), file);
      setInput('');
      setFileData(null);
      setFilePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  const handleMicClick = () => {
    if (!recognition) return;
    if (isListening) {
        recognition.stop();
    } else {
        recognition.start();
        setIsListening(true);
    }
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setFileData({ data: base64String, mimeType: file.type });
        setFilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveFile = () => {
    setFileData(null);
    setFilePreview(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const handleChipClick = (suggestion: string) => {
    sendMessage(suggestion, null);
  }

  return (
    <div className="bg-gray-800/50 pt-2 border-t border-rose-500/30">
        <SuggestionChips suggestions={suggestions} onChipClick={handleChipClick} />
        <div className="p-4 pt-2">
            {filePreview && (
                <div className="relative inline-block mb-2">
                    <img src={filePreview} alt="upload preview" className="h-20 w-20 object-cover rounded-lg" />
                    <button 
                        onClick={handleRemoveFile} 
                        className="absolute top-0 right-0 -mt-2 -mr-2 bg-gray-900 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs shadow-lg"
                        aria-label="Remove image"
                    >
                        &times;
                    </button>
                </div>
            )}
          <form onSubmit={handleSubmit} className="flex items-center space-x-2 md:space-x-4">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*"
            />
            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="text-gray-400 hover:text-rose-400 h-12 w-12 flex-shrink-0 flex items-center justify-center disabled:opacity-50"
                aria-label={t('uploadFile')}
            >
                <i className="fas fa-paperclip text-xl"></i>
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('typeYourMessage')}
              disabled={isLoading}
              className="flex-1 bg-gray-700 border border-gray-600 rounded-full py-3 px-5 text-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all duration-300 disabled:opacity-50"
            />
            {recognition && (
                 <button
                    type="button"
                    onClick={handleMicClick}
                    disabled={isLoading}
                    className={`h-12 w-12 flex-shrink-0 rounded-full flex items-center justify-center transition-colors duration-300 disabled:opacity-50 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:text-rose-400'}`}
                    aria-label={isListening ? t('stopListening') : t('startListening')}
                >
                    <i className="fas fa-microphone text-xl"></i>
                </button>
            )}
            
            {isLoading ? (
                 <button
                  type="button"
                  onClick={onStopGenerating}
                  className="bg-yellow-600 text-white rounded-full h-12 w-12 flex-shrink-0 flex items-center justify-center hover:bg-yellow-700 transition-colors duration-300"
                  aria-label={t('stopGenerating')}
                >
                    <i className="fas fa-stop"></i>
                </button>
            ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && !fileData}
                  className="bg-rose-600 text-white rounded-full h-12 w-12 flex-shrink-0 flex items-center justify-center hover:bg-rose-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors duration-300"
                >
                    <i className="fas fa-paper-plane"></i>
                </button>
            )}
          </form>
        </div>
    </div>
  );
};