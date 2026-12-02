-- Banco cf_wa_cadencia. Uma reserva em envio só pode ser cancelada pelo próprio despachante antes do POST.
CREATE OR REPLACE FUNCTION comercial_wa.cancelar_triagem(p_conversa bigint, p_item bigint DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE removidos integer;
BEGIN
  PERFORM 1 FROM comercial_wa.canal WHERE inbox=10 FOR UPDATE;
  DELETE FROM comercial_wa.fila
   WHERE inbox=10 AND conversa=p_conversa AND evento ~ '^[0-9]+$'
     AND telefone_cartao IS NULL AND texto NOT LIKE 'Olá! Este é o atendimento Comercial do Centro Fashion.%'
     AND (estado IN ('pendente','aguardando') OR (id=p_item AND estado='enviando'));
  GET DIAGNOSTICS removidos=ROW_COUNT;
  RETURN removidos;
END $$;
REVOKE ALL ON FUNCTION comercial_wa.cancelar_triagem(bigint,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION comercial_wa.cancelar_triagem(bigint,bigint) TO cf_wa_cadencia_app;
