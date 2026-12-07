// One-off wording repair for the existing Exeter translation (issue #19).
// Dry run by default. The independently reviewed v2 Slovak is embedded below.
import { createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { parseCsv } from '../js/csv.js';

const FILE = new URL('../data/i18n/sk.csv', import.meta.url);
const INPUT_SHA = '33c036555a474e8840432e68e060289ed3df3f658bbecb4dcec4e691292f659c';
const OUTPUT_SHA = '69510a7017e58cf3f7c6057844dfbb1b2b273eb775c6777a156444a2a1a5cf9f';
const ROW_SHA = '534bafeed7b87e199f9d515c4dce8b4bf214fb8b22e35e3c0fc32a1313975c4c';
const ROW_START = 171062;
const ROW_END = ROW_START + 6177;
const NEW_SK = "Ponuky pre IB na nástup v roku 2027 sú zverejnené pre každý program ako celkový počet bodov s kombináciou známok na Higher Level: 38/766 pre BMBS Medicine (HL 6 z Chemistry a HL 6 z Biology, plus UCAT alebo GAMSAT); 38/766-36/666 pre BSc Economics a BSc Economics and Finance (HL5 alebo SL6 z Mathematics AA alebo AI; Maths Studies sa neuznáva); 36/666 pre LLB Law a BSc Psychology (Psychology vyžaduje HL6 z prírodovedného predmetu); 36/666-34/665 pre BSc Computer Science (HL5 Mathematics AA alebo AI), BSc Mathematics a BSc Mathematics with Economics (HL6 Mathematics len AA), BSc Geography (HL5 z prírodovedného predmetu); 36/666-32/655 pre BSc Physics (HL6 Mathematics AA a HL5 Physics, alebo HL5 Mathematics AA a HL6 Physics); 34/665-32/655 pre MEng Mechanical Engineering a MEng Renewable Energy Engineering (HL5 Mathematics AA alebo AI plus HL5 z ďalšieho prírodovedného predmetu); 34/665 pre BA Politics, BA International Relations, BA History, BA English (HL5 z uznávaného humanitného alebo spoločenskovedného predmetu) a BSc programy Business School (Business and Management, Marketing and Management, Accounting and Finance; GCSE B/5 Mathematics alebo cesta cez A-Level Maths); 34/665-32/655 pre BSc Environmental Science a BSc Exercise and Sport Sciences (HL5 z prírodovedného predmetu); 32/655 pre BSc Biological Sciences (HL5 Biology plus HL5 z ďalšieho prírodovedného predmetu), BSc Biomedical Sciences (HL5 Biology plus HL5 z ďalšieho uznávaného prírodovedného predmetu), BSc Neuroscience (HL5 z dvoch prírodovedných predmetov), BSc Zoology, BSc Marine Biology (HL5 z prírodovedného predmetu), BSc/BA Classics a BA Film & Television Studies; 32/655-30/555 pre BA/BSc Sociology, BSc Criminology, BA Archaeology a BA Modern Languages (jazyková požiadavka závisí od zvolenej úrovne jazyka). Na všetky programy treba GCSE English Language so známkou C/4; niektoré prírodovedné a obchodné programy vyžadujú aj GCSE Mathematics so známkou B/5 alebo 6 (ak ti chýba jedna známka, môže prichádzať do úvahy cesta cez Maths Transition Course). Kontextové ponuky sú zvyčajne o 2-4 body nižšie, na stránkach programov uvedené ako príklad podľa nástupu v roku 2022. Exeter zamýšľa stanoviť štandardný poplatok Home na 2027/28 na £10,050, so zamýšľanou sadzbou £10,050 za každý rok štúdia; pri BMBS Medicine sa za prvý až štvrtý ročník platí štandardný poplatok a piaty ročník hradí NHS za predpokladu, že súčasné pravidlá financovania zostanú v platnosti. Zverejnené medzinárodné poplatky na 2027/28 sú £25,700 pre Arts, Humanities and Social Sciences (vrátane Law), Accounting, Finance, Business & Management, Economics a Marketing; £31,500 pre Computer Science, Earth and Environmental Sciences, Ecology and Conservation, Engineering, Geology, Geography, Mathematics and Statistics, Medical Imaging, Natural Sciences, Neuroscience, Nursing, Physics a Sport and Health Sciences; £32,150 pre Biosciences, Biomedical Sciences a Psychology; £49,300 pre BMBS Medicine podľa sadzby na rok 2027; Exeter očakáva mierne zvyšovanie poplatkov v každom roku štúdia v súlade s indexom spotrebiteľských cien (Consumer Price Index).";

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const csvCell = (value) => /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

function main(args) {
  if (args.length && (args.length !== 1 || args[0] !== '--apply')) {
    throw new Error('Usage: node tools/fix-exeter-sk-2026-12-07.mjs [--apply]');
  }
  const input = readFileSync(FILE);
  const inputSha = sha(input);
  if (inputSha === OUTPUT_SHA) {
    console.log('SKIP: the approved Exeter repair is already applied.');
    return;
  }
  if (inputSha !== INPUT_SHA) throw new Error(`unrecognised sk.csv SHA-256 ${inputSha}`);
  if (input[ROW_START - 1] !== 10 || input[ROW_END] !== 10) {
    throw new Error('the pinned Exeter row does not start and end at LF boundaries');
  }
  const [[field, en, oldSk, verifiedBy]] = parseCsv(input.subarray(ROW_START, ROW_END).toString('utf8'));
  const row = Buffer.from([field, en, NEW_SK, verifiedBy].map(csvCell).join(','));
  if (sha(row) !== ROW_SHA) throw new Error('the rebuilt Exeter row does not match the reviewed SHA-256');
  const output = Buffer.concat([input.subarray(0, ROW_START), row, input.subarray(ROW_END)]);
  if (sha(output) !== OUTPUT_SHA) throw new Error('the rebuilt sk.csv does not match the pinned output SHA-256');

  console.log(`Exeter baseline_requirement (translation row 606)\nBefore: ${oldSk}\nAfter:  ${NEW_SK}`);
  console.log(`sk.csv: ${input.length} → ${output.length} bytes, SHA-256 ${inputSha} → ${OUTPUT_SHA}`);
  if (args.length) {
    const temp = new URL(`./sk.csv.exeter-${process.pid}.tmp`, FILE);
    writeFileSync(temp, output, { flag: 'wx' });
    renameSync(temp, FILE);
    console.log('Applied the Exeter repair.');
  } else {
    console.log('Dry run. Pass --apply to write sk.csv.');
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`REFUSE: ${error.message}`);
  process.exitCode = 1;
}
