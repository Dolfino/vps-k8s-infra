// Run inside the Evolution container. Preview only reads provider settings.
const base = 'http://127.0.0.1:8080/chatwoot';
const name = 'WhatsApp Trade e Eventos';
const headers = { apikey: process.env.AUTHENTICATION_API_KEY, 'Content-Type': 'application/json' };
async function read(instance) {
  const response = await fetch(base + '/find/' + encodeURIComponent(instance), { headers });
  if (!response.ok) throw new Error('Evolution lookup failed: ' + response.status);
  return response.json();
}
const current = await read(name);
const reference = await read('Comercial');
const url = 'https://chatwoot.ideiasmkt.com.br';
if (!reference.enabled || reference.url !== url || String(reference.accountId) !== '1' || !reference.token) {
  throw new Error('Review the Chatwoot integration credentials for account 1');
}
if (current.enabled && (current.nameInbox !== name || current.url !== url || String(current.accountId) !== '1')) {
  throw new Error('The instance already points to a different inbox');
}
if (process.env.TRADE_APPLY === 'yes' && !current.enabled) {
  const response = await fetch(base + '/set/' + encodeURIComponent(name), {
    method: 'POST', headers,
    body: JSON.stringify({
      enabled: true, url, accountId: String(reference.accountId), token: reference.token,
      nameInbox: name, autoCreate: false, importContacts: false, importMessages: false,
      signMsg: reference.signMsg, reopenConversation: true, conversationPending: false,
      mergeBrazilContacts: true, daysLimitImportMessages: 1
    })
  });
  if (!response.ok) throw new Error('Evolution update failed: ' + response.status);
  const saved = await read(name);
  if (!saved.enabled || saved.nameInbox !== name || saved.url !== url || String(saved.accountId) !== '1' || saved.importMessages || saved.importContacts) {
    throw new Error('Evolution readback differs from requested configuration');
  }
}
console.log(process.env.TRADE_APPLY === 'yes' ? 'Integration verified' : 'Preview validated');
