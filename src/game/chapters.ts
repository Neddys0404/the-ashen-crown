// The anchors are stable objective IDs from the original campaign. Each scene
// names a real location, an actor or prop, and the discovery made there.
export type Scene = [map: string, id: string, name: string, sprite: string, text: string];
export const chapters: { before: string; chapter: number; title: string; goal: string; scenes: Scene[] }[] =
  [];
function arc(before: string, chapter: number, title: string, goal: string, ...scenes: Scene[]) {
  chapters.push({ before, chapter, title, goal, scenes });
}

arc(
  'levy',
  1,
  'The Mill Stands Still',
  'Follow the dry millrace to Reedbank',
  [
    'fields',
    'miller',
    'Miller Jory',
    'c9',
    'The mill stopped in the night. Someone jammed the wheel with a boot. See the little brass buckle? None of our folk could afford one.',
  ],
  [
    'reedbank',
    'wheel',
    'Jammed wheel',
    'p19',
    'A spur is wedged in the axle. You brace your shoulder against a paddle and push until the river takes the weight. Downstream, a bell rings.',
  ],
);
arc(
  'levy',
  1,
  'Bread for the Ferry',
  'Find out who drew the night ration',
  [
    'reedbank',
    'ferrier',
    'Ferrywoman Nell',
    'c3',
    'I baked six loaves for the night watch. There were crumbs enough for thirty by morning. Go on, look in my bread box.',
  ],
  [
    'reedbank',
    'ration',
    'Bread box',
    'p14',
    'The crusts have been picked clean. On the lid, in flour, a finger has traced a row of little houses. One is yours.',
  ],
);
arc(
  'well',
  1,
  'A House Gone Quiet',
  'Search the south crofts and the riverside',
  [
    'fields',
    'stitch',
    'Ana’s sewing basket',
    'p24',
    'Blue thread trails from an unfinished hem. A pin holds a note to the cloth. “If I miss supper, look where the minnows hide.”',
  ],
  [
    'reedbank',
    'minnows',
    'Minnow trap',
    'p27',
    'Inside a wicker cage is a doll with a blue sash. A scrap of waxed paper is tucked between its arms. The seal belongs to the tax office.',
  ],
);
arc(
  'well',
  1,
  'The Wrong Weight',
  'Compare the scales at the weighhouse',
  [
    'reedbank',
    'scales',
    'Market weights',
    'p25',
    'The royal pound splits at a seam. A hollow lined with silver holds a lock of hair and a name. The hair turns grey as you watch.',
  ],
  [
    'fields',
    'baker',
    'Baker Lune',
    'c5',
    'Leave that thing outside. My sister was twenty when they weighed her. She climbed into the cart with both hands on a stick.',
  ],
);
arc(
  'window',
  1,
  'The First Shadow',
  'Trace your mother’s path under the mill',
  [
    'reedbank',
    'oldkey',
    'Ferryman’s lantern',
    'p11',
    'Your shadow reaches the handle first. The flame turns blue and shows you the outline of a trapdoor.',
  ],
  [
    'cistern',
    'chalk',
    'Chalk sparrows',
    'p29',
    'Five birds point down. The sixth faces home. In your mother’s cramped writing underneath, “Count the steps that take you back.”',
  ],
  [
    'cistern',
    'mother',
    'Hollow locket',
    'p8',
    'You prise the lid open with your knife. A painted woman holds a boy with your crooked smile. A second portrait has been carefully cut away.',
  ],
);
arc(
  'window',
  1,
  'One Safe Door',
  'Secure shelter for Tomas',
  [
    'fields',
    'safe',
    'Threshing barn',
    'b0',
    'You shift the hay until there is room for two. Someone has already left a blanket, a loaf, and a wooden horse.',
  ],
  [
    'fields',
    'promise',
    'Watchwoman Dell',
    'c7',
    'I can keep one door off the list. When they knock, let me do the talking. You get around to the west shutters.',
  ],
);

