import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const [input] = process.argv.slice(2);
const workflow = JSON.parse(readFileSync(input,'utf8').replace(/^\uFEFF/,''));
assert.equal(workflow.length,1);
assert.equal(workflow[0].id,'cfCommercialRouting001');
const node=workflow[0].nodes.find(n=>n.name==='Classificar e Rotear');
const anchor="if (!isIncomingMessage && !isResolvedConversation) return [];";
const guard=`
const previous = payload.conversation || payload;
const owner = previous.meta?.assignee?.id || previous.assignee_id;
if (owner && (isResolvedConversation || previous.additional_attributes?.kanban_reopened_with_owner === true)) return [];
`;
assert.ok(node.parameters.jsCode.includes(anchor) && !node.parameters.jsCode.includes('kanban_reopened_with_owner'));
node.parameters.jsCode=node.parameters.jsCode.replace(anchor,anchor+guard);
assert.ok(node.parameters.jsCode.includes("const conversa = Number(incoming.conversation"));
node.parameters.jsCode=node.parameters.jsCode.replace("const conversa = Number(incoming.conversation",
  "if (incoming.conversation?.additional_attributes?.kanban_reopened_with_owner && incoming.conversation?.meta?.assignee?.id) return [];\nconst conversa = Number(incoming.conversation");
process.stdout.write(JSON.stringify(workflow));
