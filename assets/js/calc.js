/* ==========================================================================
   Calc — o motor de cálculo do Capacity Planning (sem tela, sem navegador).
   Cronograma calculado de trás para frente a partir do fim de vigência:

   Tese ........ % de cada módulo = dias do módulo ÷ soma dos dias dos módulos
   Cronograma .. dias de cada módulo com arredondamento acumulado
                 (I = ARRED(dias × %acumulado antes), J = ARRED(dias × %acumulado até ele),
                  dias úteis = J − I, ou no mínimo 1 em "Conta 1 dia inteiro");
                 com "mínimo do módulo" (padrão), o módulo nunca fica com menos dias que os do passo 1;
                 se a proporção der menos, vale o mínimo e o projeto começa antes,
                 módulos em sequência, terminando no fim de vigência (DIATRABALHO.INTL)
   Alocação .... esforço do módulo = dias exatos do módulo no projeto × (1 − reaproveitamento), em pessoa-dias;
                 pessoas = esforço ÷ dias úteis do período (1 = uma pessoa o dia todo);
                 projeto que começaria antes do planejamento ("recuperar", padrão): o cronograma continua igual,
                 o trabalho que caía antes do planejamento vira uma linha de Recuperação entre o início do
                 planejamento e o fim de vigência (pessoas extras = esforço perdido ÷ dias que sobram);
                 "apertar": os módulos são apertados entre o início do planejamento e o fim de vigência;
                 acompanhamento depois da entrega: fases em sequência a partir do dia útil seguinte ao fim
                 de vigência; pessoas = dedicação (%), esforço = dias úteis × dedicação;
                 demandas: pessoas = horas por dia ÷ carga diária
   Capacity .... pessoas (FTE) no mês = soma, em cada linha, de pessoas × dias úteis da linha no mês
                 ÷ dias úteis do mês ÷ disponibilidade da equipe; adicional = máx(0, necessário − atual)

   Datas são números de dia (dias desde 01/01/1970, UTC) para não sofrer com fuso horário.
   Funciona no navegador (window.Calc) e no Node (require) — os testes usam o Node.
   ========================================================================== */
