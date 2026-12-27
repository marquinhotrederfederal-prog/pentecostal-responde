// Contador proprio - etapa 2: Worker + Durable Object (gratis no plano
// atual do Cloudflare). Pronto para ativar; enquanto o binding
// CONTADOR_DO nao existir no projeto Pages, a Function em
// functions/api/contador.js segue na etapa 1 sem quebrar nada.
//
// Semente: ao ativar, semear com os baldes hora a hora vigentes
// (77 visitantes/24h em 27/12/2026 12h31) via POST {semear:{...}}
// uma unica vez, para nao recomecar do zero nem inventar numero.

export class ContadorDO {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const corpo = await request.json().catch(() => ({}));
    const agora = Date.now();
    const balde = Math.floor(agora / 120000);
    const hora = Math.floor(agora / 3600000);
    const store = this.state.storage;

    if (corpo.semear && typeof corpo.semear === "object") {
      const ja = await store.get("semeado");
      if (!ja) {
        for (const [h, v] of Object.entries(corpo.semear)) {
          if (Number.isFinite(+h) && Number.isFinite(+v)) {
            await store.put("hora-" + h, +v);
          }
        }
        await store.put("semeado", agora);
      }
    }

    const id = String(corpo.id || "").slice(0, 64);
    if (id) {
      const marcaOnline = "on-" + id + "-" + balde;
      if (!(await store.get(marcaOnline))) {
        await store.put(marcaOnline, 1);
        const k = "balde-" + balde;
        await store.put(k, ((await store.get(k)) || 0) + 1);
      }
      if (corpo.novo24 === true) {
        const marcaDia = "dia-" + id + "-" + Math.floor(agora / 86400000);
        if (!(await store.get(marcaDia))) {
          await store.put(marcaDia, 1);
          const k = "hora-" + hora;
          await store.put(k, ((await store.get(k)) || 0) + 1);
        }
      }
    }

    const online = Math.max(
      (await store.get("balde-" + balde)) || 0,
      (await store.get("balde-" + (balde - 1))) || 0,
      1
    );
    let visitas24 = 0;
    for (let i = 0; i < 24; i++) {
      visitas24 += (await store.get("hora-" + (hora - i))) || 0;
    }
    return Response.json({ online, visitas24, quando: agora, fonte: "durable-object" });
  }
}

export default {
  async fetch() {
    return Response.json({ ok: true, servico: "contador pentecostal responde" });
  },
};
