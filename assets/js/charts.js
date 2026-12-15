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
  /** Escalas da linha do tempo: pixels por dia (null = espreme para caber na largura da tela) */
  const ESCALAS = {
    ajustar: { nome: 'Caber na tela', pxDia: null },
    trimestres: { nome: 'Trimestres', pxDia: 1.3 },
    meses: { nome: 'Meses', pxDia: 3.6 },
    semanas: { nome: 'Semanas', pxDia: 9 },
  };
  const TRI = m => `T${Math.floor(m / 3) + 1}`;

  /** Nomes à esquerda fixos; o desenho rola na horizontal quando a escala não cabe */
  function gantt(state, crs, { hoje = Calc.toDay(new Date().toISOString()), escala = 'meses' } = {}) {
    const rows = crs.filter(c => c.inicio != null);
    if (!rows.length) return '';
    const E = ESCALAS[escala] || ESCALAS.meses;
    let min = Math.min(...rows.map(r => r.inicio)), max = Math.max(...rows.map(r => r.fimUtil));
    const d0 = new Date(min * 864e5), d1 = new Date(max * 864e5);
    // margens até o começo e o fim dos meses (trimestres: até o começo e o fim do trimestre)
    const q = escala === 'trimestres';
    const m0 = q ? d0.getUTCMonth() - (d0.getUTCMonth() % 3) : d0.getUTCMonth();
    const m1 = q ? d1.getUTCMonth() + (2 - (d1.getUTCMonth() % 3)) : d1.getUTCMonth();
    min = Math.round(Date.UTC(d0.getUTCFullYear(), m0, 1) / 864e5);
    max = Math.round(Date.UTC(d1.getUTCFullYear(), m1 + 1, 0) / 864e5);
    const dias = max - min + 1;
    const ROW = 34, TOP = 46, LBL = 220;
    const H = TOP + rows.length * ROW + 12;
    const PLOT = E.pxDia ? Math.max(600, Math.round(dias * E.pxDia)) : 1000;
    const x = d => ((d - min) / dias) * PLOT;
    const nMeses = (d1.getUTCFullYear() - d0.getUTCFullYear()) * 12 + m1 - m0 + 1;
    let p = '';
    // faixas e rótulos
    for (let i = 0; i < nMeses; i++) {
      const y = d0.getUTCFullYear(), mi = m0 + i;
      const ms = Math.round(Date.UTC(y, mi, 1) / 864e5), me = Math.round(Date.UTC(y, mi + 1, 0) / 864e5);
      const iso = Calc.toIso(ms), mes = +iso.slice(5, 7) - 1, ano = iso.slice(2, 4);
      const largura = x(me + 1) - x(ms);
      if (q) {
        if (mes % 3 === 0) {
          const qe = Math.round(Date.UTC(y, mi + 3, 0) / 864e5);
          if ((mes / 3) % 2 === 0) p += `<rect x="${x(ms)}" y="${TOP - 6}" width="${x(qe + 1) - x(ms)}" height="${H - TOP}" class="g-band"/>`;
          p += `<text x="${x(ms) + 4}" y="${TOP - 28}" class="g-year">${TRI(mes)}/${ano}</text><line x1="${x(ms)}" x2="${x(ms)}" y1="${TOP - 40}" y2="${H}" class="g-grid strong"/>`;
        } else p += `<line x1="${x(ms)}" x2="${x(ms)}" y1="${TOP - 18}" y2="${H}" class="g-grid"/>`;
        if (largura >= 28) p += `<text x="${x(ms) + largura / 2}" y="${TOP - 12}" text-anchor="middle" class="g-month">${MESES[mes]}</text>`;
      } else if (escala === 'ajustar') {
        if (i % 2 === 0) p += `<rect x="${x(ms)}" y="${TOP - 6}" width="${largura}" height="${H - TOP}" class="g-band"/>`;
        const passo = nMeses > 30 ? 3 : nMeses > 16 ? 2 : 1;
        if (i % passo === 0) p += `<text x="${x(ms) + 3}" y="${TOP - 14}" class="g-month">${MESES[mes]}/${ano}</text>`;
        p += `<line x1="${x(ms)}" x2="${x(ms)}" y1="${TOP - 26}" y2="${H}" class="g-grid"/>`;
      } else {
        if (i % 2 === 0) p += `<rect x="${x(ms)}" y="${TOP - 6}" width="${largura}" height="${H - TOP}" class="g-band"/>`;
        if (mes === 0 || i === 0) p += `<text x="${x(ms) + 4}" y="${TOP - 30}" class="g-year">${iso.slice(0, 4)}</text>`;
        p += `<text x="${x(ms) + (escala === 'semanas' ? 4 : largura / 2)}" y="${TOP - 14}" ${escala === 'semanas' ? '' : 'text-anchor="middle"'} class="g-month">${escala === 'semanas' ? MESES[mes] + '/' + ano : MESES[mes]}</text>`;
        p += `<line x1="${x(ms)}" x2="${x(ms)}" y1="${TOP - (mes === 0 ? 42 : 26)}" y2="${H}" class="g-grid${mes === 0 ? ' strong' : ''}"/>`;
        if (escala === 'semanas') {
          // segundas-feiras: risco curto e o dia
          for (let d = ms; d <= me; d++) if (Calc.weekday(d) === 1) p += `<line x1="${x(d)}" x2="${x(d)}" y1="${TOP - 6}" y2="${H}" class="g-week"/>${d - ms > 3 ? `<text x="${x(d) + 2}" y="${TOP - 2}" class="g-day">${Calc.toIso(d).slice(8, 10)}</text>` : ''}`;
        }
      }
    }
    let lbl = '';
    rows.forEach((cr, i) => {
      const y = TOP + i * ROW;
      lbl += `<text x="${LBL - 12}" y="${y + ROW / 2 + 4}" text-anchor="end" class="g-label">${esc(cr.projeto.nome.length > 30 ? cr.projeto.nome.slice(0, 29) + '…' : cr.projeto.nome)}</text>`;
      p += `<line x1="0" x2="${PLOT}" y1="${y + ROW}" y2="${y + ROW}" class="g-row"/>`;
      cr.linhas.forEach(l => {
        if (l.inicio == null) return;
        const x1 = x(l.inicio), x2 = x(l.fim + 1);
        const tip = `${cr.projeto.nome} › ${l.modulo.nome}: ${fmtD(l.inicio)} a ${fmtD(l.fim)} · ${l.diasUteis} dia(s) útil(eis)`;
        const w = Math.max(1.5, x2 - x1 - .6);
        p += `<rect x="${x1}" y="${y + 7}" width="${w}" height="${ROW - 14}" rx="2" fill="${corModulo(state, l.modulo.id)}" data-tip="${esc(tip)}" class="g-bar"/>`;
        // nome do módulo dentro da barra quando cabe
        const nome = l.modulo.nome;
        if (E.pxDia && w > nome.length * 6.2 + 10) p += `<text x="${x1 + 5}" y="${y + ROW / 2 + 4}" class="g-in" pointer-events="none">${esc(nome)}</text>`;
      });
      const xf = x(cr.fimUtil + 1);
      p += `<path d="M${xf} ${y + 4} l5 5 -5 5 -5 -5z" class="g-ms" data-tip="${esc(`Fim de vigência de ${cr.projeto.nome}: ${fmtD(cr.fimVigencia)}${cr.fimVigencia !== cr.fimUtil ? ` (último dia útil: ${fmtD(cr.fimUtil)})` : ''}`)}"/>`;
    });
    if (hoje >= min && hoje <= max) p += `<line x1="${x(hoje)}" x2="${x(hoje)}" y1="${TOP - 26}" y2="${H}" class="g-today"/><text x="${x(hoje) + 4}" y="${H - 4}" class="g-today-t">hoje</text>`;
    const W = PLOT + 12;
    const plot = E.pxDia
      ? `<svg class="gantt-plot" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cronograma dos projetos">${p}</svg>`
      : `<svg class="gantt-plot fit" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cronograma dos projetos">${p}</svg>`;
    return `<div class="gantt2"><svg class="gantt-lbl" width="${LBL}" height="${H}" viewBox="0 0 ${LBL} ${H}" aria-hidden="true">${lbl}</svg><div class="gantt-scroll" data-scroll="gantt">${plot}</div></div>`;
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

  window.Charts = { ESCALAS, gantt, capacity, barrasModulos, legendaModulos, corModulo, mesCurto, fmtD, num, PALETA };
})();
