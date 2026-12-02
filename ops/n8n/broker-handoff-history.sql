-- Banco chatwoot_production. O histórico é a fonte de verdade, mesmo com webhooks fora de ordem.
CREATE OR REPLACE FUNCTION comercial_vcard.corretor_assumiu(conversa bigint)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT EXISTS (
    SELECT FROM public.conversations c JOIN public.messages m ON m.conversation_id=c.id
    WHERE c.account_id=1 AND c.inbox_id=10 AND c.display_id=conversa
      AND m.account_id=1 AND m.inbox_id=10 AND m.message_type=1 AND NOT m.private
      AND m.sender_type='User' AND m.sender_id IN (9,10,11,12,13)
      AND m.additional_attributes->>'campaign_id' IS NULL
      AND coalesce(m.content_attributes::jsonb #>> '{}','') !~ '"automation_rule_id"[[:space:]]*:'
  )
$$;
REVOKE ALL ON FUNCTION comercial_vcard.corretor_assumiu(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION comercial_vcard.corretor_assumiu(bigint) TO cf_wa_historico_leitura;
