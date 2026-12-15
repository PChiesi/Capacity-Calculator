/* ==========================================================================
   Gráficos em SVG (sem bibliotecas): Gantt do cronograma, colunas da
   Capacity mensal e barras do esforço por módulo.
   ========================================================================== */
(function () {
  'use strict';
  const esc = s => UI.esc(s);
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const fmtD = d => { if (d == null) return '—'; const s = Calc.toIso(d); return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`; };
  const mesCurto = ym => `${MESES[+ym.slice(5, 7) - 1]}/${ym.slice(2, 4)}`;
  const num = (v, d = 1) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

  /** Cor de cada módulo (pela posição na lista de módulos) */
  const PALETA = ['#006729', '#00A3A8', '#65A518', '#003960', '#D9822B', '#2E6EA6', '#7A5195', '#C2185B', '#8D6E63', '#00897B', '#5C6BC0', '#B58900', '#46606F', '#E06C75', '#1B998B', '#9C6644'];
  const corModulo = (state, id) => { const i = state.modulos.findIndex(m => m.id === id); return PALETA[(i < 0 ? 0 : i) % PALETA.length]; };

  /* ----- Gantt ----- */
  function gantt(state, crs, { hoje = Calc.toDay(new Date().toISOString()) } = {}) {
    const rows = crs.filter(c => c.inicio != null);
    if (!rows.length) return '';
    let min = Math.min(...rows.map(r => r.inicio)), max = Math.max(...rows.map(r => r.fimUtil));
    // margens até o começo e o fim dos meses
    const d0 = new Date(min * 864e5), d1 = new Date(max * 864e5);
    min = Math.round(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1) / 864e5);
    max = Math.round(Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth() + 1, 0) / 864e5);
    const LBL = 210, W = 1100, PLOT = W - LBL - 12, ROW = 34, TOP = 40;
    const H = TOP + rows.length * ROW + 10;
    const x = d => LBL + ((d - min) / (max - min + 1)) * PLOT;
    let s = `<svg class="gantt" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cronograma dos projetos">`;
    // meses
    const nMeses = (d1.getUTCFullYear() - d0.getUTCFullYear()) * 12 + d1.getUTCMonth() - d0.getUTCMonth() + 1;
    const passo = nMeses > 30 ? 3 : nMeses > 16 ? 2 : 1;
    for (let i = 0; i < nMeses; i++) {
      const ms = Math.round(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i, 1) / 864e5);
      const me = Math.round(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i + 1, 0) / 864e5);
      const ym = Calc.toIso(ms).slice(0, 7);
      if (i % 2 === 0) s += `<rect x="${x(ms)}" y="${TOP - 6}" width="${x(me + 1) - x(ms)}" height="${H - TOP}" class="g-band"/>`;
      if (i % passo === 0) s += `<text x="${x(ms) + 3}" y="${TOP - 14}" class="g-month">${mesCurto(ym)}</text>`;
      s += `<line x1="${x(ms)}" x2="${x(ms)}" y1="${TOP - 26}" y2="${H}" class="g-grid"/>`;
    }
    rows.forEach((cr, i) => {
      const y = TOP + i * ROW;
      s += `<text x="${LBL - 10}" y="${y + ROW / 2 + 4}" text-anchor="end" class="g-label"><tspan>${esc(cr.projeto.nome.length > 28 ? cr.projeto.nome.slice(0, 27) + '…' : cr.projeto.nome)}</tspan></text>`;
      cr.linhas.forEach(l => {
        if (l.inicio == null) return;
        const x1 = x(l.inicio), x2 = x(l.fim + 1);
        const tip = `${cr.projeto.nome} › ${l.modulo.nome}: ${fmtD(l.inicio)} a ${fmtD(l.fim)} · ${l.diasUteis} dia(s) útil(eis)`;
        s += `<rect x="${x1}" y="${y + 7}" width="${Math.max(1.5, x2 - x1 - .6)}" height="${ROW - 14}" rx="2" fill="${corModulo(state, l.modulo.id)}" data-tip="${esc(tip)}" class="g-bar"/>`;
      });
      // marco do fim de vigência
      const xf = x(cr.fimUtil + 1);
      s += `<path d="M${xf} ${y + 4} l5 5 -5 5 -5 -5z" class="g-ms" data-tip="${esc(`Fim de vigência de ${cr.projeto.nome}: ${fmtD(cr.fimVigencia)}${cr.fimVigencia !== cr.fimUtil ? ` (último dia útil: ${fmtD(cr.fimUtil)})` : ''}`)}"/>`;
    });
    if (hoje >= min && hoje <= max) s += `<line x1="${x(hoje)}" x2="${x(hoje)}" y1="${TOP - 26}" y2="${H}" class="g-today"/><text x="${x(hoje) + 4}" y="${H - 4}" class="g-today-t">hoje</text>`;
    s += '</svg>';
    return s;
  }

  function legendaModulos(state, ids) {
    return `<div class="legend">${state.modulos.filter(m => !ids || ids.has(m.id)).map(m => `<span><i style="background:${corModulo(state, m.id)}"></i>${esc(m.nome)}</span>`).join('')}</div>`;
  }

  /* ----- Capacity mensal: colunas empilhadas ----- */
  function capacity(cap, { modo = 'equipe' } = {}) {
    const M = cap.meses;
    if (!M.length) return '';
    const W = 1100, H = 360, L = 46, R = 12, T = 22, B = 44;
    const PW = W - L - R, PH = H - T - B;
    const serie = modo === 'projetos' ? cap.porProjeto : null;
    const topo = m => (modo === 'projetos' ? Math.max(m.necessario, m.atual) : Math.max(m.atual + m.adicional, m.necessario));
    let vmax = Math.max(1, ...M.map(topo));
    const passoY = nice(vmax / 5);
    vmax = Math.ceil(vmax / passoY) * passoY;
    const y = v => T + PH - (v / vmax) * PH;
    const bw = PW / M.length;
    let s = `<svg class="capchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="FTE por mês">`;
    for (let v = 0; v <= vmax + 1e-9; v += passoY) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="c-grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="c-axis">${num(v, passoY < 1 ? 1 : 0)}</text>`;
    M.forEach((m, i) => {
      const x0 = L + i * bw + bw * 0.16, w = bw * 0.68;
      if (modo === 'projetos') {
        let acc = 0;
        serie.forEach((p, k) => {
          const v = p.valores[m.mes] || 0;
          if (!v) return;
          s += `<rect x="${x0}" y="${y(acc + v)}" width="${w}" height="${Math.max(0, y(acc) - y(acc + v))}" fill="${p.cor || PALETA[k % PALETA.length]}" data-tip="${esc(`${p.nome} · ${mesCurto(m.mes)}: ${num(v, 2)} FTE`)}"/>`;
          acc += v;
        });
        // equipe atual como marca horizontal
        s += `<line x1="${x0 - 3}" x2="${x0 + w + 3}" y1="${y(m.atual)}" y2="${y(m.atual)}" class="c-atual" data-tip="${esc(`Equipe atual em ${mesCurto(m.mes)}: ${num(m.atual, 1)} FTE`)}"/>`;
      } else {
        const usado = Math.min(m.necessario, m.atual);
        s += `<rect x="${x0}" y="${y(m.atual)}" width="${w}" height="${y(0) - y(m.atual)}" class="c-bar-cap" data-tip="${esc(`Equipe atual em ${mesCurto(m.mes)}: ${num(m.atual, 1)} FTE`)}"/>`;
        if (usado > 0) s += `<rect x="${x0}" y="${y(usado)}" width="${w}" height="${y(0) - y(usado)}" class="c-bar-atual" data-tip="${esc(`${mesCurto(m.mes)}: ${num(usado, 2)} FTE coberto pela equipe atual (${num(m.atual, 1)})`)}"/>`;
        if (m.adicional > 0) s += `<rect x="${x0}" y="${y(m.atual + m.adicional)}" width="${w}" height="${y(m.atual) - y(m.atual + m.adicional)}" class="c-bar-add" data-tip="${esc(`FTE adicional em ${mesCurto(m.mes)}: ${num(m.adicional, 1)} (necessário ${num(m.necessario, 1)})`)}"/>`;
      }
      if (m.necessario > 0) s += `<text x="${x0 + w / 2}" y="${y(modo === 'projetos' ? topo(m) : Math.max(m.necessario, m.atual)) - 6}" text-anchor="middle" class="c-val">${num(m.necessario, m.necessario < 10 ? 1 : 0)}</text>`;
      s += `<text x="${x0 + w / 2}" y="${H - B + 16}" text-anchor="middle" class="c-axis">${mesCurto(m.mes)}</text>`;
    });
    // linha do FTE necessário
    if (modo !== 'projetos') {
      const pts = M.map((m, i) => `${L + i * bw + bw / 2},${y(m.necessario)}`).join(' ');
      s += `<polyline points="${pts}" class="c-line"/>`;
      M.forEach((m, i) => { s += `<circle cx="${L + i * bw + bw / 2}" cy="${y(m.necessario)}" r="3" class="c-dot" data-tip="${esc(`FTE necessário em ${mesCurto(m.mes)}: ${num(m.necessario, 2)}`)}"/>`; });
    }
    s += '</svg>';
    return s;
  }
  function nice(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }

  /* ----- Barras horizontais do % de cada módulo ----- */
  function barrasModulos(state, res) {
    const ativos = res.modulos.filter(x => x.ativo);
    if (!ativos.length) return '';
    const max = Math.max(...ativos.map(x => x.pct));
    return `<div class="hbars">${ativos.map(x => `<div class="hbar"><span class="hbar-l">${esc(x.modulo.nome)}</span><span class="hbar-t"><i style="width:${(x.pct / max) * 100}%;background:${corModulo(state, x.modulo.id)}"></i></span><span class="hbar-v">${num(x.pct * 100, 1)}%</span></div>`).join('')}</div>`;
  }

  window.Charts = { gantt, capacity, barrasModulos, legendaModulos, corModulo, mesCurto, fmtD, num, PALETA };
})();
