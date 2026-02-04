
export enum AppTab {
  READER = 'reader',
  CHARACTERS = 'characters',
  AI_STUDY = 'ai_study',
  NOTEBOOK = 'notebook'
}

export interface Language {
  code: string;
  name: string;
  flag: string;
}

export interface BibleBook {
  name: string;
  chapters: number;
  testament: 'Ancien' | 'Nouveau';
}

export interface Character {
  name: string;
  role: string;
  description: string;
  references: string;
  category: string;
  imageUrl?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  type: 'note' | 'verse' | 'study';
  date: Date;
}