arc(
  'hart',
  2,
  'A Ribbon in the Briars',
  'Track the prisoners across both forests',
  [
    'woods',
    'snare',
    'Poacher’s snare',
    'p20',
    'You spring the iron jaws with a branch. A strip of ribbon flutters loose, knotted twice in the way Ana taught her daughter.',
  ],
  [
    'autumn',
    'ashprint',
    'Seven hoofprints',
    'p4',
    'One hoof has left a crown in the mud. The tracks turn back here. They drove the wagons in circles to lose the hounds.',
  ],
);
arc(
  'hart',
  2,
  'The Green Funeral',
  'Gather a burial offering in Hartfen',
  [
    'hartfen',
    'burial',
    'Reed singer Tal',
    'c11',
    'We used to carry our dead across on the Hart’s back. Now they lie dreaming in the mud. Bring me a light for them.',
  ],
  [
    'hartfen',
    'wick',
    'Marsh lantern',
    'p11',
    'You turn the wick low. A dozen smaller lights break the surface and bob along behind you.',
  ],
  [
    'woods',
    'wake',
    'Root altar',
    'p22',
    'The little flames settle in the hollows of the tree. Beneath the bark a heartbeat answers, slow and heavy as a drum.',
  ],
);
arc(
  'hart',
  2,
  'The Hunter’s Price',
  'Find the collar maker',
  [
    'woods',
    'trapper',
    'Trapper Fen',
    'c23',
    'I measured its throat for them. They said the iron would keep it safe from arrows. When it cried out, I ran.',
  ],
  [
    'hartfen',
    'tongs',
    'Broken tongs',
    'p19',
    'There is a maker’s mark on the hinge. You pocket the tool. It will fit the pin in the collar.',
  ],
);
arc(
  'names',
  2,
  'A Season Too Soon',
  'Trace the blight past Copperleaf',
  [
    'autumn',
    'orchard',
    'Bare orchard',
    't7',
    'A blossom opens in your palm, sets fruit and rots before you can close your hand. A faint trail of gold leads uphill.',
  ],
  [
    'copper',
    'windfall',
    'Windfall shrine',
    'p23',
    'An old prayer runs around the base. “Take one year from each of us so our children may have ten.” The last word has been chiselled away.',
  ],
);
arc(
  'deserter',
  2,
  'Mail for the Dead',
  'Deliver the three letters left at the shrine',
  [
    'copper',
    'letter',
    'Lost mailbag',
    'p27',
    'One letter is addressed to the dead. Another to a soldier. The third bears no name at all, just a drawing of a copper roof.',
  ],
  [
    'autumn',
    'post',
    'Postmaster Venn',
    'c9',
    'Give me the one for the dead. That is my wife. She used to write herself a letter every spring, to open when the roads froze.',
  ],
  [
    'woods',
    'blindbox',
    'Ranger’s dead drop',
    'p25',
    'A hand behind the shutter takes the blank envelope. A voice says, “He’ll meet you. Tell him his sister signed it.”',
  ],
);
arc(
  'deserter',
  2,
  'The False Convoy',
  'Divert the guard from Iven’s crossing',
  [
    'copper',
    'fakebell',
    'Decoy bell',
    'p11',
    'You pull the clapper free and bind it to a willow. Every gust sounds like harness bells on the high road.',
  ],
  [
    'autumn',
    'banner',
    'Royal pennant',
    'p28',
    'You raise the pennant over the empty ford. Boots thunder downhill. For a minute the old bridge belongs to you.',
  ],
);

