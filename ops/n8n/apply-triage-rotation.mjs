import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Apply just the assignment changes to an export of the active workflow.
const [input, cutoff] = process.argv.slice(2);
if (!input || !/^[1-9]\d*$/.test(cutoff || '')) throw new Error('Informe o export ativo e o último display_id existente.');
const workflow = JSON.parse(readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
const target = workflow.find(w => w.id === 'cfCommercialRouting001');
const router = target.nodes.find(n => n.name === 'Classificar e Rotear');
const generated = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('./commercial-routing-workflow.mjs', import.meta.url))], {
  encoding: 'utf8', env: {...process.env, TRIAGE_START_AFTER:cutoff}
}))[0].nodes.find(n => n.name === router.name).parameters.jsCode;
const helper = generated.slice(generated.indexOf('const triageStartAfter ='), generated.indexOf('const send ='));
let code = router.parameters.jsCode;
const first = "  await addLabels('triagem-menu-principal');\n  await assignAgent(14);";
if ((code.match(/await assignAgent\(14\);/g) || []).length !== 7 || !code.includes(first) ||
    !code.includes('const send =') || code.includes('const assignTriage =')) throw new Error('Revise as regras da versão ativa.');
router.parameters.jsCode = code.replace('const send =', () => helper + 'const send =')
  .replace(first, "  await assignTriage(true);\n  await addLabels('triagem-menu-principal');")
  .replaceAll('await assignAgent(14);', 'await assignTriage();');
process.stdout.write(JSON.stringify(workflow));
