import React, { useEffect, useRef, useState } from 'react';
import type { Message, Attachment } from '../types';
import { MessageRole } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

// FIX: Cast window to any to access browser-specific APIs from CDNs
declare const marked: any;
declare const DOMPurify: any;
declare const Prism: any;

interface MessageBubbleProps {
  message: Message;
  isLoading?: boolean;
  searchTerm?: string;
  speechRate: number;
  onFeedback: (messageId: string, feedback: 'liked' | 'disliked') => void;
  onReaction: (messageId: string, emoji: string) => void;
}

const TypingIndicator: React.FC<{ message: string }> = ({ message }) => (
    <div className="flex items-center space-x-2 p-2 text-gray-300">
        <div className="w-2 h-2 bg-rose-300 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div className="w-2 h-2 bg-rose-300 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        <div className="w-2 h-2 bg-rose-300 rounded-full animate-bounce"></div>
        <span className="text-sm italic">{message}</span>
    </div>
);

const REACTION_EMOJIS = ['❤️', '😂', '👍', '👎', '🎉', '🤔'];

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isLoading = false, searchTerm = '', speechRate, onFeedback, onReaction }) => {
  const isUser = message.role === MessageRole.USER;
  const isModel = message.role === MessageRole.MODEL;
  const contentRef = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const { language, t } = useLanguage();

  const copyToClipboard = (text: string, showFeedback = true) => {
    navigator.clipboard.writeText(text).then(() => {
      if (showFeedback) {
        setCopyStatus('copied');
        setTimeout(() => setCopyStatus('idle'), 2000);
      }
    });
  };
  
  const downloadDataUrl = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAttachment = (attachment: Attachment) => {
    const dataUrl = `data:${attachment.mimeType};base64,${attachment.data}`;
    const fileExtension = attachment.mimeType.split('/')[1] || 'file';
    const filename = `download-${Date.now()}.${fileExtension}`;
    downloadDataUrl(dataUrl, filename);
  };

  const handleDownloadCode = (code: string, language: string) => {
    const extensionMap: Record<string, string> = {
        javascript: '.js', python: '.py', typescript: '.ts', html: '.html',
        css: '.css', json: '.json', shell: '.sh', markdown: '.md', java: '.java',
        c: '.c', cpp: '.cpp'
    };
    const extension = extensionMap[language] || '.txt';
    const filename = `code-snippet${extension}`;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, filename);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (contentRef.current && isModel && message.content && !isLoading) {
        Prism.highlightAllUnder(contentRef.current);

        const pres = contentRef.current.querySelectorAll('pre');
        pres.forEach(pre => {
            if (pre.querySelector('.code-buttons')) return;

            const language = Array.from(pre.classList).find(cls => cls.startsWith('language-'))?.replace('language-', '') || '';
            const code = pre.querySelector('code')?.innerText || '';

            const container = document.createElement('div');
            container.className = 'code-buttons absolute top-2 right-2 flex gap-2 transition-opacity opacity-0 group-hover:opacity-100';

            const copyButton = document.createElement('button');
            copyButton.title = t('copy');
            copyButton.className = 'bg-gray-600 hover:bg-gray-500 text-white text-xs rounded px-2 py-1 flex items-center justify-center';
            copyButton.innerHTML = '<i class="fas fa-copy"></i>';
            copyButton.onclick = () => {
                copyToClipboard(code, false);
                copyButton.innerHTML = `<i class="fas fa-check text-green-400"></i>`;
                setTimeout(() => { copyButton.innerHTML = '<i class="fas fa-copy"></i>'; }, 2000);
            };

            const downloadButton = document.createElement('button');
            downloadButton.title = t('download');
            downloadButton.className = 'bg-gray-600 hover:bg-gray-500 text-white text-xs rounded px-2 py-1 flex items-center justify-center';
            downloadButton.innerHTML = '<i class="fas fa-download"></i>';
            downloadButton.onclick = () => handleDownloadCode(code, language);

            container.appendChild(copyButton);
            container.appendChild(downloadButton);
            pre.classList.add('group', 'relative');
            pre.appendChild(container);
        });
    }
  }, [message.content, isModel, t, isLoading]);


  const bubbleClass = isUser
    ? 'bg-rose-600 rounded-br-none'
    : 'bg-gray-700 rounded-bl-none prose prose-invert prose-sm max-w-full';

  const containerClass = isUser ? 'justify-end' : 'justify-start';

  const handleSpeak = () => {
      if ('speechSynthesis' in window && message.content) {
          window.speechSynthesis.cancel(); // Stop any previous speech
          const utterance = new SpeechSynthesisUtterance(message.content);
          utterance.lang = language;
          utterance.rate = speechRate;
          window.speechSynthesis.speak(utterance);
      }
  };

  const getHighlightedContent = (content: string, term: string) => {
    if (!term.trim()) {
      return <p className="whitespace-pre-wrap">{content}</p>;
    }
    const parts = content.split(new RegExp(`(${term})`, 'gi'));
    return (
      <p className="whitespace-pre-wrap">
        {parts.map((part, index) =>
          part.toLowerCase() === term.toLowerCase() ? (
            <mark key={index} className="bg-yellow-400 text-black px-1 rounded">{part}</mark>
          ) : (
            part
          )
        )}
      </p>
    );
  };

  const renderModelContent = () => {
    if (typeof marked === 'undefined' || typeof DOMPurify === 'undefined') {
        return <p className="whitespace-pre-wrap">{message.content}</p>;
    }
    const rawMarkup = marked.parse(message.content);
    const sanitizedMarkup = DOMPurify.sanitize(rawMarkup);
    return <div dangerouslySetInnerHTML={{ __html: sanitizedMarkup }} />;
  };

  const renderAttachment = () => {
    if (!message.attachment) return null;
    const { data, mimeType } = message.attachment;
    const src = `data:${mimeType};base64,${data}`;

    const isImage = mimeType.startsWith('image/');
    const isVideo = mimeType.startsWith('video/');

    return (
        <div className="mb-2 relative group/media max-w-xs">
            {isImage && <img src={src} alt="attachment" className="rounded-lg max-h-64 object-contain" />}
            {isVideo && <video src={src} controls className="rounded-lg max-h-64" />}
            <button
                onClick={() => handleDownloadAttachment(message.attachment!)}
                className="absolute top-2 right-2 bg-black/60 text-white rounded-full h-8 w-8 flex items-center justify-center opacity-0 group-hover/media:opacity-100 transition-opacity backdrop-blur-sm"
                aria-label={t('download')}
                title={t('download')}
            >
                <i className="fas fa-download"></i>
            </button>
        </div>
    );
  };

  const handleReactionClick = (emoji: string) => {
    onReaction(message.id, emoji);
    setShowReactionPicker(false);
  }

  const renderReactions = () => {
    if (!message.reactions || Object.keys(message.reactions).length === 0) return null;
    return (
        <div className="flex gap-1 mt-1.5 -ml-1">
            {Object.entries(message.reactions).map(([emoji, count]) => (
                <button
                    key={emoji}
                    onClick={() => handleReactionClick(emoji)}
                    className="bg-gray-600/50 text-white text-xs rounded-full px-2 py-0.5 flex items-center gap-1 border border-rose-500/50 hover:bg-gray-500/50"
                >
                    <span>{emoji}</span>
                    <span>{count}</span>
                </button>
            ))}
        </div>
    )
  }

  return (
    <div className={`flex items-end gap-2 ${containerClass} group`}>
      {isModel && (
          <div className="flex-shrink-0 self-start">
              <span className="text-3xl text-rose-400">🫀</span>
          </div>
      )}

      <div className="flex flex-col w-full max-w-xl lg:max-w-3xl">
          <div className={`px-5 py-3 rounded-2xl text-white shadow-md ${bubbleClass}`}>
            {isLoading ? <TypingIndicator message={message.content} /> : (
              <div ref={contentRef} className="flex flex-col">
                {renderAttachment()}
                {message.content && (isModel ? renderModelContent() : getHighlightedContent(message.content, searchTerm))}
              </div>
            )}
          </div>
          {renderReactions()}
          
          {isModel && !isLoading && message.content && (
             <div className="relative">
                 {showReactionPicker && (
                    <div className="absolute -bottom-1 left-0 mt-2 flex gap-1 bg-gray-900 p-1 rounded-full border border-gray-700 shadow-lg">
                        {REACTION_EMOJIS.map(emoji => (
                            <button key={emoji} onClick={() => handleReactionClick(emoji)} className="text-xl p-1 rounded-full hover:bg-gray-700 transition-transform transform hover:scale-125">
                                {emoji}
                            </button>
                        ))}
                    </div>
                 )}
                <div className="flex items-center space-x-2 h-8 transition-opacity opacity-0 group-hover:opacity-100 mt-1">
                    <button onClick={() => onFeedback(message.id, 'liked')} title={t('like')} className={`p-1 rounded-full ${message.feedback === 'liked' ? 'text-green-400' : 'text-gray-400 hover:text-green-400'}`}>
                        <i className="fas fa-thumbs-up"></i>
                    </button>
                    <button onClick={() => onFeedback(message.id, 'disliked')} title={t('dislike')} className={`p-1 rounded-full ${message.feedback === 'disliked' ? 'text-red-400' : 'text-gray-400 hover:text-red-400'}`}>
                        <i className="fas fa-thumbs-down"></i>
                    </button>
                    <button onClick={() => setShowReactionPicker(!showReactionPicker)} title={t('addReaction')} className="text-gray-400 hover:text-yellow-400 p-1 rounded-full">
                        <i className="fas fa-smile"></i>
                    </button>
                    <button onClick={() => copyToClipboard(message.content)} title={t('copy')} className="text-gray-400 hover:text-rose-400 p-1 rounded-full">
                         {copyStatus === 'copied' ? <i className="fas fa-check text-green-400"></i> : <i className="fas fa-copy"></i>}
                    </button>
                    <button onClick={handleSpeak} title={t('readAloud')} className="text-gray-400 hover:text-rose-400 p-1 rounded-full">
                        <i className="fas fa-volume-up"></i>
                    </button>
                </div>
             </div>
          )}
      </div>
    </div>
  );
};
