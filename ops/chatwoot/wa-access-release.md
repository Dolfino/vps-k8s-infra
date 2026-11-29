# Publicação do painel de voz

O manifesto do gateway fixa o hash do binário Linux gerado pelo CI do PR 32 de `Dolfino/chatwoot-kanban`. O processo valida o token de WaCalls – Produção com as chaves da organização e serve a interface autenticada em loopback. O proxy encaminha as conexões de mídia usando o endereço já utilizado pelo Chatwoot.

## Antes da promoção

- Conferir o SHA-256 do artefato, verificar as chamadas ativas e reservar a janela de reinício. O Deployment usa a estratégia Recreate.
- Fazer uma cópia consistente do SQLite com a API de backup, executar `PRAGMA integrity_check` e guardar o binário, o frontend e o manifesto anteriores.
- Depositar o novo executável no volume com o nome versionado indicado no manifesto e permissão de execução. Preservar o executável anterior para rollback.

## Publicação e verificação

Após aprovação, promover o manifesto pelo GitOps e conferir a disponibilidade do Deployment. Instalar a unidade `tradevoice-access-forward.service` em `/etc/systemd/system`, recarregar o systemd e habilitar a unidade com início imediato. Verificar que a porta 18879 escuta somente no loopback da VPS e responde 401 quando acessada sem o token do Access.

Na rota de produção do Cloudflare Tunnel, alterar o Service URL para `http://127.0.0.1:18879`. Confirmar que uma nova visita exige login e que David chega diretamente à sessão conectada após o código por e-mail. Validar a chamada autorizada, áudio nas duas pontas, eventos no navegador e registro na conversa. Conferir também a rota interna usada pelo Chatwoot.

## Rollback

Em caso de falha, restaurar o Service URL anterior `http://127.0.0.1:18875`, desativar a unidade de encaminhamento dedicada e reverter o commit de infraestrutura. Verificar o rollout, a versão anterior e a sessão pelo acesso local. Essa reversão recupera o estado anterior do painel externo, inclusive sua limitação de login. O banco permanece em uso para preservar as chamadas registradas após o backup.
