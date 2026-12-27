// Contador proprio do Pentecostal Responde (2026-12-27, pode de Marcos).
//
// Roda no Cloudflare Pages do proprio dominio: um pedido so devolve
// "online agora" + "visitantes nas ultimas 24 horas".
//
// Etapa 1 (ativa): a Function soma e le os baldes hora a hora no servico
// Abacus DO LADO DO SERVIDOR, com nova tentativa, e guarda o resultado
// completo no cache da borda por 10 segundos. Leitura incompleta NUNCA
// vira zero nem soma parcial: devolve o ultimo numero bom guardado, ou
// erro 503 para a tela manter o ultimo numero bom dela. Era a leitura
// parcial no navegador (limite do servico gratuito) que fazia cada tela
// mostrar um pedaco: 76, 14, 15, 0 com a conta real em 77.
// Semente documentada: a conta NAO recomecou do zero; continua nos
// mesmos baldes (77 visitantes/24h conferidos em 27/12/2026 as 12h21 e
// de novo as 12h31, hora a hora).
//
// Etapa 2 (pronta, aguardando ativacao na conta): se o binding
// CONTADOR_DO existir (Worker + Durable Object em contador-worker/),
// a Function usa o Durable Object e o Abacus sai de cena. Sem o
// binding, nada quebra: segue a etapa 1.

const NS = "pentecostalresponde-7f3a9c";
const API = "https://abacus.jasoncameron.dev";
const CACHE_ESTADO = "https://contador.interno/estado-v1";
const FRESCOR_MS = 10000;

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

async function pegar(chave) {
  try {
    const r = await fetch(API + "/get/" + NS + "/" + chave, { cache: "no-store" });
    if (r.status === 404) return 0;
    if (!r.ok) return null;
    const d = await r.json();
    return typeof d.value === "number" ? d.value : null;
  } catch (e) {
    return null;
  }
}

async function somar(chave) {
  try {
    const r = await fetch(API + "/hit/" + NS + "/" + chave, { cache: "no-store" });
    if (!r.ok) return null;
    const d = await r.json();
    return typeof d.value === "number" ? d.value : null;
  } catch (e) {
    return null;
  }
}

const espera = (ms) => new Promise((res) => setTimeout(res, ms));

async function pegarComRetry(chave, tentativas) {
  let v = await pegar(chave);
  while (v === null && tentativas > 0) {
    await espera(400);
    v = await pegar(chave);
    tentativas--;
  }
  return v;
}

async function lerEstadoGuardado(cache) {
  try {
    const r = await cache.match(CACHE_ESTADO);
    if (!r) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}

async function guardarEstado(cache, estado) {
  try {
    await cache.put(
      CACHE_ESTADO,
      new Response(JSON.stringify(estado), {
        headers: { "content-type": "application/json", "cache-control": "max-age=3600" },
      })
    );
  } catch (e) {}
}

// Marcador de "este aparelho ja somou neste balde" no cache da borda,
// para duas abas do mesmo navegador nao contarem duas vezes.
async function jaMarcou(cache, chave) {
  try {
    return !!(await cache.match("https://contador.interno/marca/" + chave));
  } catch (e) {
    return false;
  }
}

async function marcar(cache, chave, segundos) {
  try {
    await cache.put(
      "https://contador.interno/marca/" + chave,
      new Response("1", { headers: { "cache-control": "max-age=" + segundos } })
    );
  } catch (e) {}
}

async function somaAnteriores(cache, hora) {
  // Soma das 23 horas anteriores: calculada uma vez por hora e guardada
  // no cache da borda. Sem isso seriam 26 leituras a cada pedido, o que
  // estoura o limite do servico e derruba a leitura inteira.
  const chaveCache = "https://contador.interno/anteriores-" + hora;
  try {
    const r = await cache.match(chaveCache);
    if (r) {
      const v = await r.json();
      if (typeof v.soma === "number") return v.soma;
    }
  } catch (e) {}
  const chaves = [];
  for (let i = 1; i < 24; i++) chaves.push("visitas-h-" + (hora - i));
  const valores = [];
  for (let i = 0; i < chaves.length; i += 6) {
    const lote = await Promise.all(chaves.slice(i, i + 6).map((c) => pegarComRetry(c, 3)));
    valores.push(...lote);
  }
  if (valores.some((v) => v === null)) return null;
  const soma = valores.reduce((a, b) => a + b, 0);
  try {
    await cache.put(chaveCache, new Response(JSON.stringify({ soma }), {
      headers: { "content-type": "application/json", "cache-control": "max-age=7200" },
    }));
  } catch (e) {}
  return soma;
}

async function calcular(cache) {
  const agora = Date.now();
  const balde = Math.floor(agora / 120000);
  const hora = Math.floor(agora / 3600000);
  const [onAtual, onAnterior, horaAtual, anteriores] = await Promise.all([
    pegarComRetry("online-" + balde, 3),
    pegarComRetry("online-" + (balde - 1), 3),
    pegarComRetry("visitas-h-" + hora, 3),
    somaAnteriores(cache, hora),
  ]);
  if ([onAtual, onAnterior, horaAtual, anteriores].some((v) => v === null)) return null;
  return {
    online: Math.max(onAtual, onAnterior, 1),
    visitas24: horaAtual + anteriores,
    quando: agora,
    fonte: "cloudflare-function",
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let corpo = {};
  try {
    corpo = await request.json();
  } catch (e) {}
  const id = String(corpo.id || "").slice(0, 64).replace(/[^a-zA-Z0-9-]/g, "");
  const novo24 = corpo.novo24 === true;

  // Etapa 2: Durable Object proprio, quando o binding for ativado.
  if (env && env.CONTADOR_DO) {
    try {
      const stub = env.CONTADOR_DO.get(env.CONTADOR_DO.idFromName("contador"));
      const r = await stub.fetch("https://contador.interno/", {
        method: "POST",
        body: JSON.stringify({ id, novo24 }),
      });
      if (r.ok) return json(await r.json());
    } catch (e) {}
    // Se o DO falhar, cai para a etapa 1 em vez de mostrar zero.
  }

  const cache = caches.default;
  const agora = Date.now();
  const balde = Math.floor(agora / 120000);
  const hora = Math.floor(agora / 3600000);

  // Registro (uma vez por balde de 2 min; visita nova uma vez em 24h,
  // decidido no navegador e conferido aqui pelo marcador do aparelho).
  let registrou = false;
  if (id) {
    const marcaOnline = id + "-online-" + balde;
    if (!(await jaMarcou(cache, marcaOnline))) {
      await marcar(cache, marcaOnline, 240);
      if ((await somar("online-" + balde)) !== null) registrou = true;
    }
    if (novo24) {
      const marcaDia = id + "-dia-" + Math.floor(agora / 86400000);
      if (!(await jaMarcou(cache, marcaDia))) {
        await marcar(cache, marcaDia, 90000);
        if ((await somar("visitas-h-" + hora)) !== null) registrou = true;
      }
    }
  }

  const guardado = await lerEstadoGuardado(cache);
  if (guardado && agora - guardado.quando < FRESCOR_MS) {
    return json(guardado);
  }
  const estado = await calcular(cache);
  if (estado) {
    await guardarEstado(cache, estado);
    return json(estado);
  }
  if (guardado) return json(guardado); // ultimo numero bom, nunca 0/parcial
  return json({ erro: "leitura incompleta" }, 503);
}

export async function onRequestGet(context) {
  // Leitura pura (conferencia): mesmo caminho, sem registrar visita.
  return onRequestPost({
    request: new Request(context.request.url, { method: "POST", body: "{}" }),
    env: context.env,
  });
}