arc(
  'lyssara',
  3,
  'An Hour Missing',
  'Trace the stolen time through the guild',
  [
    'works',
    'clerk',
    'Guild clerk Pim',
    'c8',
    'I get paid by the hour. Yesterday I finished my shift before it started. The master clock is eating our wages.',
  ],
  [
    'spindle',
    'clockface',
    'Backwards clock',
    'p19',
    'The minute hand ticks left. Under its casing a hair-thin copper wire runs north, hot enough to blister your thumb.',
  ],
);
arc(
  'lyssara',
  3,
  'A Counterfeit Heart',
  'Find the discarded keys',
  [
    'spindle',
    'cast',
    'Cracked mould',
    'p18',
    'The first key melted its mould. The next melted the bench. The third sits on a square of silk, quite cold.',
  ],
  [
    'works',
    'falsekey',
    'Apprentice Jo',
    'c4',
    'I made that one from a spoon. A lady with white hair asked me to hide the real one. I tried. I really did.',
  ],
);
arc(
  'brass',
  3,
  'Terms of the Bargain',
  'Learn why the river stopped',
  [
    'jungle',
    'diver',
    'Diver Miri',
    'c3',
    'There are roofs down there. I swam through my own bedroom window yesterday and caught my plait on the latch.',
  ],
  [
    'canopy',
    'valve',
    'Intake valve',
    'p19',
    'Lyssara lays her hand on the pipe. “That sound is my hearth. They taught it to burn underwater.”',
  ],
);
arc(
  'brass',
  3,
  'The Strike',
  'Cut power to the gaoler’s assembly line',
  [
    'works',
    'picket',
    'Union steward',
    'c9',
    'We can stop the belts for one minute. Long enough to throw the switch, if somebody keeps the watch off our backs.',
  ],
  [
    'spindle',
    'breaker',
    'Copper breaker',
    'p20',
    'The belt bucks. You bury the knife up to its hilt in the leather. Across the water, a hundred hammers fall silent.',
  ],
);
arc(
  'keeper',
  3,
  'Smoke Signals',
  'Warn the canopy settlements',
  [
    'canopy',
    'smoke',
    'Lookout Paz',
    'c23',
    'Two fires for the flood, three for the guard. There’s no signal for both. Help me invent one.',
  ],
  [
    'jungle',
    'whitefire',
    'White beacon',
    'p11',
    'Lyssara throws salt into the flame. The smoke rises white. A second column answers, and a third, all the way down the valley.',
  ],
);
arc(
  'coil',
  3,
  'A River Has Two Banks',
  'Open the irrigation channels in either order',
  [
    'jungle',
    'eastlock',
    'Orchid sluice',
    'p10',
    'You pull away a rope of living roots. Water races towards the orchards. The first fruit to fall is already ripe.',
  ],
  [
    'canopy',
    'westlock',
    'Fig sluice',
    'p10',
    'A little boat is caught in the grate. Lyssara frees it with a lick of flame. “My brother used to make these. His sank too.”',
  ],
);
arc(
  'coil',
  3,
  'The Old Agreement',
  'Recover both halves of the water treaty',
  [
    'canopy',
    'bark',
    'Bark scroll',
    'p29',
    '“No ruler owns the spring.” A child’s thumbprint stands beside each signature.',
  ],
  [
    'jungle',
    'stonecopy',
    'River tablet',
    'p23',
    '“No city owns the mouth.” You join bark to stone. The water parts at the foot of the temple.',
  ],
);

arc(
  'scribe',
  4,
  'Four Roads Out of Sunfall',
  'Find the caravan and its scattered guides',
  [
    'desert',
    'tent',
    'Caravan cook',
    'c9',
    'We buried the water at sunrise. By dusk the wind had moved the dunes. Look for my copper pot, if the jackals left it.',
  ],
  [
    'salt',
    'pot',
    'Copper pot',
    'p27',
    'The sand beneath is cool. A line of lead seals marks the drowned road north.',
  ],
  [
    'ice',
    'outrider',
    'Outrider Sen',
    'c7',
    'You brought water? I haven’t the heart to tell you what we burn to melt this snow.',
  ],
);
arc(
  'captive',
  4,
  'The Long Thaw',
  'Prepare the high pass for a rescue',
  [
    'ice',
    'rope',
    'Climbing rope',
    'p25',
    'The rope has been cut clean through. You splice the ends together the way Henrik showed you on the hay cart.',
  ],
  [
    'whiteout',
    'sled',
    'Empty sledge',
    'p24',
    'The bed is lined with torn uniforms. Somebody carried the smallest prisoners up the hill by hand.',
  ],
  [
    'whiteout',
    'hearthfire',
    'Shelter fire',
    'p11',
    'The fire takes. Shadows crowd the far side of the canvas and vanish when you call out.',
  ],
);
arc(
  'captive',
  4,
  'What the Snow Kept',
  'Follow the prisoners’ song',
  [
    'whiteout',
    'flute',
    'Bone whistle',
    'p20',
    'Three notes. From under the ice, someone whistles the fourth. You had forgotten the end of that song.',
  ],
  [
    'ice',
    'echo',
    'Listening post',
    't14',
    'You put your ear to the crack. “We’re awake,” says a child. “Please stop them counting.”',
  ],
);
arc(
  'cinder',
  4,
  'The Evacuation',
  'Mark a safe route for the families',
  [
    'desert',
    'refuge',
    'Oasis shelter',
    'b9',
    'Mina has strung a sheet across the courtyard for shade. There are cups by the well. You set the smallest within a child’s reach.',
  ],
  [
    'lava',
    'scout',
    'Ash scout',
    'c23',
    'The families can cross at night. I need the furnace blind first. Break its sight glass and I’ll lead them through.',
  ],
  [
    'caldera',
    'glass',
    'Furnace lens',
    't16',
    'The glass splinters into a thousand bright eyes. One by one they close.',
  ],
);
arc(
  'cinder',
  4,
  'The Price of Heat',
  'Divert the bellows',
  [
    'caldera',
    'chain',
    'Bellows chain',
    'p19',
    'Lyssara catches the chain with her bare hands. “Quickly.” You slide a bar through the link. Her hands shake for a long time after.',
  ],
  [
    'lava',
    'vent',
    'Pressure vent',
    'p18',
    'A column of steam rises from the rock. In it you see a man at a forge, growing younger with every blow.',
  ],
);
arc(
  'archivist',
  4,
  'The Black Library',
  'Get a reader’s token from the exiles',
  [
    'deep',
    'porter',
    'Porter Iss',
    'c8',
    'Visitors surrender a memory. Try to give one you won’t miss. They do give it back, most of the time.',
  ],
  [
    'hush',
    'token',
    'Memory prism',
    't17',
    'You feed it the smell of a burnt supper. For a second you remember the woman who cooked it. The prism opens.',
  ],
);
arc(
  'shade',
  4,
  'The Names She Borrowed',
  'Hear three memories in the dark',
  [
    'hush',
    'first',
    'A girl’s voice',
    't18',
    '“I borrowed my sister’s coat. Nobody asked who I was. The first gate was easy.”',
  ],
  [
    'deep',
    'second',
    'A soldier’s voice',
    'p20',
    '“I gave her my helmet. Told her to walk as if she had somewhere better to be.”',
  ],
  [
    'hush',
    'third',
    'A mother’s voice',
    'p23',
    '“I gave him a name the crown could never guess. A short name. One I could say in a breath.”',
  ],
);

