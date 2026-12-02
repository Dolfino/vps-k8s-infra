import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function installHandoff(workflow) {
  assert.equal(workflow.id, 'cfCommercialRouting001');
  const find = name => {
    const node = workflow.nodes.find(n => n.name === name);
    assert.ok(node, name);
    return node;
  };
  const hook = 'Webhook Chatwoot Comercial', router = 'Classificar e Rotear';
  const history = find('Conferir primeira interação'), queue = find('Conferir envio');
  const sender = find('Enviar pelo Chatwoot');
  const edges = workflow.connections;
  const edge = node => ({node,type:'main',index:0});
  const connect = (name,...outputs) => { edges[name]={main:outputs.map(n=>[edge(n)])}; };
  assert.equal(edges[hook].main[0][0].node, router);
  assert.equal(edges['É cartão de contato?'].main[1][0].node,sender.name);
  const add = (name,type,position,parameters,credentials) => {
    const id='broker-handoff-'+workflow.nodes.length;
    workflow.nodes.push({id,name,type:'n8n-nodes-base.'+type,typeVersion:type==='postgres'?2.6:2.2,
      position,parameters,...(credentials?{credentials}:{})});
    return name;
  };
  const sql = (name,position,credentials,query,queryReplacement) =>
    add(name,'postgres',position,{operation:'executeQuery',query,options:{queryReplacement}},credentials);
  const branch = (name,position,condition) => add(name,'if',position,{conditions:{
    options:{caseSensitive:true,typeValidation:'strict',version:2},
    conditions:[{id:'paused',leftValue:condition,rightValue:'',operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'}});
  const pending=sql('Cancelar perguntas pendentes',[210,-440],queue.credentials,
    'SELECT comercial_wa.cancelar_triagem($1::bigint)', '={{ [$json.conversa] }}');
  const incoming=sql('Consultar atendimento humano',[0,-260],history.credentials,
    'SELECT $1::bigint AS conversa, comercial_vcard.corretor_assumiu($1::bigint) AS pausada',
    '={{ [Number(($json.body || $json).conversation?.display_id || ($json.body || $json).conversation?.id || 0)] }}');
  const gate=branch('Verificar pausa do Comercial',[-240,-200],
    "={{ (p => Number(p.account?.id ?? 1) === 1 && Number(p.inbox?.id || p.conversation?.inbox_id) === 10 && p.event === 'message_created' && !p.private && ['incoming','outgoing'].includes(String(p.message_type).toLowerCase()))($json.body || $json) }}");
  const paused=branch('Corretor já assumiu?',[210,-230],'={{ $json.pausada }}');
  const source="$('Webhook Chatwoot Comercial').first().json";
  const node=find(router);
  assert.ok(node.parameters.jsCode.includes('$json.body || $json'));
  node.parameters.jsCode=node.parameters.jsCode.replaceAll('$json.body || $json',source+'.body || '+source);
  connect(hook,gate);connect(gate,incoming,router);connect(incoming,paused);connect(paused,pending,router);

  // Recovery replies update the existing lead without sending a question.
  const recovery=branch('Resposta de recuperação?', [435,-310],
    "={{ (p => p.message_type === 'incoming' && (p.conversation?.labels || []).some(l => (l.title || l) === 'recuperacao-ativa'))(" + source + ".body || " + source + ") }}");
  edges[paused].main[0].push(edge(recovery));
  connect(recovery,router);

  const lastCheck=sql('Revalidar pergunta antes do envio',[1670,250],history.credentials,
    'SELECT $1::bigint AS conversa,$2::bigint AS item, comercial_vcard.corretor_assumiu($1::bigint) AS pausada',
    '={{ [$json.conversa,$json.item] }}');
  const isQuestion=branch('É mensagem da árvore?',[1470,320],
    "={{ !$json.texto.startsWith('Olá! Este é o atendimento Comercial do Centro Fashion.') && !$json.texto.startsWith('Para salvar o contato do Comercial Centro Fashion,') }}");
  const stop=branch('Cancelar envio reservado?',[1860,280],'={{ $json.pausada }}');
  const cancel=sql('Cancelar pergunta reservada',[2090,360],queue.credentials,
    'SELECT comercial_wa.cancelar_triagem($1::bigint,$2::bigint)', '={{ [$json.conversa,$json.item] }}');
  sender.parameters.jsCode="const envio = $('Conferir envio').item.json;\n"+sender.parameters.jsCode.replaceAll('$json.', 'envio.');
  edges['É cartão de contato?'].main[1]=[edge(isQuestion)];
  connect(isQuestion,lastCheck,sender.name);connect(lastCheck,stop);connect(stop,cancel,sender.name);connect(cancel,'Preparar próximo envio');
  return workflow;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const exported=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
  assert.equal(exported.length,1);
  installHandoff(exported[0]);
  process.stdout.write(JSON.stringify(exported));
}
