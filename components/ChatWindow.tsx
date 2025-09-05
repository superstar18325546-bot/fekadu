import React, { useEffect, useRef, useState } from 'react';
import type { Message } from '../types';
import { MessageRole } from '../types';
import { MessageBubble } from './MessageBubble';
import { useLanguage } from '../contexts/LanguageContext';

interface ChatWindowProps {
  messages: Message[];
  isLoading: boolean;
  isInitializing: boolean;
  fontSize: number;
  searchTerm: string;
  speechRate: number;
  onFeedback: (messageId: string, feedback: 'liked' | 'disliked') => void;
  onReaction: (messageId: string, emoji: string) => void;
  loadingMessage: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = (props) => {
  const { messages, isLoading, isInitializing, fontSize, searchTerm, speechRate, onFeedback, onReaction, loadingMessage } = props;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement) return;

    // Check if user is scrolled to the bottom before a new message is added
    const isAtBottom = scrollElement.scrollHeight - scrollElement.scrollTop <= scrollElement.clientHeight + 10;
    
    if (!isUserScrolledUp || isAtBottom) {
      scrollElement.scrollTop = scrollElement.scrollHeight;
    }
  }, [messages, isLoading, isUserScrolledUp]);

  const handleScroll = () => {
      const scrollElement = scrollRef.current;
      if (!scrollElement) return;
      const isScrolledToBottom = scrollElement.scrollHeight - scrollElement.scrollTop <= scrollElement.clientHeight + 10;
      setIsUserScrolledUp(!isScrolledToBottom);
  }

  const fontSizeClasses: { [key: number]: string } = {
    14: 'text-sm',
    16: 'text-base',
    18: 'text-lg',
  };

  return (
    <div ref={scrollRef} onScroll={handleScroll} className={`flex-1 p-6 space-y-6 overflow-y-auto ${fontSizeClasses[fontSize] || 'text-base'}`}>
      {isInitializing ? (
        <div className="flex justify-center items-center h-full">
            <div className="text-center text-gray-500 dark:text-gray-400">
                <span className="text-5xl mb-4 block animate-pulse">🫀</span>
                <p className="text-xl">{t('personalizing')}</p>
            </div>
        </div>
      ) : messages.length === 0 && !isLoading ? (
        <div className="flex justify-center items-center h-full">
            <div className="text-center text-gray-500 dark:text-gray-400">
                <span className="text-5xl mb-4 block">🫀</span>
                <p className="text-xl">{t('welcomeMessage')}</p>
                <p>{t('welcomeSubMessage')}</p>
            </div>
        </div>
      ) : (
        messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} searchTerm={searchTerm} speechRate={speechRate} onFeedback={onFeedback} onReaction={onReaction} />
        ))
      )}
      {isLoading && (
        <MessageBubble message={{ id: 'loading', role: MessageRole.MODEL, content: loadingMessage }} isLoading={true} searchTerm={searchTerm} speechRate={speechRate} onFeedback={() => {}} onReaction={() => {}} />
      )}
    </div>
  );
};
