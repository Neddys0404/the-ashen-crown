export interface QuestObjective {
  id: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  objectives: QuestObjective[];
  chapter: number;
  active: boolean;
  completed: boolean;
  rewards?: {
    experience?: number;
    items?: string[];
    gold?: number;
  };
}
