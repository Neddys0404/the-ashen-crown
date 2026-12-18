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

export class QuestSystem {
  private static instance: QuestSystem;
  private quests: Map<string, Quest> = new Map();
  private activeQuests: string[] = [];
  private onQuestUpdate: ((quest: Quest) => void) | null = null;
  
  private constructor() {}
  
  public static getInstance(): QuestSystem {
    if (!QuestSystem.instance) {
      QuestSystem.instance = new QuestSystem();
    }
    return QuestSystem.instance;
  }
  
  public addQuest(quest: Quest): void {
    this.quests.set(quest.id, quest);
    quest.active = true;
    this.activeQuests.push(quest.id);
    
    if (this.onQuestUpdate) {
      this.onQuestUpdate(quest);
    }
  }
  
  public completeQuest(questId: string): void {
    const quest = this.quests.get(questId);
    if (!quest) return;
    
    quest.completed = true;
    quest.active = false;
    
    const index = this.activeQuests.indexOf(questId);
    if (index > -1) {
      this.activeQuests.splice(index, 1);
    }
    
    if (this.onQuestUpdate) {
      this.onQuestUpdate(quest);
    }
  }
  
  public updateObjective(questId: string, objectiveId: string, amount: number = 1): void {
    const quest = this.quests.get(questId);
    if (!quest) return;
    
    const objective = quest.objectives.find(o => o.id === objectiveId);
    if (!objective) return;
    
    objective.current = Math.min(objective.target, objective.current + amount);
    
    if (objective.current >= objective.target) {
      objective.completed = true;
      
      // Check if all objectives are complete
      const allComplete = quest.objectives.every(o => o.completed);
      if (allComplete) {
        this.completeQuest(questId);
      }
    }
    
    if (this.onQuestUpdate) {
      this.onQuestUpdate(quest);
    }
  }
  
  public getQuest(questId: string): Quest | null {
    return this.quests.get(questId) || null;
  }
  
  public getActiveQuests(): Quest[] {
    return this.activeQuests.map(id => this.quests.get(id)!).filter(q => q);
  }
  
  public setQuestUpdateCallback(callback: (quest: Quest) => void): void {
    this.onQuestUpdate = callback;
  }
  
  public save(): any {
    return {
      quests: Array.from(this.quests.entries()),
      activeQuests: this.activeQuests
    };
  }
  
  public load(data: any): void {
    if (data.quests) {
      this.quests = new Map(data.quests);
    }
    if (data.activeQuests) {
      this.activeQuests = data.activeQuests;
    }
  }
}