arc(
  'captain',
  5,
  'The City Under Curfew',
  'Meet the resistance on both sides of the city',
  [
    'palace',
    'printer',
    'Printer Ren',
    'c10',
    'They seized my type. I kept the commas. Give me the proof and I’ll set the whole indictment in my own hand.',
  ],
  [
    'lanterns',
    'runner',
    'Roof runner',
    'c4',
    'I can take a paper to every door in the city. If you want them read, you’ll have to get the lamps lit.',
  ],
);
arc(
  'captain',
  5,
  'Let There Be Witnesses',
  'Reopen the lamp road',
  [
    'lanterns',
    'lamp',
    'East lamplighter',
    'c5',
    'I used to light these for the King’s birthday. I prefer this occasion. Hold my ladder, would you?',
  ],
  [
    'palace',
    'northlamp',
    'Palace brazier',
    'p11',
    'You touch the wick with the Heart. A hundred windows open. Voices in the dark read out the missing names.',
  ],
);
arc(
  'captain',
  5,
  'The Last Petition',
  'Bring testimony home to Sunspire',
  [
    'fields',
    'testimony',
    'Village assembly',
    'c3',
    'Maria signs with a cross. Henrik adds a thumbprint. Tomas draws seven horses. Nobody has to tell him why.',
  ],
  [
    'palace',
    'record',
    'Public register',
    'p29',
    'You lay the petition over the decree. The same wax seal fits them both. Someone in the crowd starts to laugh.',
  ],
);
arc(
  'priest',
  5,
  'The Siege Within',
  'Disarm the two royal batteries',
  [
    'lanterns',
    'powder',
    'Powder store',
    'p27',
    'The river comes in through the drain you open. Black powder drifts like tea leaves in a cup.',
  ],
  [
    'palace',
    'ballista',
    'Western ballista',
    'p20',
    'A young guard helps you unstring the bow. “I know that house,” he says of the target. “That’s where I buy my bread.”',
  ],
);
arc(
  'priest',
  5,
  'The Empty Chair',
  'Look for the vanished King',
  [
    'palace',
    'page',
    'The King’s page',
    'c4',
    'He asked me to fetch his slippers. When I came back the chair was empty. They told me to keep fetching them.',
  ],
  [
    'lanterns',
    'slippers',
    'Worn slippers',
    'p24',
    'Inside one heel is a folded abdication. There is no signature, only a dry spiral where a hand should have rested.',
  ],
);
arc(
  'priest',
  5,
  'Before the Bells',
  'Make your last preparations with Lyssara',
  [
    'palace',
    'farewell',
    'Quiet courtyard',
    'p1',
    '“If we get out of here,” Lyssara says, “I want to see this ridiculous little farm.” You promise her the first bowl of soup.',
  ],
  [
    'palace',
    'standard',
    'Lower the royal standard',
    'p28',
    'The rope slips through your hands. Below, the watch lays down its spears. High above, a single bell begins to toll.',
  ],
);
