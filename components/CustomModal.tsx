import React from 'react';

interface CustomModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    footerButtons?: React.ReactNode;
}

export const CustomModal: React.FC<CustomModalProps> = ({ isOpen, onClose, title, children, footerButtons }) => {
    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
        >
            <div 
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md m-4 transform transition-all"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 id="modal-title" className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                        {title}
                    </h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-rose-500 dark:hover:text-rose-400" aria-label="Close modal">
                        <i className="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div className="p-6 text-gray-700 dark:text-gray-300">
                    {children}
                </div>
                {footerButtons && (
                    <div className="flex justify-end p-4 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700 rounded-b-2xl">
                        {footerButtons}
                    </div>
                )}
            </div>
        </div>
    );
};
