import { GoogleGenAI, Chat } from "@google/genai";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

export const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const DEFAULT_SYSTEM_INSTRUCTION = 'You are Ethio AI, a friendly and helpful assistant. Your responses should be informative and concise.';

export function createChat(systemInstruction: string = DEFAULT_SYSTEM_INSTRUCTION): Chat {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: systemInstruction,
        },
    });
}