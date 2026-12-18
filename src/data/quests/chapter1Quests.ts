import { Quest } from '../../systems/quests/QuestSystem';

export const chapter1Quests: Quest[] = [
  {
    id: 'chapter1_a_day_in_the_dirt',
    title: 'A Day in the Dirt',
    description: 'Complete basic farm activities and speak with villagers to understand the harsh reality of life in the Turnip Fields.',
    objectives: [
      {
        id: 'talk_to_villagers',
        description: 'Speak with villagers',
        current: 0,
        target: 3,
        completed: false
      },
      {
        id: 'complete_farm_work',
        description: 'Help with farm work',
        current: 0,
        target: 1,
        completed: false
      }
    ],
    chapter: 1,
    active: false,
    completed: false
  },
  
  {
    id: 'chapter1_the_kings_due',
    title: 'The King\'s Due',
    description: 'Witness the tax collector demanding additional payment from struggling families.',
    objectives: [
      {
        id: 'observe_tax_collection',
        description: 'Observe the tax collector',
        current: 0,
        target: 1,
        completed: false
      }
    ],
    chapter: 1,
    active: false,
    completed: false,
    rewards: {
      experience: 50
    }
  },
  
  {
    id: 'chapter1_those_taken_at_night',
    title: 'Those Taken at Night',
    description: 'Investigate the disappearance of villagers taken by silver-masked men.',
    objectives: [
      {
        id: 'find_clues',
        description: 'Search for clues about the missing villagers',
        current: 0,
        target: 3,
        completed: false
      },
      {
        id: 'talk_to_witnesses',
        description: 'Speak with frightened witnesses',
        current: 0,
        target: 2,
        completed: false
      }
    ],
    chapter: 1,
    active: false,
    completed: false,
    rewards: {
      experience: 100
    }
  },
  
  {
    id: 'chapter1_the_mark_of_the_unseen',
    title: 'The Mark of the Unseen',
    description: 'Discover the serpent-shaped brand on your neck and learn of its significance.',
    objectives: [
      {
        id: 'discover_mark',
        description: 'Examine the mark on your neck',
        current: 0,
        target: 1,
        completed: false
      },
      {
        id: 'seek_elderly_woman',
        description: 'Find the elderly woman who recognizes the mark',
        current: 0,
        target: 1,
        completed: false
      }
    ],
    chapter: 1,
    active: false,
    completed: false,
    rewards: {
      experience: 150
    }
  },
  
  {
    id: 'chapter1_whispers_of_the_crown',
    title: 'Whispers of the Crown',
    description: 'Sneak toward a guarded building and overhear a conversation between the tax collector and the high priest.',
    objectives: [
      {
        id: 'approach_building',
        description: 'Get close to the guarded building',
        current: 0,
        target: 1,
        completed: false
      },
      {
        id: 'overhear_conversation',
        description: 'Listen to the conversation',
        current: 0,
        target: 1,
        completed: false
      }
    ],
    chapter: 1,
    active: false,
    completed: false,
    rewards: {
      experience: 200
    }
  },
  
  {
    id: 'chapter1_flight_into_blackthorn',
    title: 'Flight into Blackthorn',
    description: 'Escape the village while avoiding royal patrols and silver-masked Inquisitors.',
    objectives: [
      {
        id: 'escape_village',
        description: 'Reach the edge of the village',
        current: 0,
        target: 1,
        completed: false
      },
      {
        id: 'avoid_patrols',
        description: 'Avoid detection by royal patrols',
        current: 0,
        target: 1,
        completed: false
      },
      {
        id: 'reach_woods',
        description: 'Enter Blackthorn Woods',
        current: 0,
        target: 1,
        completed: false
      }
    ],
    chapter: 1,
    active: false,
    completed: false,
    rewards: {
      experience: 250
    }
  }
];
