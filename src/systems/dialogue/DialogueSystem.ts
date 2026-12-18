import { NPCDialogue, DialogueChoice } from '../../entities/NPC';

export class DialogueSystem {
  private static instance: DialogueSystem;
  private currentDialogue: NPCDialogue | null = null;
  private dialogueBox: HTMLElement | null = null;
  private onDialogueComplete: (() => void) | null = null;
  
  private constructor() {
    this.createDialogueUI();
  }
  
  public static getInstance(): DialogueSystem {
    if (!DialogueSystem.instance) {
      DialogueSystem.instance = new DialogueSystem();
    }
    return DialogueSystem.instance;
  }
  
  private createDialogueUI(): void {
    // Create dialogue box overlay
    this.dialogueBox = document.createElement('div');
    this.dialogueBox.id = 'dialogue-box';
    this.dialogueBox.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      width: 80%;
      max-width: 800px;
      background: rgba(20, 15, 10, 0.95);
      border: 3px solid #8b7355;
      border-radius: 8px;
      padding: 20px;
      display: none;
      z-index: 1000;
      font-family: 'Courier New', monospace;
      color: #e8dcc8;
    `;
    
    document.body.appendChild(this.dialogueBox);
    
    // Add click handler for advancing dialogue
    this.dialogueBox.addEventListener('click', () => this.advanceDialogue());
  }
  
  public startDialogue(dialogue: NPCDialogue, onComplete?: () => void): void {
    this.currentDialogue = dialogue;
    this.onDialogueComplete = onComplete || null;
    
    if (this.dialogueBox) {
      this.dialogueBox.style.display = 'block';
      this.displayDialogueText();
    }
  }
  
  private displayDialogueText(): void {
    if (!this.currentDialogue || !this.dialogueBox) return;
    
    let html = `<div style="margin-bottom: 15px; line-height: 1.6;">${this.currentDialogue.text}</div>`;
    
    if (this.currentDialogue.choices && this.currentDialogue.choices.length > 0) {
      html += '<div style="display: flex; flex-direction: column; gap: 8px;">';
      this.currentDialogue.choices.forEach((choice: DialogueChoice, index: number) => {
        if (!choice.condition || choice.condition()) {
          html += `<button class="dialogue-choice" data-index="${index}" style="
            background: #3d2f1f;
            border: 2px solid #8b7355;
            color: #e8dcc8;
            padding: 10px;
            cursor: pointer;
            text-align: left;
            font-family: 'Courier New', monospace;
            transition: all 0.2s;
          ">${choice.text}</button>`;
        }
      });
      html += '</div>';
    } else {
      html += '<div style="text-align: right; color: #8b7355; font-size: 12px;">Click to continue...</div>';
    }
    
    this.dialogueBox.innerHTML = html;
    
    // Add event listeners to choice buttons
    const choiceButtons = this.dialogueBox.querySelectorAll('.dialogue-choice');
    choiceButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        const index = parseInt((e.target as HTMLElement).getAttribute('data-index') || '0');
        this.selectChoice(index);
      });
      
      button.addEventListener('mouseenter', () => {
        (button as HTMLElement).style.background = '#5a4a3a';
      });
      
      button.addEventListener('mouseleave', () => {
        (button as HTMLElement).style.background = '#3d2f1f';
      });
    });
  }
  
  private advanceDialogue(): void {
    if (!this.currentDialogue) return;
    
    if (this.currentDialogue.choices && this.currentDialogue.choices.length > 0) {
      return; // Wait for choice selection
    }
    
    if (this.currentDialogue.nextDialogueId) {
      // Load next dialogue (would need dialogue manager to fetch it)
      this.endDialogue();
    } else {
      this.endDialogue();
    }
  }
  
  private selectChoice(index: number): void {
    if (!this.currentDialogue || !this.currentDialogue.choices) return;
    
    const choice = this.currentDialogue.choices[index];
    if (!choice) return;
    
    if (choice.action) {
      choice.action();
    }
    
    if (choice.nextDialogueId) {
      // Load next dialogue
      this.endDialogue();
    } else {
      this.endDialogue();
    }
  }
  
  private endDialogue(): void {
    this.currentDialogue = null;
    if (this.dialogueBox) {
      this.dialogueBox.style.display = 'none';
    }
    
    if (this.onDialogueComplete) {
      this.onDialogueComplete();
      this.onDialogueComplete = null;
    }
  }
  
  public isActive(): boolean {
    return this.currentDialogue !== null;
  }
}
