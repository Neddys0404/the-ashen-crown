export interface NPCDialogue {
  id: string;
  text: string;
  choices?: DialogueChoice[];
  nextDialogueId?: string;
  questId?: string;
  questAction?: 'start' | 'complete' | 'update';
}

export interface DialogueChoice {
  text: string;
  nextDialogueId?: string;
  condition?: () => boolean;
  action?: () => void;
}

export interface NPCConfig {
  id: string;
  name: string;
  dialogues: { [key: string]: NPCDialogue };
  defaultDialogueId: string;
  portrait?: string;
  interactive: boolean;
}
