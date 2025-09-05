export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
}

export interface Attachment {
  data: string; // base64 string
  mimeType: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  attachment?: Attachment;
  feedback?: 'liked' | 'disliked' | null;
  reactions?: { [emoji: string]: number };
}
