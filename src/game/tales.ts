import type { Run } from '../systems/persistence/SaveSystem';
type Fork = [reply: string, answer: string, epilogue: string];
export type Tale = {
  title: string;
  speaker: string;
  skin: number;
  request: string;
  lead: [name: string, art: string, line: string];
  evidence: [name: string, art: string, line: string];
  dilemma: string;
  choices: [Fork, Fork];
};
// A commission, two discoveries and a return conversation. The answer
// changes the reward, follow-up conversation and closing chronicle.
export const tales: Tale[] = [
  {
    title: 'The Last Seed Potato',
    speaker: 'Gardener Bea',
    skin: 5,
    request:
      'The collector took the seed sacks. I hid one under the mill stairs. Fetch it before the rats learn what I’ve done.',
    lead: [
      'Flour sack',
      'p25',
      'A new label covers the miller’s mark. “For the widow at South Croft.” Inside are stones, each wrapped in a page from a hymn book.',
    ],
    evidence: [
      'South Croft garden',
      'p24',
      'Six green stems push through the dirt. Beneath the scarecrow you find the rest of Bea’s seed and a note promising half a crop.',
    ],
    dilemma:
      'I counted on that seed. The widow counted on it too. If we divide it now a late frost could leave both of us hungry. Who gets the sack?',
    choices: [
      [
        'Plant a common field',
        'Then we’ll take turns watching the frost. You can have my first shift.',
        'Bea and the widow share a harvest.',
      ],
      [
        'Return it to Bea',
        'I’ll keep it dry. When the time comes, I’ll do the planting myself.',
        'Bea saves enough seed for the village.',
      ],
    ],
  },
  {
    title: 'The Dog at the Ford',
    speaker: 'Kennel master Merrin',
    skin: 23,
    request:
      'My old hound slipped his collar in Hartfen. He’s blind on the left. Approach from the right and whistle twice.',
    lead: [
      'Chewed lead',
      'p4',
      'The leather has been gnawed through from inside. There is no blood. A line of enormous pawprints leads back to Blackthorn.',
    ],
    evidence: [
      'Den beneath a stump',
      'p5',
      'A wet nose finds your hand. Behind the hound three orphaned wolf cubs nuzzle his belly, squeaking indignantly.',
    ],
    dilemma:
      'He’s all I have left of my father. But I know what the poachers do to cubs. What would you have me do?',
    choices: [
      [
        'Move the kennel to the den',
        'I’ve slept in worse places. He can teach me how to howl.',
        'Merrin’s first wolf patrol keeps the ford safe.',
      ],
      [
        'Bring the whole litter home',
        'Four mouths. Four places by the fire. I’ll make room.',
        'Four tails wag at the lodge door.',
      ],
    ],
  },
  {
    title: 'The Unfinished Hymn',
    speaker: 'Cantor Evi',
    skin: 11,
    request:
      'My wife lost her voice during the first taking. She wrote me a tune on birch bark. The wind took it up to Copperleaf.',
    lead: [
      'Birch stave',
      'p29',
      'The notes are tiny scratches. You hum them and an answering phrase comes floating down the hill from the old chapel.',
    ],
    evidence: [
      'Cracked chapel stone',
      'p10',
      'The stone carries the last bar as a vibration. Lay a palm on it and the music climbs the bones of your arm.',
    ],
    dilemma:
      'I can teach it to the choir, or carve it where anyone without a voice can feel it. Which would she have wanted?',
    choices: [
      [
        'Carve the chapel rail',
        'I’ll start at the height of a child’s hand.',
        'The chapel sings under a hundred fingertips.',
      ],
      [
        'Teach the choir',
        'I will leave her part open. There is music in a rest.',
        'Copperleaf sings the hymn each autumn.',
      ],
    ],
  },
  {
    title: 'The Spare Minute',
    speaker: 'Watchmaker Bex',
    skin: 8,
    request:
      'An apprentice hid sixty seconds in a spring and walked out of Spindle without them. Find it before the foreman does.',
    lead: [
      'Coiled spring',
      'p19',
      'The second you pick it up, all the hammers hang in the air. One worker keeps moving. He is writing a letter.',
    ],
    evidence: [
      'Unsent letter',
      'p29',
      '“My girl, the minute between the whistle and the first hammer is yours. I’ll meet you there every day.”',
    ],
    dilemma:
      'We could give the minute back to the line or let him keep it. I can make the numbers say either.',
    choices: [
      [
        'Share it with the line',
        'A minute of silence on every shift. Even the foreman might enjoy it.',
        'The workers win their first paid rest.',
      ],
      [
        'Hide it in his watch',
        'Give him this. No winding needed.',
        'A father writes a letter every morning.',
      ],
    ],
  },
  {
    title: 'A Boat of Leaves',
    speaker: 'Boatwright Ila',
    skin: 3,
    request:
      'A child sends a folded boat through the Hanging Gardens every morning. Today it came down full of ash. Find the launch.',
    lead: [
      'Leaf landing',
      'l7',
      'There are dozens of boats here. Each bears the same drawing of a red bird. The newest has a broken wing.',
    ],
    evidence: [
      'Rain-soaked nest',
      'p4',
      'A red fledgling huddles in the burnt twigs. It clambers onto your wrist, glaring up at you with one yellow eye.',
    ],
    dilemma: 'It will fly again. The question is where. There’s food at the docks and a whole flock upriver.',
    choices: [
      [
        'Take it to the flock',
        'Come on, little captain. You get the best seat in the boat.',
        'Red wings return to the high canopy.',
      ],
      [
        'Build a nest on the docks',
        'I have a spare mast and a very old hat.',
        'Ila’s red pilot rides the riverboats.',
      ],
    ],
  },
  {
    title: 'The Water Thief',
    speaker: 'Well keeper Om',
    skin: 10,
    request:
      'Three jars disappear every night. Nobody comes through the gate. Look down the dry bed at Saltpan.',
    lead: [
      'Clay pipe',
      'p27',
      'A pipe carries water from the cistern to a patch of sand. Tiny tracks fan out from the wet ground.',
    ],
    evidence: [
      'Night garden',
      'l9',
      'A hundred cactus seedlings shine in the shade of a rock. The gatekeeper has been watering them with a hollow reed.',
    ],
    dilemma: 'When I was a boy the dunes were green. When I was a boy there were twice as many wells.',
    choices: [
      [
        'Give the garden a ration',
        'I’ll put my own name on the tally. Three jars, every night.',
        'A belt of cactus holds back the dunes.',
      ],
      [
        'Move it beside the well',
        'A courtyard will have to do. Help me find a handcart.',
        'Travellers rest in a new thorn garden.',
      ],
    ],
  },
  {
    title: 'Weather for Tomorrow',
    speaker: 'Bell keeper Uma',
    skin: 5,
    request:
      'We lost the brass tongue that warns us of avalanches. A magpie flew away with it towards Whiteout.',
    lead: [
      'Glittering cache',
      'l11',
      'The nest holds a thimble, a wedding ring and a fork. A single brass shaving shines at the mouth of a tunnel.',
    ],
    evidence: [
      'Abandoned snow hut',
      'p12',
      'A trapped traveller used the bell tongue to dig himself out. On the wall he has written the date of every avalanche.',
    ],
    dilemma:
      'The dates fall on every seventh day, just after the quarry blasts. We can make a noise too. What sort?',
    choices: [
      [
        'Read the dates in public',
        'I’ll ring once for each day. Let them count.',
        'The quarry changes its blasting schedule.',
      ],
      [
        'Hang a second warning bell',
        'One in the pass and one here. Fetch me the longest rope you can find.',
        'Two bells guard the mountain road.',
      ],
    ],
  },
  {
    title: 'An Ember for Home',
    speaker: 'Kiln tender Sol',
    skin: 9,
    request:
      'My family kept a coal alight for nine generations. I saw its blue heart in the Caldera. Bring me a pinch of the ash.',
    lead: [
      'Blue kiln',
      'p18',
      'The coal catches in the fold of your glove. It burns cold. Around it, dozens of smaller flames strain towards your hand.',
    ],
    evidence: [
      'Cooling trough',
      'p6',
      'A drop of water splits the coal cleanly in two. One half smells of baking bread. The other smells of rain.',
    ],
    dilemma:
      'That coal remembers every house it ever warmed. I thought I was the last of us. Perhaps I was wrong.',
    choices: [
      [
        'Give half to the refugees',
        'I’ll bake enough bread for the road. Tell them to bring their own salt.',
        'A blue hearth burns in the refugee camp.',
      ],
      [
        'Follow the scent of rain',
        'Rain on clay. I know that lane. I thought it was under the ash.',
        'Sol finds his cousins in the old clay village.',
      ],
    ],
  },
  {
    title: 'Someone Else’s Dream',
    speaker: 'Dream seller Osa',
    skin: 11,
    request:
      'I woke up knowing how to swim. I have never seen the sea. Find my missing dream in the Hushed Grotto.',
    lead: [
      'Singing crystal',
      't17',
      'A wave breaks over your feet. A woman on a beach calls out a name you cannot hear through the surf.',
    ],
    evidence: [
      'Salt-crusted lantern',
      'p11',
      'The lamp bears a name, Osa, cut into the base by a sailor. Inside is a picture of two identical girls.',
    ],
    dilemma:
      'I had a twin. I sold the memory when food ran short. Now I have her dream and nothing of my own.',
    choices: [
      [
        'Keep the sea',
        'I’ll learn to swim awake. If I find her I want to be ready.',
        'Osa sees the morning tide for the first time.',
      ],
      [
        'Trade it for her name',
        'Nera. How could I have forgotten a sound like that?',
        'Two names share a shelf in the Archive.',
      ],
    ],
  },
  {
    title: 'A Seat in the Gallery',
    speaker: 'Usher Pell',
    skin: 7,
    request:
      'One ticket remains for the last royal audience. A street child in Lantern Ward has the other half. Ask her why.',
    lead: [
      'Torn admission slip',
      'p29',
      '“One citizen and one witness.” The girl has underlined the last word so hard the paper has nearly come apart.',
    ],
    evidence: [
      'Gallery stool',
      'p15',
      'A short stool by the gallery door is worn smooth. Generations of children stood here to see over the rail.',
    ],
    dilemma:
      'I can let her in as my witness. Or I can leave the door open and face the consequences. You have seen the crowd.',
    choices: [
      [
        'Open the gallery',
        'Stand clear of the hinges. I’ve been wanting to do this for years.',
        'The gallery becomes a public assembly.',
      ],
      [
        'Let her speak first',
        'I will give her my stool. And my name if she needs one.',
        'A child reads the first petition aloud.',
      ],
    ],
  },
];
export const taleKey = (i: number, n: number) => 'tale-' + i + '-' + n;
export const progress = (s: Run, i: number) => [0, 1, 2, 3].find((n) => !s.flags[taleKey(i, n)]) ?? 4;
export const choiceKey = (i: number) => 'answer-' + i;
export const chronicles = (s: Run) =>
  tales.flatMap((t, i) => (progress(s, i) === 4 ? [t.choices[Number(!!s.flags[choiceKey(i)])][2]] : []));

