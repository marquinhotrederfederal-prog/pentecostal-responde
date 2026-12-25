// Contador em tempo real do Pentecostal Responde (ordem de Marcos, 2026-12-25).
// Cada navegador aberto manda um sinal de vida com um codigo anonimo de sessao;
// contamos quantos estao online agora (sinal nos ultimos 90s) e quantos
// visitantes unicos entraram hoje (dia de Sao Paulo). Sem nome, sem IP guardado.
// Estado guardado no Cache API do Cloudflare (por centro de dados, aproximado).
const KEY = "https://contador.pentecostalresponde.com.br/estado-v1";
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|preview|headless|lighthouse|pingdom|uptime|curl|wget|python|go-http/i;

function hojeSP() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

async function lerEstado(cache) {
  const hit = await cache.match(KEY);
  if (hit) {
    try { return await hit.json(); } catch (e) { /* recomeca */ }
  }
  return { dia: hojeSP(), hoje: [], online: {} };
}

async function gravarEstado(cache, estado) {
  await cache.put(KEY, new Response(JSON.stringify(estado), {
    headers: { "content-type": "application/json", "cache-control": "max-age=172800" }
  }));
}

function limpar(estado) {
  const agora = Date.now();
  if (estado.dia !== hojeSP()) { estado.dia = hojeSP(); estado.hoje = []; }
  for (const sid of Object.keys(estado.online)) {
    if (agora - estado.online[sid] > 90000) delete estado.online[sid];
  }
  return estado;
}

function resposta(estado) {
  return new Response(JSON.stringify({
    online: Object.keys(estado.online).length,
    hoje: estado.hoje.length
  }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export async function onRequest(context) {
  const { request } = context;
  const cache = caches.default;
  const estado = limpar(await lerEstado(cache));
  const ua = request.headers.get("user-agent") || "";
  if (request.method === "POST" && !BOT.test(ua)) {
    let sid = "";
    try { sid = String((await request.json()).sid || ""); } catch (e) { sid = ""; }
    if (/^[a-z0-9-]{8,64}$/i.test(sid)) {
      estado.online[sid] = Date.now();
      if (!estado.hoje.includes(sid) && estado.hoje.length < 30000) estado.hoje.push(sid);
      context.waitUntil(gravarEstado(cache, estado));
    }
  }
  return resposta(estado);
}
