/* Automatic WhatsApp message through Meta's Cloud API, using an approved template.
   Vercel environment variables: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID (required);
   WHATSAPP_TEMPLATE (default permission_granted), WHATSAPP_LANG (en), WHATSAPP_API_VERSION (v23.0).
   Returns 'sent' (accepted by WhatsApp), 'off' (not set up), 'no_phone' or 'failed'. It never throws. */
async function sendGranted(phone, v, env = process.env, fetchFn = fetch) {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return 'off';
  if (!phone) return 'no_phone';
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetchFn('https://graph.facebook.com/' + (env.WHATSAPP_API_VERSION || 'v23.0') + '/' + env.WHATSAPP_PHONE_ID + '/messages', {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + env.WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: phone, type: 'template',
        template: {
          name: env.WHATSAPP_TEMPLATE || 'permission_granted', language: { code: env.WHATSAPP_LANG || 'en' },
          components: [{ type: 'body', parameters: [v.name, v.username, v.role, v.email, v.status].map(x => ({ type: 'text', text: String(x || '-') })) }]
        }
      })
    });
    if (r.ok) return 'sent';
    const j = await r.json().catch(() => ({}));
    console.error('[whatsapp] rejected:', r.status, j.error && j.error.code, j.error && String(j.error.message).slice(0, 160));
    return 'failed';
  } catch (e) {
    console.error('[whatsapp] could not send:', e && e.name);
    return 'failed';
  } finally { clearTimeout(timer); }
}
module.exports = { sendGranted };
