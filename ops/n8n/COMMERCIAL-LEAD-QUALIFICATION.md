# Qualificação de leads do Comercial

O formulário do site e a triagem do WhatsApp usam a mesma pontuação:

- compatibilidade financeira: 25 pontos (`validar` recebe 5);
- prazo: 25 pontos para imediato/até 30 dias, 15 para 1–3 meses e 5 para mais de 3 meses;
- poder de decisão: 15 pontos para responsável e 10 para decisão conjunta;
- maturidade do negócio: 15 pontos para negócio ativo, 10 para iniciando e 5 para planejamento;
- dados finais informados: 10 pontos.

Temperaturas: quente a partir de 70 pontos, morno a partir de 40 e frio abaixo de 40. As etiquetas técnicas `qual-*`, `qualificacao-*` e `lead-*` mantêm a pontuação visível no Kanban.

## Regra financeira vigente

As faixas têm como referência as tabelas de dezembro de 2025, confirmadas pela Coordenação Comercial em 26/11/2026 como ainda vigentes. Em aquisição de CDU, as cobranças são cumulativas: o cliente paga o sinal e as parcelas do CDU **junto com** o valor semanal do espaço. O workflow informa essa condição antes de coletar a faixa disponível para o sinal.

Quiosque e espaço para ação ou exposição continuam com atribuição exclusiva à especialista Thalyta (agente 20). Loja e box seguem o rodízio dos cinco corretores.

## Triagem inicial do WhatsApp Comercial

Os novos cartões da caixa 10 alternam entre Larissa (16), Marilisy (14) e Selça (18).
Cada conversa ocupa uma posição no rodízio, persistida em SQLite no volume
`n8n-triagem-adm`. As opções 2, 3 e 6 usam a responsável da conversa.
A opção 7 do submenu de lojista encaminha ao CEOP.

Para ativar sobre uma versão publicada com a fila de mensagens, monte primeiro
o volume em `/var/lib/triagem-adm` e confira a escrita pelo usuário do runner.
Exporte a versão ativa completa do workflow e registre o maior
`conversations.display_id` atual da conta 1. Gere o arquivo para publicação com
`node ops/n8n/apply-triage-rotation.mjs export-ativo.json ULTIMO_ID`.
O corte é exclusivo. Publique o resultado no mesmo workflow, preservando as
credenciais e a fila. Para reverter, publique a versão ativa anterior.
