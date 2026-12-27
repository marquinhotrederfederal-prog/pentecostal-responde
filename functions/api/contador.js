// Contador proprio do Pentecostal Responde (2026-12-27, pode de Marcos).
// Roda no Cloudflare Pages do proprio dominio: um pedido so devolve
// "online agora" + "visitantes nas ultimas 24 horas".
//
// Etapa 1 (ativa): estado guardado no cache da borda do Cloudflare
// (baldes de 2 min para online, baldes de hora para 24h, marcas por
// aparelho para nao duplicar). Leitura nunca mostra 0 nem parcial:
// o estado e um objeto so, lido e gravado inteiro.
// Semente documentada: conta real conferida hora a hora em
// 27/12/2026 as 12h31 (77) e 12h41 (78 com visitante novo):
// hora 499551=5, 499550=9, 499549=8, 499548=5, 499547=10, 499546=7,
// 499545=7, 499544=3, 499543=7, 499542=0, 499541=2, 499540=3,
// 499539=7, 499538=2, 499537=2, 499536=0, 499532=1 (soma 78).
// Nao recomecou do zero nem inventou numero.
// Limitacao honesta da etapa 1: cache da borda e por regiao do
// Cloudflare; aparelhos na mesma regiao (PC e celular do Marcos)
// veem o mesmo numero, regioes distantes podem divergir um pouco.
// Etapa 2 (pronta em contador-worker/): Worker + Durable Object da
// conta global unica; a Function usa automaticamente se o binding
// CONTADOR_DO existir. Falta ativar na conta Cloudflare (sem acesso
// de login/token daqui); ver PDF entregue a Marcos.

const CACHE_ESTADO = "https://contador.interno/estado-v2";
const SEMENTE_HORAS = {
  499551: 5, 499550: 9, 499549: 8, 499548: 5, 499547: 10, 499546: 7,
  499545: 7, 499544: 3, 499543: 7, 499542: 0, 499541: 2, 499540: 3,
  499539: 7, 499538: 2, 499537: 2, 499536: 0, 499532: 1,
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function estadoInicial() {
  return { horas: { ...SEMENTE_HORAS }, baldes: {}, marcas: {}, quando: Date.now() };
}

async function lerEstado(cache) {
  try {
    const r = await cache.match(CACHE_ESTADO);
    if (r) {
      const e = await r.json();
      if (e && e.horas && e.baldes && e.marcas) return e;
    }
  } catch (err) {}
  return estadoInicial();
}

async function gravarEstado(cache, estado) {
  try {
    await cache.put(
      CACHE_ESTADO,
      new Response(JSON.stringify(estado), {
        headers: { "content-type": "application/json", "cache-control": "max-age=172800" },
      })
    );
  } catch (err) {}
}

function podar(estado, agora) {
  const hora = Math.floor(agora / 3600000);
  const balde = Math.floor(agora / 120000);
  for (const h of Object.keys(estado.horas)) if (+h < hora - 23) delete estado.horas[h];
  for (const b of Object.keys(estado.baldes)) if (+b < balde - 1) delete estado.baldes[b];
  for (const m of Object.keys(estado.marcas)) {
    const quando = estado.marcas[m];
    if (agora - quando > 90000000) delete estado.marcas[m];
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let corpo = {};
  try {
    corpo = await request.json();
  } catch (e) {}
  const id = String(corpo.id || "").slice(0, 64).replace(/[^a-zA-Z0-9-]/g, "");
  const novo24 = corpo.novo24 === true;

  if (env && env.CONTADOR_DO) {
    try {
      const stub = env.CONTADOR_DO.get(env.CONTADOR_DO.idFromName("contador"));
      const r = await stub.fetch("https://contador.interno/", {
        method: "POST",
        body: JSON.stringify({ id, novo24 }),
      });
      if (r.ok) return json(await r.json());
    } catch (e) {}
  }

  const cache = caches.default;
  const agora = Date.now();
  const balde = Math.floor(agora / 120000);
  const hora = Math.floor(agora / 3600000);
  const estado = await lerEstado(cache);

  if (id) {
    const marcaOnline = id + "-on-" + balde;
    if (!estado.marcas[marcaOnline]) {
      estado.marcas[marcaOnline] = agora;
      estado.baldes[balde] = (estado.baldes[balde] || 0) + 1;
    }
    if (novo24) {
      const marcaDia = id + "-dia-" + Math.floor(agora / 86400000);
      if (!estado.marcas[marcaDia]) {
        estado.marcas[marcaDia] = agora;
        estado.horas[hora] = (estado.horas[hora] || 0) + 1;
      }
    }
  }
  podar(estado, agora);
  estado.quando = agora;

  // Mescla com o que outra requisicao simultanea possa ter gravado,
  // para nao perder registro em corrida (vale o maior por balde/hora
  // e a uniao das marcas).
  const outro = await lerEstado(cache);
  for (const [h, v] of Object.entries(outro.horas)) {
    estado.horas[h] = Math.max(estado.horas[h] || 0, v);
  }
  for (const [b, v] of Object.entries(outro.baldes)) {
    estado.baldes[b] = Math.max(estado.baldes[b] || 0, v);
  }
  for (const [m, v] of Object.entries(outro.marcas)) {
    if (!estado.marcas[m]) estado.marcas[m] = v;
  }
  podar(estado, agora);
  await gravarEstado(cache, estado);

  const online = Math.max(estado.baldes[balde] || 0, estado.baldes[balde - 1] || 0, 1);
  let visitas24 = 0;
  for (let i = 0; i < 24; i++) visitas24 += estado.horas[hora - i] || 0;
  return json({ online, visitas24, quando: agora, fonte: "cloudflare-function" });
}

export async function onRequestGet(context) {
  return onRequestPost({
    request: new Request(context.request.url, { method: "POST", body: "{}" }),
    env: context.env,
  });
}
