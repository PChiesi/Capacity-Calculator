/* ==========================================================================
   Importar — lê a planilha Capacity Planning e monta os dados.
   Usa a biblioteca SheetJS (vendor/xlsx.full.min.js) só para ler o arquivo, no
   próprio navegador: nada sai do computador.

   O que é lido:
     Tese ............ itens de especificação (A:B), módulos (E:F, pelas fórmulas
                       "=C2+C14" que dizem quais itens formam cada módulo) e teses (J:K)
     Cronograma ...... opções (C3 feriados Sim/Não, C4 menos de 1 dia) e fim de vigência (C6…)
     Projetos ........ reaproveitamento (D) de cada módulo de cada projeto, datas digitadas
                       (ou as datas de reserva da fórmula) e demandas com horas por dia (G)
     Calendario/Feriados  feriados
     Capacity Mensal . primeiro mês, quantidade de meses e FTE atual (linha "FTE Atual")
   Importar.ler(XLSX, workbook) → { state, avisos }
   ========================================================================== */
(function (root) {
  'use strict';

  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const compacto = s => norm(s).replace(/\([^)]*\)?/g, '').replace(/[^a-z0-9]/g, '');
  const pad = n => String(n).padStart(2, '0');

  function lerPlanilha(XLSX, wb) {
    const avisos = [];
    const aba = nome => {
      const k = wb.SheetNames.find(n => norm(n) === norm(nome));
      return k ? wb.Sheets[k] : null;
    };
    const cel = (sh, ref) => (sh && sh[ref]) || null;
    const val = (sh, ref) => { const c = cel(sh, ref); return c ? c.v : null; };
    const formula = (sh, ref) => { const c = cel(sh, ref); return c && c.f ? String(c.f) : ''; };
    /** Data de uma célula: Date (cellDates), número de série do Excel ou texto dd/mm/aaaa */
    function data(sh, ref) {
      const c = cel(sh, ref);
      if (!c || c.v == null || c.v === '') return '';
      if (c.v instanceof Date) return `${c.v.getFullYear()}-${pad(c.v.getMonth() + 1)}-${pad(c.v.getDate())}`;
      if (typeof c.v === 'number') { const d = XLSX.SSF.parse_date_code(c.v); return d ? `${d.y}-${pad(d.m)}-${pad(d.d)}` : ''; }
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(c.v).trim());
      return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : '';
    }
    /** Horas de uma célula de hora (fração do dia, Date ou "2:00") */
    function horas(sh, ref) {
      const c = cel(sh, ref);
      if (!c || c.v == null || c.v === '') return null;
      if (c.v instanceof Date) return Math.round((c.v.getHours() * 60 + c.v.getMinutes())) / 60;
      if (typeof c.v === 'number') return Math.round(c.v * 24 * 60) / 60;
      const m = /^(\d+):(\d{2})/.exec(String(c.v));
      return m ? (+m[1] * 60 + +m[2]) / 60 : null;
    }
    const dataDaFormula = f => { const m = /DATE\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})\)/i.exec(f || ''); return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : ''; };
    const linhas = sh => (sh && sh['!ref'] ? XLSX.utils.decode_range(sh['!ref']).e.r + 1 : 0);

    /* ----- Tese ----- */
    const tese = aba('Tese');
    if (!tese) throw new Error('A planilha não tem a aba "Tese".');
    const itens = {};
    for (let r = 2; r <= Math.max(21, linhas(tese)); r++) {
      const nome = val(tese, 'A' + r);
      if (nome == null || String(nome).trim() === '') continue;
      itens[r] = { nome: String(nome).trim(), dias: Number(val(tese, 'B' + r)) || 0 };
    }
    const modulos = [];
    const usados = new Set();
    for (let r = 2; r <= linhas(tese); r++) {
      const nome = val(tese, 'E' + r);
      if (nome == null || String(nome).trim() === '') continue;
      const refs = (formula(tese, 'F' + r).match(/C\$?(\d+)/g) || []).map(x => +x.replace(/\D/g, ''));
      const its = refs.filter(n => itens[n]).map(n => { usados.add(n); return { nome: itens[n].nome, dias: itens[n].dias }; });
      if (!its.length) {
        // Sem fórmula: usa o % do módulo (coluna N) sobre o total dos itens
        const total = Object.values(itens).reduce((s, x) => s + x.dias, 0);
        const pct = Number(val(tese, 'N' + r)) || Number(val(tese, 'F' + r)) || 0;
        its.push({ nome: String(nome).trim(), dias: total ? Math.round(total * pct * 100) / 100 : 0 });
      }
      modulos.push({ id: 'm' + (modulos.length + 1), nome: String(nome).trim(), ativo: true, itens: its.map((x, k) => ({ id: `i${modulos.length + 1}_${k + 1}`, ...x })) });
    }
    if (!modulos.length) {
      // Planilha sem agrupamento: cada item vira um módulo
      Object.values(itens).forEach((x, i) => modulos.push({ id: 'm' + (i + 1), nome: x.nome, ativo: true, itens: [{ id: `i${i + 1}_1`, nome: x.nome, dias: x.dias }] }));
    }
    const soltos = Object.keys(itens).filter(n => !usados.has(+n));
    if (usados.size && soltos.length) avisos.push(`${soltos.length} item(ns) da aba Tese não entram em nenhum módulo e ficaram de fora: ${soltos.map(n => itens[n].nome).join(', ')}.`);

    const teses = [];
    for (let r = 2; r <= linhas(tese); r++) {
      const nome = val(tese, 'J' + r);
      if (nome == null || String(nome).trim() === '') continue;
      const k = val(tese, 'K' + r);
      teses.push({ row: r, nome: String(nome).trim().replace(/(\S)\(/g, '$1 ('), dias: k === '' || k == null ? '' : Number(k) });
    }

    /* ----- Cronograma: opções e fim de vigência ----- */
    const cr = aba('Cronograma');
    const config = {};
    if (cr) {
      const fer = norm(val(cr, 'C3'));
      if (fer) config.calendario = fer.startsWith('sim') ? 'feriados' : 'uteis';
      const meio = norm(val(cr, 'C4'));
      if (meio) config.menorQue1 = meio.startsWith('divide') ? 'divide' : 'inteiro';
      for (let r = 6; r <= linhas(cr) && r < 6 + 200; r++) {
        const f = formula(cr, 'A' + r);
        const m = /Tese!\$?J\$?(\d+)/i.exec(f);
        const t = m ? teses.find(x => x.row === +m[1]) : teses.find(x => norm(x.nome) === norm(val(cr, 'A' + r)));
        if (t) t.fim = data(cr, 'C' + r);
        if (norm(val(cr, 'A' + r)).startsWith('se o fim') || norm(val(cr, 'A' + r)).startsWith('modulos por tese')) break;
      }
    }

    const CORES = ['#006729', '#00A3A8', '#65A518', '#003960', '#D9822B', '#2E6EA6', '#7A5195', '#C2185B', '#8D6E63', '#00897B', '#5C6BC0', '#B58900', '#46606F'];
    const projetos = teses.map((t, i) => ({ id: 'p' + (i + 1), nome: t.nome, dias: t.dias, fim: t.fim || '', cor: CORES[i % CORES.length], modulos: {}, _row: t.row }));

    /* ----- Projetos: horas, reaproveitamento, datas manuais e demandas ----- */
    const pr = aba('Projetos');
    /* Na planilha, o reaproveitamento multiplica o esforço (0,4 = o módulo pesa 40%).
       Aqui ele é a parte reaproveitada (40% reaproveitado = pesa 60%): converte 0,4 → 0,6. */
    const reapDaPlanilha = v => { const n = Number(v) || 0; return n > 0 && n < 1 ? +(1 - n).toFixed(6) : 0; };
    const demandas = [];
    let carga = null;
    if (pr) {
      const m2 = horas(pr, 'M2');
      if (m2) carga = m2;
      const modPorNome = new Map(modulos.map(m => [compacto(m.nome), m]));
      const usadas = new Set();
      let bloco = null; // { projeto }
      const nB = linhas(pr);
      for (let r = 2; r <= nB; r++) {
        const tipo = norm(val(pr, 'B' + r));
        const nome = val(pr, 'A' + r);
        if (tipo === 'projeto') {
          // Descobre a tese do bloco: pelo nome; se não der, pela fórmula da primeira etapa
          const alvo = compacto(nome);
          const temParenteses = /\(/.test(String(nome || ''));
          let cands = projetos.filter(p => !usadas.has(p.id) && compacto(p.nome) && alvo.includes(compacto(p.nome)));
          if (cands.length > 1) cands = cands.filter(p => /\(/.test(p.nome) === temParenteses).concat(cands.filter(p => /\(/.test(p.nome) !== temParenteses));
          let alvoP = cands[0] || null;
          if (!alvoP) {
            const f = formula(pr, 'E' + (r + 1));
            const m = /Tese!\$?J\$?(\d+)/i.exec(f);
            alvoP = m ? projetos.find(p => p._row === +m[1] && !usadas.has(p.id)) : null;
          }
          if (alvoP) usadas.add(alvoP.id);
          bloco = { projeto: alvoP, nome };
          continue;
        }
        if (tipo === 'etapa' && bloco && bloco.projeto) {
          const mod = modPorNome.get(compacto(val(pr, 'C' + r)));
          if (!mod) continue;
          const f = formula(pr, 'E' + r);
          const ini = f ? dataDaFormula(f) : data(pr, 'E' + r);
          const fim = f ? dataDaFormula(formula(pr, 'F' + r)) : data(pr, 'F' + r);
          bloco.projeto.modulos[mod.id] = { reap: reapDaPlanilha(val(pr, 'D' + r)), ini, fim };
          continue;
        }
        if (tipo === 'demanda') {
          const ini = data(pr, 'E' + r), fim = data(pr, 'F' + r);
          const jornada = val(pr, 'C' + r);
          if (!jornada || !ini || !fim) continue; // linhas de demanda sem datas não pesam no cálculo
          demandas.push({ id: 'd' + (demandas.length + 1), nome: String(nome || 'Demanda'), jornada: String(jornada), inicio: ini, fim, horas: horas(pr, 'G' + r) || 0, reap: reapDaPlanilha(val(pr, 'D' + r)) });
        }
      }
      const sem = projetos.filter(p => p.dias !== '' && !Object.keys(p.modulos).length).map(p => p.nome);
      if (sem.length) avisos.push(`Sem bloco na aba Projetos (sem datas digitadas nem reaproveitamento): ${sem.join(', ')}.`);
      avisos.push('As horas por dia dos módulos na aba Projetos não entram no cálculo: o esforço de cada módulo vem dos dias da Tese. As horas das demandas continuam valendo.');
    }

    /* ----- Feriados ----- */
    const feriados = [];
    const cal = aba('Calendario') || aba('Feriados');
    if (cal) for (let r = 2; r <= linhas(cal); r++) { const d = data(cal, 'A' + r); if (d) feriados.push(d); }

    /* ----- Capacity Mensal ----- */
    const cap = aba('Capacity Mensal');
    const fteAtual = {};
    if (cap) {
      const meses = [];
      for (let c = 1; c < 200; c++) {
        const ref = XLSX.utils.encode_cell({ r: 0, c });
        const d = data(cap, ref);
        if (!d) break;
        meses.push({ c, ym: d.slice(0, 7) });
      }
      if (meses.length) { config.mesInicio = meses[0].ym; config.meses = meses.length; }
      let linhaAtual = null;
      for (let r = 1; r < 30; r++) if (norm(val(cap, 'A' + (r + 1))) === 'fte atual') { linhaAtual = r; break; }
      if (linhaAtual != null) {
        const vals = meses.map(m => Number(val(cap, XLSX.utils.encode_cell({ r: linhaAtual, c: m.c }))) || 0);
        const freq = {}; vals.forEach(v => { freq[v] = (freq[v] || 0) + 1; });
        const padrao = Number(Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0] || 0);
        config.fteAtualPadrao = padrao;
        meses.forEach((m, i) => { if (vals[i] !== padrao) fteAtual[m.ym] = vals[i]; });
      }
    }
    if (carga) config.cargaDiaria = carga;

    projetos.forEach(p => { delete p._row; });
    return { state: { versao: 1, config, modulos, projetos, demandas, feriados, fteAtual }, avisos };
  }

  const Importar = { ler: lerPlanilha };
  if (typeof module !== 'undefined' && module.exports) module.exports = Importar;
  else root.Importar = Importar;
})(typeof window !== 'undefined' ? window : this);
