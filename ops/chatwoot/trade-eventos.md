# WhatsApp Trade e Eventos

O canal de mensagens usa a instância da Evolution de mesmo nome. A voz foi validada no piloto local separado. O Kanban exige associação ao time e filtra conversas pela caixa. A regra de criação de conversa atribui as novas conversas ao time.

## Ativação após aprovação

1. Conferir os backups do Chatwoot, Evolution, Kanban e ConfigMap. Registrar a revisão GitOps. Executar o runner Rails com `TRADE_APPLY=yes`, `TRADE_TEAM_ID=11` e `TRADE_INBOX_ID=13`. Qualquer divergência de ID ou de membros interrompe a transação. Se os IDs estiverem ocupados, atualizar o manifesto e repetir a revisão.
2. Confirmar a associação exclusiva de David no time e na caixa. Executar `connect-trade-eventos.mjs` na instância da Evolution, com `TRADE_APPLY=yes`. A configuração referencia a credencial existente da conta 1 e desativa importação retroativa de contatos e de mensagens.
3. Sincronizar a revisão aprovada do ConfigMap e reiniciar o deployment do Kanban para carregar as variáveis. Conferir readiness dos deployments e o endpoint de saúde.
4. Enviar uma mensagem de teste, conferir a caixa, a atribuição ao time e o cartão em Novo. Responder pelo Chatwoot e verificar recebimento. Confirmar no painel de David que o cartão muda de etapa. Verificar com um agente fora do time que o quadro está ausente e que a consulta direta ao board retorna 404.

## Reversão

Desativar a integração Chatwoot somente na instância Trade e Eventos da Evolution. Desativar a regra de atribuição criada para esse canal. Reverter o commit do ConfigMap e reiniciar o Kanban. Preservar a caixa, o time e os históricos recebidos para revisão. Restaurar bancos inteiros somente após avaliar os dados novos gerados por outros canais desde o backup. Conferir as mensagens de um canal anterior e a saúde dos deployments após a reversão.
