// Generates missing art with AGY, then prepares it for the game.
//   node tools/generate-art.mjs            everything that is still missing
//   node tools/generate-art.mjs boba street   only these (regenerates them)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const STYLE = 'Style: original chunky sticker cartoon, thick dark navy outline, flat colours with one cel-shade tone, warm lantern-light highlights. All designs must be original; do not imitate any existing game or character.';
const FIGHTERS = {
  boba: 'a cute chibi girl fighter themed on bubble tea: brown hair with two glossy tapioca-pearl buns, teal bomber jacket, dark skirt dotted with pearls, giant striped straw on her back',
  tofu: 'a sleepy chibi street-cook boy themed on stinky tofu: rounded cabbage-leaf hood with a curly sprout, square golden-tofu quilted vest, purple sleeves, chilli charm, baggy trousers and clogs',
  sausage: 'a tall smug chibi guy themed on sausage in sticky rice: glossy red sausage-shaped pompadour, white rice-textured jacket, garlic-leaf belt, pointed red shoes',
  cutlet: 'a huge friendly chibi bruiser themed on fried chicken cutlet: crunchy golden crumb-textured hair and beard, paper-bag apron, red oven mitts, big boots',
  mango: 'an elegant chibi girl themed on mango shaved ice: long frosty white-blue hair, mango-cube hair clips, snowy capelet, tiered blue and gold skirt',
  scallion: 'a cheerful gap-toothed chibi kid themed on scallion pancake: leafy green ponytail, flaky pancake beret, golden top with green buttons, orange shoes',
  roach: 'a cheeky small brown cartoon cockroach thug standing upright with long antennae',
  rat: 'a scruffy grey cartoon sewer rat brawler with a pink tail and one torn ear',
  drum: 'a hulking dented olive-green oil drum monster with murky yellow oil dripping over its rim',
};
const STAGES = {
  street: 'a Taiwanese night market street, a row of colourful food stalls with striped awnings',
  rooftop: 'an old Taiwanese apartment rooftop at night with steel water tanks and laundry lines, city lights behind',
  temple: 'a plaza in front of a colourful Taiwanese temple at dusk with stone lanterns',
};
const POSES = '1 idle fighting stance; 2 walking, left leg forward; 3 walking, right leg forward; 4 quick straight punch; 5 big kick; 6 special move, both arms thrusting; 7 jumping with knees tucked; 8 hurt, recoiling backwards; 9 knocked out, lying flat on the ground';

const save = id => `Use your image generation tool to create ONE image and save it as art/raw/${id}.png in this workspace. Do not write code and do not draw it with a script.\n`;
const promptFor = id => FIGHTERS[id]
  ? `${save(id)}A sprite sheet for an original 2D brawler. Square canvas, strict 3 columns x 3 rows of equal cells, no grid lines, no text, no shadows. Background perfectly flat solid magenta #FF00FF. The same character once per cell, full body, same scale, centred, facing RIGHT, wide empty margins so nothing crosses a cell edge. No pink or magenta on the character except where described.\nCharacter: ${FIGHTERS[id]}.\n${STYLE}\nPoses, left to right, top to bottom: ${POSES}.`
  : `${save(id)}A very wide side-view background for an original 2D brawler, aspect ratio about 10:3: ${STAGES[id]}. The scenery fills the top 58%. The bottom 42% is empty flat ground seen slightly from above, where fighters will stand. No characters, no readable text.\n${STYLE}`;

const asked = process.argv.slice(2);
const all = [...Object.keys(FIGHTERS), ...Object.keys(STAGES)];
const unknown = asked.filter(a => !all.includes(a));
if (unknown.length) { console.error(`Unknown art: ${unknown.join(', ')}. Choose from: ${all.join(', ')}`); process.exit(1); }
const group = id => (FIGHTERS[id] ? 'fighters' : 'stages');
const jobs = asked.length ? asked : all.filter(id => !existsSync(`${root}/assets/${group(id)}/${id}.png`));
mkdirSync(`${root}/art/raw`, { recursive: true });

for (const id of jobs) {
  const raw = `${root}/art/raw/${id}.png`;
  if (asked.length) rmSync(raw, { force: true });
  if (!existsSync(raw)) {
    console.log(`${id}: asking AGY…`);
    const r = spawnSync('agy', ['--print', promptFor(id), '--mode', 'accept-edits', '--print-timeout', '8m'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    if (!existsSync(raw)) {
      const said = `${r.stdout || ''}${r.stderr || ''}${r.error || ''}`.trim();
      console.error(said);
      if (/RESOURCE_EXHAUSTED|429|quota/i.test(said)) { console.error('AGY image quota is used up. Run this again after it resets.'); process.exit(2); }
      continue;
    }
  }
  spawnSync('python', ['tools/cut_sheet.py', FIGHTERS[id] ? 'fighter' : 'stage', id, raw], { cwd: root, stdio: 'inherit' });
}