// Optional lines of inquiry at turning points, available again on return.
export const questions: Record<string, [string, string, string, string]> = {
  edda: [
    'Did she leave me willingly?',
    'I saw her put you down three times. Twice she picked you back up and walked home. The third time I took you from her.',
    'Can the Order see the brand?',
    'Only in a reflection. Why do you think the collectors polish their shields before a raid? Keep away from the water.',
  ],
  ranger: [
    'Was it always blind?',
    'No. Every spring it gave an eye to the forest and grew another in winter. Last winter never came.',
    'What if the collar stays on?',
    'Then you cut it again. I put down enough wounded things in my life. Let this one go home.',
  ],
  deserter: [
    'Tell me her name.',
    'Iria. She whistled through a gap in her teeth. She kept it up until every prisoner knew the tune. Even the horses slowed to listen.',
    'How many did you take?',
    'Forty-three. I used to say four carts. It was easier on the tongue. Forty-three people.',
  ],
  lyssara: [
    'What did Nix take from you?',
    'The last warm thing in a city without a sun. When I was small we took turns carrying it to the sick. I liked the walk home best. My gloves stayed warm.',
    'Why trust a stranger?',
    'You put your knife down when you saw the boy behind me. I noticed. Now pick it up.',
  ],
  keeper: [
    'Who drowned the valley?',
    'I turned the wheel myself. The Order held a blade to my son’s neck. I have been turning it the other way every day since.',
    'What did the river sound like?',
    'Put a shell to your ear. Now imagine a thousand shells telling each other where they have been.',
  ],
  scribe: [
    'What was a year worth?',
    'Eight skins of water at the start of summer. Two by the end. I remember every price and not one face.',
    'Can the ledger condemn the King?',
    'Yes. It will condemn me on the same page. Leave my name where it is.',
  ],
  archivist: [
    'How long has she been here?',
    'In your world, eighteen winters. In this chamber she has taken four breaths. We learned to speak very quickly between them.',
    'Why did she never call out?',
    'She did. Every time you dreamed of the well, she was trying to tell you where the rope was tied.',
  ],
  captain: [
    'Will you stand trial?',
    'I kept a second copy of the orders. My name is on the first page. Whoever sits in judgement will not have to ask twice.',
    'What became of the watch?',
    'Half went home. The rest are standing at the gate facing in. It took me all night to find the courage to turn around.',
  ],
};
