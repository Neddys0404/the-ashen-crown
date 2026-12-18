import { NPCDialogue } from '../../entities/NPC';

export const chapter1Dialogues: { [key: string]: NPCDialogue } = {
  'villager_greeting': {
    id: 'villager_greeting',
    text: 'Welcome to the Turnip Fields, Kael. Another day, another harvest for the King\'s granaries.',
    nextDialogueId: 'villager_taxes'
  },
  
  'villager_taxes': {
    id: 'villager_taxes',
    text: 'The tax collector came yesterday. Took half our meager crops. What will we do?',
    choices: [
      {
        text: 'Have you tried speaking with the royal officials?',
        nextDialogueId: 'villager_officials'
      },
      {
        text: 'I need to find work. Any leads?',
        nextDialogueId: 'villager_work'
      },
      {
        text: 'I\'ll figure something out.',
        nextDialogueId: undefined
      }
    ]
  },
  
  'villager_officials': {
    id: 'villager_officials',
    text: 'They don\'t listen to us. We\'re just dirt farmers. The Order of the Hollow Crown controls everything now.',
    nextDialogueId: undefined
  },
  
  'villager_work': {
    id: 'villager_work',
    text: 'Check the nearby farms. Old Man Henrik needs help with his fields. He pays in food, at least.',
    nextDialogueId: undefined
  },
  
  'elderly_woman_mark': {
    id: 'elderly_woman_mark',
    text: 'You... that mark on your neck. I\'ve seen it before, long ago. The Spiral of Endings...',
    choices: [
      {
        text: 'What mark? What is this?',
        nextDialogueId: 'elderly_woman_spiral'
      },
      {
        text: 'I don\'t know what you\'re talking about.',
        nextDialogueId: 'elderly_woman_dismiss'
      }
    ]
  },
  
  'elderly_woman_spiral': {
    id: 'elderly_woman_spiral',
    text: 'It appears when the old magic stirs. Be careful, child. The Order hunts those who bear it. They fear what it represents.',
    nextDialogueId: undefined
  },
  
  'elderly_woman_dismiss': {
    id: 'elderly_woman_dismiss',
    text: 'No matter. Keep it hidden. Forget what you heard. For your own sake.',
    nextDialogueId: undefined
  },
  
  'tax_collector_greeting': {
    id: 'tax_collector_greeting',
    text: 'Move along, peasant. The King\'s business cannot be delayed by idle chatter.',
    nextDialogueId: undefined
  },
  
  'high_priest_conversation': {
    id: 'high_priest_conversation',
    text: 'The blood of the Old Ones flows through them. We must cull the weakness before it threatens the divine order.',
    nextDialogueId: undefined
  }
};
