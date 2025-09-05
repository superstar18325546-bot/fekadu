import React from 'react';

interface SuggestionChipsProps {
  suggestions: string[];
  onChipClick: (suggestion: string) => void;
}

export const SuggestionChips: React.FC<SuggestionChipsProps> = ({ suggestions, onChipClick }) => {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div className="px-4 pb-2 flex flex-wrap gap-2">
      {suggestions.map((suggestion, index) => (
        <button
          key={index}
          onClick={() => onChipClick(suggestion)}
          className="bg-gray-700/80 text-gray-200 text-sm px-3 py-1.5 rounded-full hover:bg-gray-600 transition-colors animate-fade-in"
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
};

// Add fade-in animation to tailwind config or a global css file if you have one.
// For simplicity here, we can rely on a potential global style or just have it without animation.
// A simple CSS animation could be added to index.html style block if needed:
// @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
// .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }