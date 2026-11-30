-- Run with psql -v ON_ERROR_STOP=1 against chatwoot_production.
-- Account 1, WhatsApp - Comercial (10), five commercial broker accounts.
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE OR REPLACE FUNCTION public.check_commercial_reply_owner()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  current_owner bigint;
BEGIN
  -- Serialize the ownership check with concurrent conversation transfers.
  SELECT assignee_id INTO STRICT current_owner FROM public.conversations
    WHERE id = NEW.conversation_id AND account_id = NEW.account_id
    FOR SHARE;
  IF current_owner IS NOT NULL AND current_owner <> NEW.sender_id THEN
    RAISE EXCEPTION 'Esta conversa pertence a outro atendente. Transfira o atendimento antes de responder.'
      USING ERRCODE = '23514', CONSTRAINT = 'commercial_reply_owner';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER commercial_reply_owner BEFORE INSERT ON public.messages
FOR EACH ROW WHEN (
  NEW.account_id = 1 AND NEW.inbox_id = 10
  AND NEW.sender_type = 'User' AND NEW.sender_id IN (9, 10, 11, 12, 13)
  AND NEW.message_type IN (1, 3) AND NOT NEW.private
) EXECUTE FUNCTION public.check_commercial_reply_owner();
COMMIT;
