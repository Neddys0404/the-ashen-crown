import { chapters } from './chapters';
import { chapter1Quests } from '../data/quests/chapter1Quests';

export type Quest = { chapter: number; title: string; goal: string; targets: string[]; xp: number };
const quest = (chapter: number, title: string, goal: string, targets: string, xp = 100): Quest => ({
  chapter,
  title,
  goal,
  targets: targets.split(' '),
  xp,
});
const opening = (i: number, goal: string, targets: string) =>
  quest(1, chapter1Quests[i].title, goal, targets, chapter1Quests[i].rewards?.experience ?? 50);
export const original = [
  opening(0, 'Help Henrik and meet the villagers', 'henrik crop maria tomas'),
  opening(1, 'Witness the levy in the square', 'levy'),
  opening(2, 'Find three clues and two witnesses', 'cart mask writ ana pip'),
  opening(3, 'Study your reflection at the well', 'well'),
  opening(3, 'Show the brand to Grandmother Edda', 'edda'),
  opening(4, 'Slip around the west side of the tax hall', 'window'),
  opening(4, 'Listen at the shutters', 'listen'),
  opening(5, 'Cross the east or northeast skybridge', 'road1'),
  quest(2, 'Where the Road Ends', 'Find the Blackthorn ranger', 'ranger'),
  quest(2, 'The Blind Hart', 'Free the Hart beneath Blackthorn', 'hart'),
  quest(2, 'A Debt of Leaves', 'Read the names at the autumn shrine', 'names'),
  quest(2, 'The Last Courier', 'Find the deserter by the old bridge', 'deserter'),
  quest(3, 'An Honest Thief', 'Ask Nix about the stolen relic', 'nix'),
  quest(3, 'A Fire of Her Own', 'Meet Lyssara at the clockworks', 'lyssara'),
  quest(3, 'The Brass Gaoler', 'Break the foundry lock and recover the Heart', 'brass', 180),
  quest(3, 'The Fallen Empire', 'Seek the keeper of the jungle temple', 'keeper'),
  quest(3, 'A Promise in Two Voices', 'Silence the guardian of the flood', 'coil', 180),
  quest(4, 'Salt and Names', 'Trade testimony with the oasis scribe', 'scribe'),
  quest(4, 'The White Road', 'Find the missing families in the ice', 'captive'),
  quest(4, 'A Furnace for a King', 'Stop the furnace at the ruined fort', 'cinder', 200),
  quest(4, 'What the Dark Remembers', 'Ask the deep elves about the Spiral', 'archivist'),
  quest(4, 'The Debt Below', 'Unbind the shadow beneath the city', 'shade', 200),
  quest(5, 'The Open Gate', 'Confront the captain at Sunspire', 'captain'),
  quest(5, 'The Hollow Crown', 'Defeat the High Priest at the altar', 'priest', 250),
  quest(5, 'End of the Spiral', 'Sever the crown at the Hollow Altar', 'altar', 0),
];
export const story = original.flatMap((q) => [
  ...chapters
    .filter((a) => a.before === q.targets[0])
    .map((a) => quest(a.chapter, a.title, a.goal, a.scenes.map((v) => v[1]).join(' '), 55)),
  q,
]);
export const lines: Record<string, string> = {
  henrik:
    'Another morning on your knees, Kael. Help me pull the last row before the King takes his share. Leave the little ones for seed.',
  crop: 'Under the last turnip you find a small copper coin. Henrik folds your fingers around it. “Better in your hand than his.”',
  maria:
    'Half our harvest went to Sunspire. Now the collector wants coin as well. Our river spills into the clouds, and the rain brings it back. Tell me, Kael, when did a king ever rain silver?',
  tomas:
    'I counted the horses. Six came in, seven went out. The last one was pulling a cart with the curtains sewn shut.',
  levy: 'Collector Voss slams the scales down. “By decree of the King, another tithe. No silver? Then one able body from each house.” Maria steps in front of her son. The guard writes down both names.',
  cart: 'The canvas smells of damp wool. A child has scratched a picture of seven horses into the wood. The seventh has no rider.',
  mask: 'A silver half-mask. Inside the rim, someone has engraved the words of the Order of the Hollow Crown. “In emptiness, obedience.”',
  writ: 'The writ lists no debts. Beside each missing name a clerk has drawn a curling snake. The last line reads KAEL.',
  ana: 'My girl had a little spiral here, just below the ear. The silver masks checked every neck on our street last night.',
  pip: 'I saw them take Ana’s girl up to the tax hall. You keep rubbing your neck, Kael. Go look in the well.',
  well: 'A serpent curls beneath your skin. In the water it unwinds, and for a heartbeat the reflection looking up is ten years older than you.',
  edda: 'The Spiral of Endings. I saw it on your mother the night she broke her chains. The Order hunts your blood. Let the shadow gather in your palm. Now bend it into a blade. [Q]',
  window:
    'Two sentries turn away to light their pipes. You ease a loose shutter open. Voss is arguing with a man in white.',
  listen:
    '“These are farmers,” Voss whispers. “The blood of the Old Ones flows through them,” says the High Priest. “The crown must feed.” A floorboard snaps. Run to the eastern skybridge! [E] Cross from anywhere on its planks.',
  ranger:
    'A cart went by at dawn. A little hand dropped this ribbon. My hounds lost the scent at the old barrow. Cut the iron collar from the Hart and it will show you their road.',
  hart: 'The collar splits. A stag made of leaves climbs from the husk. Its antlers point toward autumn. A sliver of shadow follows your hand. [1] Umbral Throw unlocked.',
  names:
    'A hundred names are cut into the stone. You find your mother’s. Under it, in much fresher lettering, someone has written “I drove the carts. I kept a copy.”',
  deserter:
    'I told myself they were criminals. Then I heard my sister singing in the back. Take my manifest to Nix in Sparksprocket. He made the locks. Tell him I finally took off the mask.',
  nix: 'Made the locks, yes. And sold the Order a key that burns forever. Stole it from a deep elf. She’s waiting by the clockworks with a knife. Best go before I lose an ear.',
  lyssara:
    'That key is my Heart of Ember. My people kept it safe for centuries. You need those doors open, I need my fire back. Walk with me, Kael. And keep your hands where I can see them.',
  brass:
    'Lyssara catches the Heart as it tumbles from the machine. “You could have kept it.” You show her the ribbon. “I have enough to carry.” Her fire warms your hand. [R] Ember Guard and [2] Fracture unlocked.',
  keeper:
    'The Order reversed our aqueducts. Now the drowned sing in the temple. One of you must hold the sun seal while the other crosses to the moon. Trust her to stay.',
  coil: 'As the flood recedes, Lyssara reads a caravan mark on the wall. “They sold our river to the desert. Your people went with it.” She takes your hand before the last current can pull you under.',
  scribe:
    'I bought their water. I thought that made me free of the bargain. Here, take the original ledger. The living are held in the Shattered Peaks. Their years are sent to the furnace.',
  captive:
    'Ana’s daughter slips the ribbon into her hair. “We heard you coming through the ice.” Lyssara leads the families to safety. Your shadows meet in the firelight. [3] Twin Eclipse unlocked.',
  cinder:
    'The great bellows fall quiet. The furnace was only a pump. A vein of stolen years beats beneath the stone, running all the way to Sunspire.',
  archivist:
    'Your mother came here to destroy the crown. She learned that shattering it would kill everyone bound to it. She stayed to hold the link open. You have heard her breathing in your sleep.',
  shade:
    'The winged shadow falls away. Your mother’s voice, at last. “You were never meant to carry me. Let me go.” The last turn of the Spiral opens. Keep the power for the altar. [4]',
  captain:
    'I signed every order. I cannot unwrite them. But I can open this gate and stand here while the families come in. The High Priest has taken the King’s seat.',
  priest:
    'The High Priest reaches for the empty throne. “Who will carry their years now?” Lyssara lifts the Heart. “They will.” The crown falls still. Approach the altar and choose what survives.',
  altar:
    'The last link shines in your palm. You can return the years to the people and leave the throne vacant, or bind your own life to the Spiral and keep watch over Eldoria.',
};
for (const a of chapters) for (const [, id, , , text] of a.scenes) lines[id] = text;
lines.road1 =
  'The patrols stop at the last lantern. Beneath your boots, the river falls away into an ocean of clouds.';
