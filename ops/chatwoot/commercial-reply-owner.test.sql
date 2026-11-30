-- Run inside a transaction after installing the trigger. All probes roll back.
SAVEPOINT commercial_reply_probes;
DO $$
DECLARE
  sample public.messages%ROWTYPE;
  broker bigint;
  owner_id bigint;
  violated text;
BEGIN
  SELECT m.* INTO STRICT sample
    FROM public.messages m JOIN public.conversations c ON c.id = m.conversation_id
    WHERE c.account_id = 1 AND c.inbox_id = 10 AND c.assignee_id IN (9,10,11,12,13)
      AND m.sender_type = 'User' AND m.sender_id = c.assignee_id
      AND m.message_type = 1 AND NOT m.private
    ORDER BY m.id DESC LIMIT 1 FOR UPDATE OF c;
  owner_id := sample.sender_id;
  sample.id := -1;
  sample.source_id := NULL;
  FOREACH broker IN ARRAY ARRAY[9,10,11,12,13] LOOP
    sample.sender_id := broker;
    IF broker = owner_id THEN
      INSERT INTO public.messages SELECT sample.*;
      sample.id := sample.id - 1;
    ELSE
      BEGIN
        INSERT INTO public.messages SELECT sample.*;
        RAISE EXCEPTION 'Unexpected permission for broker %', broker;
      EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated IS DISTINCT FROM 'commercial_reply_owner' THEN RAISE; END IF;
      END;
    END IF;
  END LOOP;

  sample.sender_id := CASE WHEN owner_id = 10 THEN 12 ELSE 10 END;
  sample.private := true;
  INSERT INTO public.messages SELECT sample.*;
  sample.id := sample.id - 1;
  sample.private := false;
  UPDATE public.conversations SET assignee_id = sample.sender_id WHERE id = sample.conversation_id;
  INSERT INTO public.messages SELECT sample.*;
  sample.id := sample.id - 1;
  sample.sender_id := owner_id;
  BEGIN
    INSERT INTO public.messages SELECT sample.*;
    RAISE EXCEPTION 'Previous owner retained permission';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
    IF violated IS DISTINCT FROM 'commercial_reply_owner' THEN RAISE; END IF;
  END;
END;
$$;
ROLLBACK TO SAVEPOINT commercial_reply_probes;
RELEASE SAVEPOINT commercial_reply_probes;