(function (root) {
  'use strict';

  const DAY = 86400000;

  /* ----- Datas ----- */
  /** 'AAAA-MM-DD' → número do dia (ou null) */
  function toDay(iso) {
    if (iso == null || iso === '') return null;
    if (typeof iso === 'number') return iso;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return isNaN(t) ? null : Math.round(t / DAY);
  }
  /** número do dia → 'AAAA-MM-DD' */
  function toIso(d) {
    if (d == null) return '';
    return new Date(d * DAY).toISOString().slice(0, 10);
  }
  const weekday = d => new Date(d * DAY).getUTCDay(); // 0 = domingo

  /** Calendário de trabalho: 'feriados' (seg–sex sem feriados), 'uteis' (seg–sex) ou 'corridos' (todos os dias) */
  function calendar(mode, feriados) {
    const hol = new Set((mode === 'feriados' ? feriados || [] : []).map(toDay).filter(x => x != null));
    const isWork = mode === 'corridos'
      ? () => true
      : d => { const w = weekday(d); return w !== 0 && w !== 6 && !hol.has(d); };
    /** DIATRABALHO.INTL(início, n): n dias de trabalho para frente (n > 0) ou para trás (n < 0); n = 0 devolve o próprio início */
    function workday(start, n) {
      let d = start, left = Math.abs(n);
      const step = n < 0 ? -1 : 1;
      while (left > 0) { d += step; if (isWork(d)) left--; }
      return d;
    }
    /** DIATRABALHOTOTAL.INTL(a, b): dias de trabalho entre a e b, contando os dois */
    function networkdays(a, b) {
      if (a == null || b == null) return 0;
      const sign = a <= b ? 1 : -1;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      let n = 0;
      for (let d = lo; d <= hi; d++) if (isWork(d)) n++;
      return n * sign;
    }
    return { isWork, workday, networkdays };
  }

  /** ARRED(x; 0) do Excel: metade para longe do zero, tolerando o ruído do ponto flutuante (15 dígitos) */
  function round0(x) {
    const v = +Number(x).toPrecision(15);
    return v < 0 ? -Math.floor(-v + 0.5) : Math.floor(v + 0.5);
  }

  /* ----- Tese: módulos e percentuais ----- */
  const diasModulo = m => (m.itens || []).reduce((s, it) => s + (Number(it.dias) || 0), 0);

  /** Módulos considerados num projeto, na ordem, com o % renormalizado entre eles */
  function modulosDoProjeto(state, p) {
    const sel = (p && p.modulos) || {};
    const lista = (state.modulos || []).filter(m => m.ativo !== false && !(sel[m.id] && sel[m.id].ativo === false));
    const total = lista.reduce((s, m) => s + diasModulo(m), 0);
    return lista.map(m => ({ modulo: m, dias: diasModulo(m), pct: total > 0 ? diasModulo(m) / total : 0 }));
  }

  /** Resumo da aba Tese: dias e % de cada módulo (só os ativos entram no total) */
  function resumoModulos(state) {
    const ativos = (state.modulos || []).filter(m => m.ativo !== false);
    const total = ativos.reduce((s, m) => s + diasModulo(m), 0);
    return {
      total,
      modulos: (state.modulos || []).map(m => ({
        modulo: m, dias: diasModulo(m), ativo: m.ativo !== false,
        pct: m.ativo !== false && total > 0 ? diasModulo(m) / total : 0,
      })),
    };
  }

  /* ----- Acompanhamento depois da entrega ----- */
  const dedicacao = f => { const v = Number(f.dedicacao); return v > 0 ? Math.min(1, v) : 0; };
  /** Fases de acompanhamento de um projeto, na ordem. O passo 1 dá o padrão; cada projeto pode ligar ou
      desligar a fase e ter os seus dias e a sua dedicação (p.acomp[id] = { ativo, dias, dedicacao }). */
  function fasesDoProjeto(state, p) {
    const sel = (p && p.acomp) || {};
    const vale = v => v !== '' && v != null && !isNaN(Number(v));
    return (state.acompanhamento || []).map(f => {
      const o = sel[f.id] || {};
      const ativo = o.ativo != null ? o.ativo !== false : f.ativo !== false;
      // duração: dias úteis ou data limite (o projeto pode trocar o modo do padrão)
      const modo = o.modo === 'data' || o.modo === 'dias' ? o.modo : f.modo === 'data' ? 'data' : 'dias';
      const ate = modo === 'data' ? toDay(o.modo === 'data' ? o.ate : (o.ate || f.ate)) : null;
      return { fase: f, ativo, modo, ate, dias: vale(o.dias) ? Number(o.dias) : Number(f.dias) || 0, dedicacao: dedicacao(vale(o.dedicacao) ? o : f),
        proprio: vale(o.dias) || vale(o.dedicacao) || !!o.modo || !!o.ate };
    }).filter(x => x.ativo && (x.modo === 'data' ? x.ate != null : x.dias > 0));
  }

  /* ----- Cronograma (aba Cronograma) ----- */
  function cronograma(state, p) {
    const cfg = state.config || {};
    const cal = calendar(cfg.calendario || 'uteis', state.feriados);
    const divide = cfg.menorQue1 === 'divide';
    const usaMinimo = cfg.minimoModulo !== 'nao';
    const B = Number(p.dias) > 0 ? Number(p.dias) : null;
    const mods = modulosDoProjeto(state, p);
    const out = { projeto: p, dias: B, fimVigencia: toDay(p.fim), fimUtil: null, inicio: null, diasCronograma: null, linhas: [], acompanhamento: [], fimAcompanhamento: null };
    if (B == null || !mods.length) return out;

    let acum = 0;
    const linhas = mods.map(x => {
      const I = round0(B * acum);
      acum += x.pct;
      const J = round0(B * acum);
      const E = divide ? J - I : Math.max(1, J - I);
      // mínimo do módulo: os dias informados no passo 1 (arredondados para cima)
      const minimo = Math.ceil(x.dias - 1e-9);
      if (usaMinimo && minimo > 0 && E < minimo) {
        return {
          modulo: x.modulo, pct: x.pct, diasExatos: Math.max(B * x.pct, x.dias), diasUteis: minimo, I, J, proporcao: J - I, minimo, usouMinimo: true,
          observacao: `A proporção deu ${J - I} dia${J - I === 1 ? '' : 's'}: usado o mínimo do módulo (${minimo})`,
        };
      }
      return {
        modulo: x.modulo, pct: x.pct, diasExatos: B * x.pct, diasUteis: E, I, J, proporcao: J - I, minimo, usouMinimo: false, menorQue1: J - I < 1,
        observacao: J - I >= 1 ? '' : divide ? 'Menos de 1 dia útil: divide o dia com o módulo vizinho' : 'Menos de 1 dia útil: contado como 1 dia inteiro',
      };
    });
    out.diasCronograma = linhas.reduce((s, l) => s + l.diasUteis, 0);

    if (out.fimVigencia != null) {
      const D = cal.workday(out.fimVigencia + 1, -1); // dia útil igual ou anterior ao fim de vigência
      out.fimUtil = D;
      out.inicio = cal.workday(D, -(out.diasCronograma - 1));
      let depois = out.diasCronograma;
      linhas.forEach(l => {
        depois -= l.diasUteis; // soma dos dias dos módulos que vêm depois deste
        l.fim = l.diasUteis === 0 ? cal.workday(D, -Math.max(depois - 1, 0)) : cal.workday(D, -depois);
        l.inicio = l.diasUteis === 0 ? l.fim : cal.workday(l.fim, -(l.diasUteis - 1));
      });
      // acompanhamento depois da entrega: uma fase depois da outra, a partir do dia útil seguinte ao fim de vigência
      let ultimo = D;
      out.acompanhamento = fasesDoProjeto(state, p).map(x => {
        const f = x.fase, inicio = cal.workday(ultimo, 1);
        if (x.modo === 'data') {
          // data limite: a fase vai do dia útil seguinte à anterior até o dia útil igual ou anterior à data
          const fim = cal.workday(x.ate + 1, -1);
          const dias = fim >= inicio ? cal.networkdays(inicio, fim) : 0;
          if (dias <= 0) return { fase: f, modo: 'data', ate: x.ate, diasUteis: 0, dedicacao: x.dedicacao, proprio: x.proprio, inicio: null, fim: null, aviso: 'A data limite vem antes do início da fase' };
          ultimo = fim;
          return { fase: f, modo: 'data', ate: x.ate, diasUteis: dias, dedicacao: x.dedicacao, proprio: x.proprio, inicio, fim };
        }
        const dias = Math.max(1, Math.ceil(x.dias - 1e-9));
        const fim = cal.workday(inicio, dias - 1);
        ultimo = fim;
        return { fase: f, modo: 'dias', diasUteis: dias, dedicacao: x.dedicacao, proprio: x.proprio, inicio, fim };
      });
      out.avisosAcomp = out.acompanhamento.filter(a => a.aviso);
      out.acompanhamento = out.acompanhamento.filter(a => !a.aviso);
      out.fimAcompanhamento = out.acompanhamento.length ? ultimo : null;
    }
    out.linhas = linhas;
    return out;
  }

  /* ----- Prazo do time de projetos ----- */
  /** Mesmo dia N meses antes (dia que não existe vira o último do mês) */
  function menosMeses(d, n) {
    const x = new Date(d * DAY), y = x.getUTCFullYear(), m = x.getUTCMonth() - n, dia = x.getUTCDate();
    const ult = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Math.round(Date.UTC(y, m, Math.min(dia, ult)) / DAY);
  }
  /** Compara o cronograma com o prazo dado pelo time de projetos: por padrão, os N meses (config.prazoMeses, 2)
      antes do fim de vigência; cada projeto pode ter a sua data de início (p.prazoInicio). */
  function prazoProjetos(state, cr) {
    const cfg = state.config || {};
    if (cr.fimUtil == null || cr.inicio == null || cr.projeto.semPrazo) return null; // projeto sem a faixa de prazo
    const cal = calendar(cfg.calendario || 'uteis', state.feriados);
    const n = Number(cfg.prazoMeses) >= 0 && cfg.prazoMeses !== '' ? Number(cfg.prazoMeses) : 2;
    const proprio = toDay(cr.projeto.prazoInicio);
    const base = proprio != null ? proprio : menosMeses(cr.fimVigencia, n);
    const inicio = cal.workday(base - 1, 1); // dia útil igual ou seguinte
    const dias = inicio <= cr.fimUtil ? cal.networkdays(inicio, cr.fimUtil) : 0;
    const diferenca = cr.diasCronograma - dias; // > 0: o planejado pede mais dias que o prazo
    return { inicio, dias, proprio: proprio != null, meses: n, diferenca, cabe: diferenca <= 0,
      antecedencia: cr.inicio < inicio ? cal.networkdays(cr.inicio, inicio - 1) : 0 };
  }

  /* ----- Alocação: esforço de cada módulo e pessoas necessárias ----- */
  /** Carga diária em horas (padrão 7h45). Só converte as horas por dia das demandas em pessoas. */
  const cargaDiaria = cfg => Number(cfg.cargaDiaria) || 7.75;
  /** Reaproveitamento é a parte já pronta (0 a 1): o esforço que sobra é 1 − reaproveitamento */
  const fatorReap = r => { const v = Number(r) || 0; return Math.min(1, Math.max(0, 1 - v)); };

  /** Primeiro dia do planejamento: a data escolhida ou o 1º dia do mês inicial da capacity */
  function inicioPlanejamento(cfg) {
    const d = toDay(cfg.inicioPlanejamento);
    if (d != null) return d;
    const m = /^(\d{4})-(\d{2})/.exec(cfg.mesInicio || '');
    return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, 1) / DAY) : null;
  }

  /** Janelas dos módulos de um projeto que começaria antes do planejamento, apertadas entre o início do
      planejamento e o fim de vigência, na mesma ordem e na mesma proporção. null = não precisa apertar. */
  function comprimir(cr, cal, limite) {
    if (limite == null || cr.inicio == null || cr.inicio >= limite) return null;
    const D = cr.fimUtil;
    if (D < limite) return { passado: true };
    const L0 = cal.workday(limite - 1, 1);
    const W = cal.networkdays(L0, D);
    const total = cr.diasCronograma;
    if (W <= 0 || total <= 0) return { passado: true };
    let acum = 0;
    return {
      passado: false, dias: W, fator: total / W,
      janelas: cr.linhas.map(l => {
        const a = acum; acum += l.diasUteis;
        const s = Math.min(W - 1, Math.floor((a * W) / total + 1e-9));
        const e = Math.max(s, Math.min(W - 1, Math.ceil((acum * W) / total - 1e-9) - 1));
        return { ini: cal.workday(L0, s), fim: cal.workday(L0, e) };
      }),
    };
  }

  /** Recuperação de atraso: projeto que começaria antes do planejamento, com o cronograma mantido.
      O esforço dos dias que ficaram para trás é refeito entre o início do planejamento e o fim de vigência,
      por pessoas extras. null = não está atrasado. */
  function atraso(cr, cal, limite) {
    if (limite == null || cr.inicio == null || cr.inicio >= limite) return null;
    const D = cr.fimUtil;
    const diasAtraso = cal.networkdays(cr.inicio, Math.min(D, limite - 1));
    if (D < limite) return { passado: true, diasAtraso };
    const L0 = cal.workday(limite - 1, 1);
    return { passado: false, diasAtraso, ini: L0, fim: D, dias: cal.networkdays(L0, D) };
  }

  /** Como montar as pessoas extras: n pessoas o período todo + 1 pessoa por parte dele */
  function equipeRecuperacao(esforco, dias) {
    if (!(esforco > 0) || !(dias > 0)) return { pessoas: 0, extras: 0, cheias: 0, diasResto: 0 };
    const cheias = Math.floor(esforco / dias + 1e-9);
    const diasResto = Math.ceil(esforco - cheias * dias - 1e-6);
    return { pessoas: esforco / dias, extras: cheias + (diasResto > 0 ? 1 : 0), cheias, diasResto: Math.max(0, diasResto) };
  }

  /** Todas as linhas da alocação: um projeto × módulo por linha, mais as demandas.
      Cada linha tem esforço (pessoa-dias) e "pessoas": quantas pessoas trabalham nela por dia útil do período. */
  function alocacao(state) {
    const cfg = state.config || {};
    const cal = calendar(cfg.calendario || 'uteis', state.feriados);
    const modo = cfg.antesDoInicio === 'ignorar' ? 'ignorar' : cfg.antesDoInicio === 'apertar' ? 'apertar' : 'recuperar';
    const limite = modo === 'ignorar' ? null : inicioPlanejamento(cfg);
    const linhas = [];
    (state.projetos || []).forEach(p => {
      const cr = cronograma(state, p);
      const cp = modo === 'apertar' ? comprimir(cr, cal, limite) : null;
      const at = modo === 'recuperar' ? atraso(cr, cal, limite) : null;
      let perdido = 0;
      cr.linhas.forEach((l, i) => {
        const modulo = l.modulo;
        const cfgMod = (p.modulos && p.modulos[modulo.id]) || {};
        const doCronograma = l.inicio != null;
        let ini = doCronograma ? l.inicio : toDay(cfgMod.ini);
        let fim = doCronograma ? l.fim : toDay(cfgMod.fim);
        let origem = doCronograma ? 'cronograma' : (ini != null && fim != null ? 'manual' : 'sem data');
        if (cp && cp.passado) { ini = fim = null; origem = 'antes do planejamento'; }
        else if (cp) { ini = cp.janelas[i].ini; fim = cp.janelas[i].fim; origem = 'apertado'; }
        const reap = Number(cfgMod.reap) || 0;
        // o esforço é o dia exato do módulo: o "mínimo de 1 dia" do cronograma só arruma a agenda, não cria trabalho
        const esforco = l.diasExatos * fatorReap(reap);
        let H = ini != null && fim != null ? cal.networkdays(ini, fim) : 0;
        let pessoas = H > 0 ? esforco / H : 0, esf = esforco, perdeu = 0;
        if (at && at.passado) { perdeu = esforco; ini = fim = null; H = 0; pessoas = 0; esf = 0; origem = 'antes do planejamento'; }
        else if (at && ini != null && ini < at.ini) {
          // a parte do módulo que caía antes do planejamento vai para a recuperação; o resto segue no ritmo normal
          if (fim < at.ini) { perdeu = esforco; ini = fim = null; H = 0; esf = 0; }
          else { const Hb = cal.networkdays(ini, at.ini - 1); perdeu = H > 0 ? (esforco * Hb) / H : 0; esf = esforco - perdeu; ini = at.ini; H = cal.networkdays(ini, fim); }
          origem = 'atrasado';
        }
        perdido += perdeu;
        linhas.push({
          tipo: 'Etapa', projeto: p, modulo, ini, fim, reap, diasModulo: l.diasUteis, esforco: esf, esforcoTotal: esforco, perdido: perdeu, diasUteis: H, origem,
          fatorAperto: cp && !cp.passado ? cp.fator : null, pessoas: esf > 0 && H > 0 ? pessoas : 0,
        });
      });
      // acompanhamento depois da entrega: não se recupera o que ficou antes do planejamento
      cr.acompanhamento.forEach(a => {
        let ini = a.inicio, fim = a.fim, origem = 'acompanhamento';
        if (limite != null && fim < limite) { ini = fim = null; origem = 'antes do planejamento'; }
        else if (limite != null && ini < limite) ini = cal.workday(limite - 1, 1);
        const H = ini != null ? cal.networkdays(ini, fim) : 0;
        linhas.push({ tipo: 'Acompanhamento', projeto: p, fase: a.fase, ini, fim, dedicacao: a.dedicacao, diasModulo: a.diasUteis, diasUteis: H, esforco: H * a.dedicacao, pessoas: H > 0 ? a.dedicacao : 0, origem });
      });
      if (at && !at.passado && perdido > 0) {
        const eq = equipeRecuperacao(perdido, at.dias);
        linhas.push({
          tipo: 'Recuperacao', projeto: p, ini: at.ini, fim: at.fim, esforco: perdido, diasUteis: at.dias, origem: 'recuperação',
          pessoas: eq.pessoas, extras: eq.extras, cheias: eq.cheias, diasResto: eq.diasResto, diasAtraso: at.diasAtraso, inicioCronograma: cr.inicio,
        });
      }
    });
    (state.demandas || []).forEach(d => {
      const ini = toDay(d.inicio), fim = toDay(d.fim);
      const H = ini != null && fim != null ? cal.networkdays(ini, fim) : 0;
      const pessoas = H > 0 ? ((Number(d.horas) || 0) / cargaDiaria(cfg)) * fatorReap(d.reap) : 0;
      linhas.push({
        tipo: 'Demanda', demanda: d, ini, fim, origem: H > 0 ? 'manual' : 'sem data',
        horas: Number(d.horas) || 0, reap: Number(d.reap) || 0, diasUteis: H, pessoas, esforco: pessoas * H,
      });
    });
    return linhas;
  }

  /* ----- Capacity Mensal ----- */
  /** Lista de meses 'AAAA-MM' a partir de mesInicio */
  /** Meses da capacity. Com periodo 'auto' (padrão), vai do primeiro mês até o último mês com trabalho
      (fim mais distante entre módulos, recuperação, acompanhamento e demandas), no máximo 120 meses. */
  function meses(cfg, ultimoDia) {
    if (cfg.periodo !== 'fixo' && ultimoDia != null) {
      const m0 = /^(\d{4})-(\d{2})/.exec(cfg.mesInicio || '');
      if (m0) {
        const f = toIso(ultimoDia);
        const n = (+f.slice(0, 4) - +m0[1]) * 12 + (+f.slice(5, 7) - +m0[2]) + 1;
        return meses(Object.assign({}, cfg, { periodo: 'fixo', meses: Math.max(1, Math.min(120, n)) }));
      }
    }
    const m0 = /^(\d{4})-(\d{2})/.exec(cfg.mesInicio || '') || [0, new Date().getFullYear(), String(new Date().getMonth() + 1).padStart(2, '0')];
    let y = +m0[1], m = +m0[2];
    const n = Math.max(1, Math.min(120, Number(cfg.meses) || 25));
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(`${y}-${String(m).padStart(2, '0')}`);
      m++; if (m > 12) { m = 1; y++; }
    }
    return out;
  }
  function limitesMes(ym) {
    const [y, m] = ym.split('-').map(Number);
    return { ini: Math.round(Date.UTC(y, m - 1, 1) / DAY), fim: Math.round(Date.UTC(y, m, 0) / DAY) };
  }

  /** Pessoas (FTE) que uma linha ocupa no mês: esforço que cai nos dias úteis do mês ÷ dias úteis do mês */
  function fteNoMes(l, lim, cal) {
    if (l.ini == null || l.fim == null || !l.pessoas) return 0;
    const a = Math.max(l.ini, lim.ini), b = Math.min(l.fim, lim.fim);
    if (a > b) return 0;
    const diasMes = cal.networkdays(lim.ini, lim.fim);
    return diasMes > 0 ? (l.pessoas * cal.networkdays(a, b)) / diasMes : 0;
  }

  /** Disponibilidade da equipe para o trabalho planejado (0 a 1): férias, reuniões e afins ficam de fora */
  const disponibilidade = cfg => { const v = Number(cfg.disponibilidade); return v > 0 && v <= 1 ? v : 1; };

  function capacity(state, linhas) {
    const cfg = state.config || {};
    linhas = linhas || alocacao(state);
    const cal = calendar(cfg.calendario || 'uteis', state.feriados);
    const disp = disponibilidade(cfg);
    const fins = linhas.filter(l => l.fim != null && l.pessoas > 0).map(l => l.fim);
    const lista = meses(cfg, fins.length ? Math.max(...fins) : null);
    const padrao = Number(cfg.fteAtualPadrao);
    const porProjeto = new Map();
    const rows = lista.map(ym => {
      const lim = limitesMes(ym);
      let total = 0, recup = 0, acomp = 0;
      linhas.forEach(l => {
        const v = fteNoMes(l, lim, cal) / disp;
        if (!v) return;
        total += v;
        if (l.tipo === 'Recuperacao') recup += v;
        if (l.tipo === 'Acompanhamento') acomp += v;
        const key = l.tipo === 'Demanda' ? 'demanda:' + (l.demanda.nome || 'Demandas') : (l.tipo === 'Recuperacao' ? 'recuperacao:' : 'projeto:') + l.projeto.id;
        if (!porProjeto.has(key)) porProjeto.set(key, { key, nome: l.tipo === 'Demanda' ? (l.demanda.nome || 'Demandas') : l.tipo === 'Recuperacao' ? `Recuperação: ${l.projeto.nome}` : l.projeto.nome, tipo: l.tipo, cor: l.projeto && l.projeto.cor, recuperacao: l.tipo === 'Recuperacao', valores: {} });
        const e = porProjeto.get(key);
        e.valores[ym] = (e.valores[ym] || 0) + v;
      });
      const atualRaw = state.fteAtual && state.fteAtual[ym];
      const atual = atualRaw != null && atualRaw !== '' ? Number(atualRaw) : (isNaN(padrao) ? 0 : padrao);
      return { mes: ym, necessario: total, recuperacao: recup, acompanhamento: acomp, atual, adicional: Math.max(0, total - atual) };
    });
    // Esforço que não aparece no gráfico: fora dos meses escolhidos, sem datas ou todo antes do planejamento
    const ini = limitesMes(lista[0]).ini, fim = limitesMes(lista[lista.length - 1]).fim;
    const fora = { antes: 0, depois: 0, semData: [], passado: [] };
    linhas.forEach(l => {
      if (l.tipo === 'Etapa' && l.origem === 'sem data' && l.esforco > 0 && !fora.semData.includes(l.projeto.nome)) fora.semData.push(l.projeto.nome);
      if (l.tipo === 'Etapa' && l.origem === 'antes do planejamento' && !fora.passado.includes(l.projeto.nome)) fora.passado.push(l.projeto.nome);
      if (l.ini == null || l.fim == null || !l.pessoas) return;
      if (l.ini < ini) fora.antes += l.pessoas * cal.networkdays(l.ini, Math.min(l.fim, ini - 1));
      if (l.fim > fim) fora.depois += l.pessoas * cal.networkdays(Math.max(l.ini, fim + 1), l.fim);
    });
    const picoAdicional = rows.reduce((m, r) => Math.max(m, r.adicional), 0);
    return { meses: rows, porProjeto: [...porProjeto.values()], fora, disponibilidade: disp, contratar: Math.ceil(picoAdicional - 1e-9) };
  }

  /* ----- Feriados de SP (gerador) ----- */
  /** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher) */
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return Math.round(Date.UTC(ano, mes - 1, dia) / DAY);
  }
  /** Feriados nacionais + estado e cidade de São Paulo de um ano, com o nome */
  function feriadosSP(ano) {
    const fixo = (m, d, nome) => ({ data: toIso(Math.round(Date.UTC(ano, m - 1, d) / DAY)), nome });
    const p = pascoa(ano);
    return [
      fixo(1, 1, 'Confraternização Universal'),
      fixo(1, 25, 'Aniversário de São Paulo'),
      { data: toIso(p - 48), nome: 'Carnaval (segunda)' },
      { data: toIso(p - 47), nome: 'Carnaval (terça)' },
      { data: toIso(p - 2), nome: 'Sexta-feira Santa' },
      fixo(4, 21, 'Tiradentes'),
      fixo(5, 1, 'Dia do Trabalho'),
      { data: toIso(p + 60), nome: 'Corpus Christi' },
      fixo(7, 9, 'Revolução Constitucionalista (SP)'),
      fixo(9, 7, 'Independência'),
      fixo(10, 12, 'Nossa Senhora Aparecida'),
      fixo(11, 2, 'Finados'),
      fixo(11, 15, 'Proclamação da República'),
      fixo(11, 20, 'Dia da Consciência Negra'),
      fixo(12, 25, 'Natal'),
    ].sort((a, b) => a.data.localeCompare(b.data));
  }

  const Calc = {
    toDay, toIso, weekday, calendar, round0, diasModulo, modulosDoProjeto, resumoModulos,
    cronograma, alocacao, fasesDoProjeto, prazoProjetos, menosMeses, cargaDiaria, fatorReap, inicioPlanejamento, comprimir, atraso, equipeRecuperacao, disponibilidade, capacity, meses, limitesMes, fteNoMes, pascoa, feriadosSP,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
  else root.Calc = Calc;
})(typeof window !== 'undefined' ? window : this);