export const tiers = ['Awakening', 'Survival', 'Mastery', 'Shadow and Ember', 'Final Awakening'];
export const seals = ['edda', 'hart', 'brass', 'captive', 'shade'];
export const spells = [
  ['Q', 'Shadow Blade', 'Spend 15 shadow to strike in a wide arc.'],
  ['1', 'Umbral Throw', 'Spend 20 shadow to hurl a seeking blade.'],
  ['2', 'Fracture', 'Spend 35 shadow to stun foes and split seals.'],
  ['3', 'Twin Eclipse', 'Spend 30 of each energy to burn nearby foes.'],
  ['4', 'End of the Spiral', 'Use the full Spiral at the freed Hollow Altar.'],
];

// The order of each pair of investigations can be chosen in the journal.
// Both roads converge at the same story milestone, keeping saves portable.
export const crossroads = [
  ['letter', 'fakebell', 'deserter'],
  ['eastlock', 'bark', 'coil'],
  ['rope', 'refuge', 'porter'],
  ['powder', 'page', 'farewell'],
].map((ids) => ids.map((id) => story.findIndex((q) => q.targets[0] === id)));
export function stage(step: number, flags: Record<string, boolean>) {
  for (const [a, b, c] of crossroads)
    if (step >= a && step < c && flags['swap-' + a]) {
      const offset = step - a;
      return story[offset < c - b ? b + offset : a + offset - (c - b)];
    }
  return story[step];
}
export function fork(step: number, flags: Record<string, boolean>) {
  const pair = crossroads.find(([a]) => a === step);
  if (!pair) return;
  const [a, b] = pair;
  if ([story[a], story[b]].some((q) => q.targets.some((id) => flags[id]))) return;
  return story[flags['swap-' + a] ? a : b];
}

// Authored investigations unfold in dialogue order. The village interviews
// remain free-form, but Henrik has to ask for help before Kael can harvest.
const investigations = new Set(chapters.map((chapter) => chapter.scenes[0][1]));
export function availableTargets(q: Quest | undefined, flags: Record<string, boolean>) {
  if (!q) return [];
  const remaining = q.targets.filter((id) => !flags[id] && (id !== 'crop' || flags.henrik));
  return investigations.has(q.targets[0]) ? remaining.slice(0, 1) : remaining;
}
