/* =========================================================================
   Capacity Calculator — Apresentação para a liderança (3 slides)
   Os principais números e impactos do planejamento atual, para defender a
   contratação de pessoas. Usa só o que está preenchido: nada é inventado.
   Os slides são formas simples (retângulo e texto) numa área de 1280 × 720,
   desenhadas na tela (HTML, que também imprime em PDF) e em PowerPoint (.pptx)
   com formas nativas e editáveis.
   ========================================================================= */
(function () {
  'use strict';
  const C = {
    g9: '062414', g7: '006729', g6: '1E7B45', lima: '65A518', g1: 'E6F1EA', g0: 'F3F8F5', r: 'E60018', r1: 'FBEAEC',
    azul: '003960', aqua: '00A3A8', ink: '1F2A24', muted: '5E6B64', gray: 'A7B1AC', line: 'DCE5DF', w: 'FFFFFF', amber: '8F5E00', amber1: 'FBF1DC',
  };
  const W = 1280, H = 720, M = 56;
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const mes = ym => `${MESES[+ym.slice(5, 7) - 1]}/${ym.slice(2, 4)}`;
  const n1 = v => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const n0 = v => Math.round(Number(v || 0)).toLocaleString('pt-BR');
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const clip = (s, w, size) => { s = String(s || ''); const n = Math.max(4, Math.floor(w / (size * 0.53))); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
  const paras = (text, o) => (typeof text === 'string' || typeof text === 'number' ? String(text).split('\n').map(l => [{ s: l }]) : Array.isArray(text[0]) ? text : [text])
    .map(runs => runs.map(r => ({ s: String(r.s), b: r.b ?? o.bold ?? false, c: r.c || o.color || C.ink, size: r.size || o.size || 14 })));

  /* ----- Números ----- */
  function model(state) {
    const linhas = Calc.alocacao(state);
    const cap = Calc.capacity(state, linhas);
    const cfg = state.config || {};
    const cal = Calc.calendar(cfg.calendario || 'uteis', state.feriados);
    const M_ = cap.meses;
    const wd = ym => { const l = Calc.limitesMes(ym); return cal.networkdays(l.ini, l.fim); };
    const pico = M_.reduce((a, m) => (!a || m.necessario > a.necessario ? m : a), null);
    const acima = M_.filter(m => m.adicional > 0.005);
    const descoberto = acima.reduce((s, m) => s + m.adicional * wd(m.mes), 0);
    const esf = t => linhas.filter(l => l.tipo === t).reduce((s, l) => s + (l.esforco || 0), 0);
    const total = linhas.reduce((s, l) => s + (l.esforco || 0), 0);
    const recs = linhas.filter(l => l.tipo === 'Recuperacao');
    const crs = state.projetos.map(p => Calc.cronograma(state, p));
    const replan = crs.filter(c => c.linhas.some(l => l.usouMinimo));
    // quem pesa no mês de pico
    const noPico = pico ? cap.porProjeto.map(p => ({ nome: p.nome, v: p.valores[pico.mes] || 0, rec: p.recuperacao, cor: p.cor })).filter(x => x.v > 0.005).sort((a, b) => b.v - a.v) : [];
    return {
      cap, meses: M_, pico, acima, descoberto, contratar: cap.contratar, total,
      etapas: esf('Etapa'), acomp: esf('Acompanhamento'), recup: esf('Recuperacao'), demandas: esf('Demanda'),
      recs, replan, noPico, nProj: crs.filter(c => c.inicio != null).length, nTotal: state.projetos.length,
      atual: pico ? pico.atual : Number(cfg.fteAtualPadrao) || 0, disp: cap.disponibilidade,
      date: new Date().toLocaleDateString('pt-BR'),
    };
  }

  function base(m, i, eyebrow, title) {
    const S = [];
    const R = (x, y, w, h, fill, o = {}) => S.push({ t: 'rect', x, y, w, h, fill, r: o.r || 0, line: o.line || null });
    const T = (x, y, w, h, text, o = {}) => S.push({ t: 'text', x, y, w, h, paras: paras(text, o), align: o.align || 'l', valign: o.valign || 't' });
    R(0, 0, W, 8, C.g7);
    T(M, 30, 900, 18, eyebrow.toUpperCase(), { size: 12, bold: true, color: C.g6 });
    T(M, 52, W - 2 * M, 72, title, { size: 28, bold: true, color: C.g9, valign: 'm' });
    R(M, 132, 56, 4, C.r);
    const per = m.meses.length ? `${mes(m.meses[0].mes)} a ${mes(m.meses[m.meses.length - 1].mes)}` : '';
    T(M + 72, 126, W - 2 * M - 72, 18, `${plural(m.nProj, 'projeto', 'projetos')} no cronograma · período ${per} · equipe atual ${n1(m.atual)} FTE${m.disp < 1 ? ` · disponibilidade ${Math.round(m.disp * 100)}%` : ''}`, { size: 13, color: C.muted, valign: 'm' });
    R(M, 676, W - 2 * M, 1, C.line);
    T(M, 684, 900, 16, `Capacity Calculator · Necessidade de pessoas · ${m.date}`, { size: 10.5, color: C.muted });
    T(W - M - 100, 684, 100, 16, `${i} / 3`, { size: 10.5, color: C.muted, align: 'r' });
    return { S, R, T };
  }
  function card(R, T, x, y, w, h, label, valor, sub, cor) {
    R(x, y, w, h, C.g0, { r: 10 }); R(x, y, 6, h, cor);
    T(x + 24, y + 16, w - 40, 16, label.toUpperCase(), { size: 11, bold: true, color: C.muted });
    T(x + 24, y + 36, w - 40, 52, valor, { size: 40, bold: true, color: cor === C.r ? C.r : C.g9, valign: 'b' });
    T(x + 24, y + 94, w - 40, h - 102, sub, { size: 12, color: C.muted });
  }

  /* Slide 1: a necessidade em números */
  function slide1(m) {
    const precisa = m.contratar > 0;
    const title = !m.pico || !m.pico.necessario ? 'Ainda não há trabalho planejado para calcular'
      : precisa ? `Precisamos de ${plural(m.contratar, 'pessoa a mais', 'pessoas a mais')} para entregar os projetos no prazo`
      : 'A equipe atual dá conta dos projetos planejados';
    const { S, R, T } = base(m, 1, 'Capacity · a necessidade', title);
    const cw = (W - 2 * M - 3 * 20) / 4;
    const cards = [
      ['Pessoas a mais no pico', precisa ? `+${m.contratar}` : '0', precisa ? `pessoas inteiras, arredondado para cima${m.pico ? ` · pico em ${mes(m.pico.mes)}` : ''}` : 'a equipe atual cobre todos os meses', precisa ? C.r : C.g6],
      ['Pico de FTE necessário', m.pico ? n1(m.pico.necessario) : '—', m.pico ? `em ${mes(m.pico.mes)}, contra ${n1(m.pico.atual)} FTE da equipe atual` : '', C.g9],
      ['Meses acima da equipe', `${m.acima.length}/${m.meses.length}`, m.acima.length ? `de ${mes(m.acima[0].mes)} a ${mes(m.acima[m.acima.length - 1].mes)}` : 'nenhum mês acima da equipe', m.acima.length ? C.r : C.g6],
      ['Trabalho sem cobertura', n0(m.descoberto), 'pessoa-dias que a equipe atual não consegue fazer', m.descoberto > 0.5 ? C.r : C.g6],
    ];
    cards.forEach((c, k) => card(R, T, M + k * (cw + 20), 168, cw, 150, ...c));
    // composição do esforço
    const bx = M, bw = W - 2 * M, by = 344;
    R(bx, by, bw, 312, C.w, { r: 10, line: C.line });
    T(bx + 24, by + 18, bw - 48, 20, 'De onde vem o esforço do período', { size: 15, bold: true });
    T(bx + 24, by + 42, bw - 48, 18, `${n0(m.total)} pessoa-dias no total, somando os projetos, o que vem depois da entrega e as demandas do dia a dia`, { size: 12, color: C.muted });
    const segs = [['Módulos dos projetos', m.etapas, C.g7], ['Recuperação de atraso', m.recup, C.r], ['Acompanhamento depois da entrega', m.acomp, C.aqua], ['Demandas do dia a dia', m.demandas, C.azul]].filter(s => s[1] > 0.05);
    let sx = bx + 24; const sw = bw - 48;
    if (!m.total) R(sx, by + 76, sw, 44, C.g1, { r: 6 });
    segs.forEach(([, v, c]) => { const w = sw * v / m.total; R(sx, by + 76, w, 44, c); if (w > 60) T(sx, by + 76, w, 44, Math.round(v / m.total * 100) + '%', { size: 15, bold: true, color: C.w, align: 'c', valign: 'm' }); sx += w; });
    segs.forEach(([l, v, c], k) => {
      const col = k % 2, row = Math.floor(k / 2), x = bx + 24 + col * (sw / 2), y = by + 140 + row * 34;
      R(x, y + 4, 12, 12, c, { r: 3 }); T(x + 22, y, 340, 20, l, { size: 13 });
      T(x + sw / 2 - 220, y, 190, 20, [{ s: n0(v), b: true }, { s: ' pessoa-dias', c: C.muted }], { size: 13, align: 'r' });
    });
    const frase = precisa
      ? `Sem reforço, ${n0(m.descoberto)} pessoa-dias ficam sem quem faça em ${plural(m.acima.length, 'mês', 'meses')}. O risco é atrasar as entregas ou sobrecarregar a equipe atual.`
      : 'Com a equipe atual, todos os meses ficam dentro da capacidade. Vale acompanhar mês a mês se entrarem projetos novos.';
    R(bx + 24, by + 222, sw, 1, C.line);
    T(bx + 24, by + 236, sw, 60, frase, { size: 14, color: precisa ? C.r : C.g6, bold: true });
    return S;
  }

  /* Slide 2: mês a mês */
  function slide2(m) {
    const title = m.acima.length ? `A falta de gente se concentra de ${mes(m.acima[0].mes)} a ${mes(m.acima[m.acima.length - 1].mes)}, com pico em ${mes(m.pico.mes)}` : 'FTE necessário mês a mês, dentro da equipe atual';
    const { S, R, T } = base(m, 2, 'Capacity · mês a mês', title);
    const cx = M, cy = 168, cw = 800, ch = 488;
    R(cx, cy, cw, ch, C.w, { r: 10, line: C.line });
    T(cx + 24, cy + 16, cw - 48, 20, 'FTE necessário × equipe atual', { size: 15, bold: true });
    const L = cx + 56, B = cy + ch - 46, PH = ch - 120, PW = cw - 56 - 24;
    const vmax = Math.max(1, ...m.meses.map(x => Math.max(x.necessario, x.atual))) * 1.12;
    const y = v => B - (v / vmax) * PH;
    [0, 0.5, 1].forEach(f => { const v = vmax / 1.12 * f; R(L, y(v), PW, 1, C.line); T(cx + 8, y(v) - 8, 40, 16, n1(v), { size: 10, color: C.muted, align: 'r' }); });
    const n = m.meses.length, bw = PW / Math.max(1, n), passo = n > 24 ? 3 : n > 12 ? 2 : 1;
    m.meses.forEach((x, k) => {
      const x0 = L + k * bw + bw * 0.15, w = bw * 0.7, cob = Math.min(x.necessario, x.atual);
      if (cob > 0) R(x0, y(cob), w, B - y(cob), C.g7);
      if (x.adicional > 0.005) R(x0, y(x.necessario), w, y(cob) - y(x.necessario), C.r);
      R(L + k * bw, y(x.atual) - 1, bw, 2, C.g9);
      if (k % passo === 0) T(L + k * bw - 6, B + 8, bw * passo + 12, 14, mes(x.mes), { size: 9.5, color: C.muted, align: n > 12 ? 'l' : 'c' });
      if (n <= 18 && x.necessario > 0.05) T(L + k * bw, y(x.necessario) - 18, bw, 14, n1(x.necessario), { size: 9.5, bold: true, color: x.adicional > 0.005 ? C.r : C.g9, align: 'c' });
    });
    const ly = cy + ch - 22;
    [[C.g7, 'Coberto pela equipe'], [C.r, 'Pessoas a mais'], [C.g9, 'Equipe atual (linha)']].forEach(([c, l], k) => { R(cx + 24 + k * 200, ly + 3, 12, 10, c, { r: 2 }); T(cx + 42 + k * 200, ly, 180, 16, l, { size: 11, color: C.muted }); });
    // quem pesa no pico
    const rx = cx + cw + 24, rw = W - M - rx;
    R(rx, cy, rw, ch, C.w, { r: 10, line: C.line });
    T(rx + 24, cy + 16, rw - 48, 20, m.pico ? `Quem pesa em ${mes(m.pico.mes)} (pico)` : 'Quem pesa no pico', { size: 15, bold: true });
    T(rx + 24, cy + 40, rw - 48, 18, m.pico ? `${n1(m.pico.necessario)} FTE necessários no mês` : '', { size: 12, color: C.muted });
    const top = m.noPico.slice(0, 8), outros = m.noPico.slice(8).reduce((s, x) => s + x.v, 0);
    const lista = outros > 0.005 ? top.concat({ nome: `Outros (${m.noPico.length - 8})`, v: outros, cor: '#A7B1AC' }) : top;
    const vm = Math.max(0.01, ...lista.map(x => x.v));
    lista.forEach((x, k) => {
      const yy = cy + 76 + k * 44, bwid = rw - 48 - 60;
      T(rx + 24, yy, rw - 48, 16, clip(x.nome, rw - 108, 12.5), { size: 12.5, color: x.rec ? C.r : C.ink });
      R(rx + 24, yy + 20, bwid, 10, C.g1, { r: 5 });
      R(rx + 24, yy + 20, Math.max(6, bwid * x.v / vm), 10, x.rec ? C.r : String(x.cor || '#006729').replace('#', ''), { r: 5 });
      T(rx + rw - 24 - 56, yy + 14, 56, 20, n1(x.v), { size: 13, bold: true, align: 'r' });
    });
    return S;
  }

  /* Slide 3: impactos e proposta */
  function slide3(m) {
    const precisa = m.contratar > 0;
    const title = precisa ? `Proposta: reforçar a equipe com ${plural(m.contratar, 'pessoa', 'pessoas')} de ${mes(m.acima[0].mes)} a ${mes(m.acima[m.acima.length - 1].mes)}` : 'Impactos do planejamento e próximos passos';
    const { S, R, T } = base(m, 3, 'Capacity · impactos e proposta', title);
    const itens = [];
    if (m.recs.length) { const t = m.recs.reduce((s, r) => s + r.extras, 0); itens.push([C.r, 'Atraso a recuperar', `${plural(m.recs.length, 'projeto começa', 'projetos começam')} atrasado. Recuperar até o fim de vigência pede ${plural(t, 'pessoa a mais', 'pessoas a mais')} (${n0(m.recup)} pessoa-dias).`]); }
    if (m.replan.length) itens.push([C.amber, 'Prazos que não cabem', `${plural(m.replan.length, 'projeto não coube', 'projetos não couberam')} nos dias informados: com o mínimo de cada módulo, ${m.replan.length === 1 ? 'ele precisa' : 'eles precisam'} começar antes (${m.replan.slice(0, 3).map(c => `${c.projeto.nome} ${c.dias}→${c.diasCronograma} dias`).join('; ')}).`]);
    if (m.acomp > 0.05) itens.push([C.aqua, 'Trabalho depois da entrega', `O acompanhamento de TI, QA, publicação e piloto soma ${n0(m.acomp)} pessoa-dias (${Math.round(m.acomp / m.total * 100)}% do esforço), que costuma ficar fora da conta.`]);
    if (m.demandas > 0.05) itens.push([C.azul, 'Demandas do dia a dia', `Sustentação e outras demandas tomam ${n0(m.demandas)} pessoa-dias no período, em paralelo aos projetos.`]);
    if (m.descoberto > 0.5) itens.push([C.r, 'Se nada mudar', `${n0(m.descoberto)} pessoa-dias ficam sem cobertura em ${plural(m.acima.length, 'mês', 'meses')}: risco de atrasar entregas ou sobrecarregar a equipe.`]);
    if (!itens.length) itens.push([C.g6, 'Sem pontos de atenção', 'Nenhum atraso a recuperar, prazo que não cabe ou mês acima da equipe.']);
    const lx = M, lw = 700;
    R(lx, 168, lw, 488, C.w, { r: 10, line: C.line });
    T(lx + 24, 186, lw - 48, 20, 'Principais impactos', { size: 15, bold: true });
    itens.slice(0, 5).forEach(([c, t, d], k) => {
      const yy = 222 + k * 86;
      R(lx + 24, yy, 6, 70, c);
      T(lx + 44, yy, lw - 92, 20, t, { size: 14, bold: true, color: c === C.amber ? C.amber : c });
      T(lx + 44, yy + 22, lw - 92, 48, d, { size: 12.5, color: C.ink });
    });
    const rx = lx + lw + 24, rw = W - M - rx;
    R(rx, 168, rw, 250, precisa ? C.g9 : C.g0, { r: 10 });
    T(rx + 24, 186, rw - 48, 16, precisa ? 'O QUE PEDIMOS' : 'SITUAÇÃO', { size: 11, bold: true, color: precisa ? 'CFE6D7' : C.muted });
    T(rx + 24, 210, rw - 48, 60, precisa ? `+${m.contratar}` : 'OK', { size: 48, bold: true, color: precisa ? C.w : C.g6, valign: 'm' });
    T(rx + 24, 276, rw - 48, 130, precisa
      ? `${plural(m.contratar, 'pessoa', 'pessoas')} de ${mes(m.acima[0].mes)} a ${mes(m.acima[m.acima.length - 1].mes)}, para cobrir o pico de ${n1(m.pico.necessario)} FTE contra ${n1(m.pico.atual)} da equipe atual.`
      : `A equipe de ${n1(m.atual)} FTE cobre o pico de ${m.pico ? n1(m.pico.necessario) : '0'} FTE.`, { size: 14, color: precisa ? C.w : C.ink });
    R(rx, 434, rw, 222, C.g0, { r: 10 });
    T(rx + 24, 452, rw - 48, 16, 'PRÓXIMOS PASSOS', { size: 11, bold: true, color: C.muted });
    const passos = precisa
      ? ['Validar as premissas: dias por módulo, fins de vigência e dedicação do acompanhamento.', `Aprovar o reforço de ${plural(m.contratar, 'pessoa', 'pessoas')} para o período.`, 'Revisar a capacity todo mês e ajustar conforme os projetos mudarem.']
      : ['Manter as premissas atualizadas a cada projeto novo.', 'Revisar a capacity todo mês.', 'Usar a folga para antecipar ou absorver novas demandas.'];
    passos.forEach((p, k) => { T(rx + 24, 478 + k * 56, 24, 20, `${k + 1}`, { size: 14, bold: true, color: C.g7 }); T(rx + 48, 478 + k * 56, rw - 72, 52, p, { size: 12.5 }); });
    return S;
  }

  const slides = st => { const m = model(st); return [slide1(m), slide2(m), slide3(m)]; };

  /* ================= Cronograma para a diretoria ================= */
  const dd = d => (d == null ? '—' : Charts.fmtD(d));
  const hex = c => String(c || '#006729').replace('#', '').slice(0, 6).toUpperCase();
  function modelCron(state) {
    const crs = state.projetos.map(p => Calc.cronograma(state, p));
    const ok = crs.filter(c => c.inicio != null);
    const ordem = new Map((state.blocos || []).map((b, i) => [b.id, i]));
    const reapDe = nome => { const b = (state.blocos || []).find(x => x.nome === nome); return b ? b.reap || '' : ''; };
    const nomeBloco = p => { const b = (state.blocos || []).find(x => x.id === p.bloco); return b ? b.nome : ''; };
    const idx = c => (ordem.has(c.projeto.bloco) ? ordem.get(c.projeto.bloco) : 1e6);
    const lista = ok.map((c, i) => [c, i]).sort((a, b) => idx(a[0]) - idx(b[0]) || a[1] - b[1]).map(x => {
      const c = x[0]; return { cr: c, pz: Calc.prazoProjetos(state, c), bloco: nomeBloco(c.projeto) };
    });
    const agrupa = lista.some(x => x.bloco);
    const fora = lista.filter(x => x.pz && !x.pz.cabe).sort((a, b) => b.pz.diferenca - a.pz.diferenca);
    const prod = lista.reduce((s, x) => s + (Number(x.cr.projeto.produtos) || 0), 0);
    const comProd = lista.filter(x => x.cr.projeto.produtos !== '' && x.cr.projeto.produtos != null).length;
    const sis = t => lista.filter(x => x.cr.projeto.sistema === t);
    const ini = lista.length ? Math.min(...lista.map(x => Math.min(x.cr.inicio, x.pz ? x.pz.inicio : x.cr.inicio))) : null;
    const fim = lista.length ? Math.max(...lista.map(x => Math.max(x.cr.fimUtil, x.cr.fimAcompanhamento || 0))) : null;
    const blocos = [];
    lista.forEach(x => { let b = blocos.find(y => y.nome === x.bloco); if (!b) blocos.push(b = { nome: x.bloco, reap: reapDe(x.bloco), itens: [] }); b.itens.push(x); });
    const meses = Number(state.config.prazoMeses ?? 2);
    return { lista, agrupa, reapDe, temReap: (state.blocos || []).some(b => b.reap), fora, prod, comProd, core: sis('core'), cotador: sis('cotador'), ini, fim, blocos, meses, nTotal: state.projetos.length,
      st: state, date: new Date().toLocaleDateString('pt-BR') };
  }
  const prazoDesc = m => `Prazo do time de projetos: ${plural(m.meses, 'mês', 'meses')} antes do fim de vigência${m.lista.some(x => x.pz && x.pz.proprio) ? ' (ou a data própria do projeto)' : ''}`;
  function baseC(m, i, n, eyebrow, title) {
    const S = [];
    const R = (x, y, w, h, fill, o = {}) => S.push({ t: 'rect', x, y, w, h, fill, r: o.r || 0, line: o.line || null });
    const T = (x, y, w, h, text, o = {}) => S.push({ t: 'text', x, y, w, h, paras: paras(text, o), align: o.align || 'l', valign: o.valign || 't', nowrap: !!o.nowrap });
    R(0, 0, W, 8, C.g7);
    T(M, 30, 900, 18, eyebrow.toUpperCase(), { size: 12, bold: true, color: C.g6 });
    T(M, 52, W - 2 * M, 72, title, { size: 28, bold: true, color: C.g9, valign: 'm' });
    R(M, 132, 56, 4, C.r);
    T(M + 72, 126, W - 2 * M - 72, 18, `${plural(m.lista.length, 'projeto', 'projetos')} no cronograma${m.ini != null ? ` · ${dd(m.ini)} a ${dd(m.fim)}` : ''} · ${prazoDesc(m)}`, { size: 13, color: C.muted, valign: 'm' });
    R(M, 676, W - 2 * M, 1, C.line);
    T(M, 684, 900, 16, `Capacity Calculator · Cronograma para a diretoria · ${m.date}`, { size: 10.5, color: C.muted });
    T(W - M - 100, 684, 100, 16, `${i} / ${n}`, { size: 10.5, color: C.muted, align: 'r' });
    return { S, R, T };
  }
  const SIS = { core: 'Só core', cotador: 'Core + cotador' };
  const sisTxt = p => SIS[p.sistema] || '—';
  const prodTxt = p => (p.produtos === '' || p.produtos == null ? '—' : String(p.produtos));
  const situ = pz => (!pz ? ['Sem prazo', C.muted] : pz.cabe ? [pz.diferenca < 0 ? `Cabe (sobram ${-pz.diferenca})` : 'Cabe no prazo', C.g7] : [`${pz.diferenca} dias a mais`, C.r]);

  /* Resumo */
  function cronResumo(m, i, n) {
    const nf = m.fora.length, nOk = m.lista.filter(x => x.pz && x.pz.cabe).length, nPz = m.lista.filter(x => x.pz).length;
    const title = !m.lista.length ? 'Ainda não há projetos no cronograma'
      : nf === 0 ? `Os ${plural(m.lista.length, 'projeto cabe', 'projetos cabem')} no prazo dado pelo time de projetos`.replace('Os 1 projeto', 'O projeto')
      : `${nf} de ${plural(m.lista.length, 'projeto', 'projetos')} ${nf === 1 ? 'pede' : 'pedem'} mais tempo que o prazo do time de projetos`;
    const { S, R, T } = baseC(m, i, n, 'Cronograma · resumo', title);
    const cw = (W - 2 * M - 3 * 20) / 4, cy = 168;
    const maior = m.fora[0];
    card(R, T, M, cy, cw, 150, 'Projetos no cronograma', String(m.lista.length), m.nTotal > m.lista.length ? `de ${m.nTotal} cadastrados (${m.nTotal - m.lista.length} sem fim de vigência ou dias)` : (m.agrupa ? `em ${plural(m.blocos.length, 'bloco', 'blocos')}` : 'todos calculados'), C.g7);
    card(R, T, M + (cw + 20), cy, cw, 150, 'Dentro do prazo', nPz ? `${nOk}/${nPz}` : '—', nPz < m.lista.length && !nf ? `${plural(m.lista.length - nPz, 'projeto', 'projetos')} sem prazo do time` : nf ? `${plural(nf, 'projeto precisa', 'projetos precisam')} começar antes do prazo dado` : 'todos cabem na janela do time de projetos', nf ? C.r : C.g7);
    card(R, T, M + 2 * (cw + 20), cy, cw, 150, 'Maior diferença', maior ? `+${maior.pz.diferenca}` : '0', maior ? `dias úteis em ${clip(maior.cr.projeto.nome, cw - 60, 12)}` : 'nenhum projeto passa do prazo', maior ? C.r : C.g7);
    card(R, T, M + 3 * (cw + 20), cy, cw, 150, 'Produtos considerados', m.comProd ? String(m.prod) : '—', m.comProd ? `${plural(m.core.length, 'projeto', 'projetos')} só core · ${m.cotador.length} com cotador` : 'informe a quantidade de produtos no cronograma', C.azul);
    // por bloco
    const ty = cy + 180, cols = [['Bloco', 220, 'l'], ['Reaproveitamento', 180, 'c'], ['Projetos', 90, 'c'], ['Produtos', 90, 'c'], ['Só core', 90, 'c'], ['Com cotador', 110, 'c'], ['Início', 120, 'c'], ['Fim de vigência', 130, 'c'], ['Dentro do prazo', 138, 'c']];
    T(M, ty, 600, 22, m.agrupa ? 'Por bloco' : 'Visão geral', { size: 15, bold: true });
    let x = M; R(M, ty + 30, W - 2 * M, 30, C.g9, { r: 6 });
    cols.forEach(([t, w, a]) => { T(x + 12, ty + 30, w - 24, 30, t, { size: 11.5, bold: true, color: C.w, valign: 'm', align: a }); x += w; });
    const blocos = m.agrupa ? m.blocos : [{ nome: 'Todos os projetos', itens: m.lista }];
    const maxL = 7, mostrar = blocos.slice(0, maxL);
    mostrar.forEach((b, k) => {
      const y = ty + 64 + k * 34; if (k % 2 === 0) R(M, y, W - 2 * M, 34, C.g0);
      const it = b.itens, okb = it.filter(z => z.pz && z.pz.cabe).length, npb = it.filter(z => z.pz).length;
      const vals = [b.nome || 'Sem bloco', b.reap === 'sim' ? 'Com reaproveitamento' : b.reap === 'nao' ? 'Sem reaproveitamento' : '—', String(it.length), it.some(z => z.cr.projeto.produtos !== '' && z.cr.projeto.produtos != null) ? String(it.reduce((s, z) => s + (Number(z.cr.projeto.produtos) || 0), 0)) : '—',
        String(it.filter(z => z.cr.projeto.sistema === 'core').length), String(it.filter(z => z.cr.projeto.sistema === 'cotador').length),
        dd(Math.min(...it.map(z => z.cr.inicio))), dd(Math.max(...it.map(z => z.cr.fimUtil))), npb ? `${okb}/${npb}` : '—'];
      let xx = M; cols.forEach(([, w, a], j) => { T(xx + 12, y, w - 24, 34, j === 0 ? clip(vals[j], w - 24, 13) : vals[j], { size: j === 1 ? 12 : 13, bold: j === 0 || j === 8 || (j === 1 && !!b.reap), valign: 'm', align: a, color: j === 8 && okb < npb ? C.r : j === 1 ? (b.reap === 'sim' ? C.g7 : b.reap === 'nao' ? C.amber : C.muted) : C.ink }); xx += w; });
    });
    if (blocos.length > maxL) T(M, ty + 64 + maxL * 34 + 6, 600, 16, `+ ${blocos.length - maxL} blocos no detalhe dos próximos slides`, { size: 11, color: C.muted });
    return S;
  }

  /* Linha do tempo: sempre um slide só (as linhas se ajustam à quantidade de projetos) */
  function cronTimeline(m, itens, i, n, pag, nLinhas) {
    const { S, R, T } = baseC(m, i, n, `Cronograma · linha do tempo${pag ? ` (${pag})` : ''}`, m.fora.length ? 'Planejado na ferramenta × prazo do time de projetos' : 'Linha do tempo dos projetos, dentro do prazo do time de projetos');
    const nProj = itens.filter(x => x.cr).length, temAc = itens.some(x => x.cr && x.cr.acompanhamento.length);
    // legenda completa (prazo, fim de vigência, todos os módulos e fases), quebrando linha
    const mods = [...new Map(itens.filter(x => x.cr).flatMap(x => x.cr.linhas.map(l => [l.modulo.id, l.modulo]))).values()];
    const fases = [...new Map(itens.filter(x => x.cr).flatMap(x => x.cr.acompanhamento.filter(a => a.diasUteis).map(a => [a.fase.id, a.fase]))).values()];
    const legItens = [[C.azul, 'Prazo do time de projetos (cabe)'], [C.r, 'Prazo do time de projetos (não cabe)'], [C.g9, 'Fim de vigência']]
      .concat(mods.map(md => [hex(Charts.corModulo(m.st, md.id)), md.nome]), fases.map(f => [hex(Charts.corFase(m.st, f.id)), `${f.nome} (depois da entrega)`, true]));
    const legLinhas = [[]]; let lw = 0;
    legItens.forEach(it => { const w = 24 + it[1].length * 5.5; if (lw + w > W - 2 * M && legLinhas[legLinhas.length - 1].length) { legLinhas.push([]); lw = 0; } legLinhas[legLinhas.length - 1].push([it[0], it[1], !!it[2], w]); lw += w + 10; });
    const legH = legLinhas.length * 17 + 6;
    const top = 160, baseY = top + 50, fimY = 668 - legH;
    const ROW = Math.max(8, Math.min(36, (fimY - baseY) / Math.max(1, nLinhas || itens.length)));
    const fs = Math.max(6.5, Math.min(13, ROW * 0.45)), fsS = Math.max(6, Math.min(11.5, ROW * 0.38));
    // colunas da esquerda no tamanho do maior nome
    const maiorNome = Math.max(8, ...m.lista.map(x => String(x.cr.projeto.nome).length));
    const cN = Math.round(Math.max(110, Math.min(230, maiorNome * fs * 0.56 + 10)));
    const cP = 60, cS = Math.round(Math.max(78, Math.min(104, 15 * fsS * 0.6 + 10)));
    const x0 = M, L = x0 + cN + cP + cS + 8, Rr = W - M;
    const span = Math.max(1, m.fim - m.ini + 1), X = d => L + (d - m.ini) / span * (Rr - L);
    // cabeçalho: anos (faixa) e todos os meses
    T(x0, top + 22, cN, 26, 'Projeto', { size: 11, bold: true, color: C.muted, valign: 'm' });
    T(x0 + cN, top + 22, cP, 26, 'Produtos', { size: 11, bold: true, color: C.muted, valign: 'm', align: 'c' });
    T(x0 + cN + cP, top + 22, cS, 26, 'Sistema', { size: 11, bold: true, color: C.muted, valign: 'm', align: 'c' });
    const d0 = new Date(m.ini * 86400000), meses = [];
    for (let y = d0.getUTCFullYear(), mm = d0.getUTCMonth(); ; mm++) {
      const yy = y + Math.floor(mm / 12), mo = ((mm % 12) + 12) % 12, t = Math.round(Date.UTC(yy, mo, 1) / 86400000);
      if (t > m.fim) break;
      meses.push({ a: Math.max(t, m.ini), b: Math.min(Math.round(Date.UTC(yy, mo + 1, 1) / 86400000), m.fim + 1), ano: yy, mo });
    }
    const anos = [];
    meses.forEach(q => { const a = anos[anos.length - 1]; if (a && a.ano === q.ano) a.b = q.b; else anos.push({ ano: q.ano, a: q.a, b: q.b }); });
    const gridH = itens.length * ROW + 4;
    anos.forEach((a, k) => {
      const xa = X(a.a), xb = X(a.b);
      R(xa, top, xb - xa - 1, 22, k % 2 ? C.g7 : C.g9);
      if (xb - xa > 30) T(xa, top, xb - xa - 1, 22, String(a.ano), { size: 12, bold: true, color: C.w, align: 'c', valign: 'm' });
      if (k % 2) R(xa, baseY, xb - xa, gridH, C.g0);
    });
    const MW = (Rr - L) / Math.max(1, meses.length);
    const INI = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
    meses.forEach(q => {
      const xa = X(q.a), xb = X(q.b), w = xb - xa;
      R(xa, top + 24, 1, 22 + gridH + 4, q.mo === 0 ? C.gray : C.line);
      const lab = MW >= 24 ? MESES[q.mo] : INI[q.mo];
      if (w >= 7) T(xa, top + 24, w, 22, lab, { size: MW >= 24 ? 10 : 8.5, bold: true, color: C.g9, align: 'c', valign: 'm' });
    });
    R(x0, baseY - 2, W - 2 * M, 1.5, C.gray);
    itens.forEach((it, k) => {
      const y = baseY + k * ROW;
      if (it.grupo !== undefined) {
        // faixa do bloco atravessa a linha do tempo (a linha do bloco não tem barras); nome nas colunas da esquerda, tag no começo da linha do tempo
        R(x0, y + 1, Rr - x0, ROW - 2, C.g1, { r: 3 });
        const txt = `${(it.grupo || 'Sem bloco').toUpperCase()}  ·  ${plural(it.n, 'projeto', 'projetos')}${it.cont ? ' (cont.)' : ''}`;
        T(x0 + 6, y + 1, L - x0 - 14, ROW - 2, clip(txt, L - x0 - 14, fs * 1.15), { size: fs * 0.95, bold: true, color: C.g7, valign: 'm', nowrap: true });
        if (it.reap) { const tt = it.reap === 'sim' ? 'Com reaproveitamento' : 'Sem reaproveitamento', ts = Math.max(7, fs * 0.85), tw = Math.round(tt.length * ts * 0.62 + 18), hh = Math.max(9, ROW - 6);
          R(L + 6, y + (ROW - hh) / 2, tw, hh, it.reap === 'sim' ? C.g7 : C.amber, { r: Math.min(7, hh / 2) });
          // caixa de texto mais alta que a pílula e um pouco acima do centro: no PowerPoint a linha do Arial fica baixa
          T(L + 6, y + ROW / 2 - hh / 2 - 6 - ts * 0.14, tw, hh + 12, tt, { size: ts, bold: true, color: C.w, align: 'c', valign: 'm', nowrap: true }); }
        return;
      }
      const { cr, pz } = it, p = cr.projeto;
      T(x0, y, cN - 8, ROW, clip(p.nome, cN - 8, fs), { size: fs, bold: true, valign: 'm' });
      T(x0 + cN, y, cP, ROW, prodTxt(p), { size: fs, valign: 'm', align: 'c' });
      T(x0 + cN + cP, y, cS, ROW, sisTxt(p), { size: fsS, valign: 'm', align: 'c', color: p.sistema === 'cotador' ? C.azul : C.ink, bold: p.sistema === 'cotador' });
      const bt = Math.max(2.5, ROW * 0.2), barY = y + bt + 2, barH = Math.max(3, ROW - bt - 6);
      cr.linhas.forEach(l => { if (l.inicio == null || l.diasUteis <= 0) return; const a = X(l.inicio), b = X(l.fim + 1); R(a, barY, Math.max(1.2, b - a - 0.4), barH, hex(Charts.corModulo(m.st, l.modulo.id))); });
      cr.acompanhamento.forEach(a => { if (a.inicio == null || !a.diasUteis) return; const xa = X(a.inicio), xb = X(a.fim + 1); R(xa, barY + barH * 0.3, Math.max(1.2, xb - xa - 0.4), barH * 0.4, hex(Charts.corFase(m.st, a.fase.id))); });
      // prazo do time de projetos: faixa grossa em cima da barra
      if (pz) { const a = X(pz.inicio), b = X(cr.fimUtil + 1), cor = pz.cabe ? C.azul : C.r; R(a, y + 1, Math.max(3, b - a), bt, cor); R(a, y + 1, 3, bt + barH * 0.6, cor); R(b - 3, y + 1, 3, bt + barH * 0.6, cor); }
      const xf = X(cr.fimUtil + 1); R(xf - 1.5, y + 1, 3, ROW - 3, C.g9);
    });
    const ly = baseY + itens.length * ROW + 8;
    legLinhas.forEach((ln, k) => { let lx = x0; ln.forEach(([c, t, fina, w]) => { const yy = ly + k * 17; R(lx, yy + (fina ? 6 : 3), 12, fina ? 4 : 10, c, { r: 2 }); T(lx + 17, yy, w - 17, 16, t, { size: 10, color: C.muted, valign: 'm' }); lx += w + 10; }); });
    return S;
  }

  /* Tabela comparativa (uma página) */
  function cronTabela(m, itens, i, n, pag) {
    const { S, R, T } = baseC(m, i, n, `Cronograma · comparativo${pag ? ` (${pag})` : ''}`, 'Tempo planejado na ferramenta × prazo dado pelo time de projetos');
    const cols = [['Projeto', 232, 'l'], ['Bloco', 140, 'l'], ['Produtos', 82, 'c'], ['Sistema', 120, 'c'], ['Dias planejados', 98, 'c'], ['Início planejado', 104, 'c'], ['Início do prazo', 104, 'c'], ['Dias do prazo', 84, 'c'], ['Situação', 204, 'c']];
    const ty = 168; let x = M;
    R(M, ty, W - 2 * M, 34, C.g9, { r: 6 });
    cols.forEach(([t, w, a]) => { T(x + 8, ty, w - 16, 34, t, { size: 11, bold: true, color: C.w, valign: 'm', align: a }); x += w; });
    itens.forEach((it, k) => {
      const y = ty + 38 + k * 34; if (k % 2 === 0) R(M, y, W - 2 * M, 34, C.g0);
      const { cr, pz } = it, p = cr.projeto, [st, cor] = situ(pz);
      const vals = [clip(p.nome, 216, 13), clip(it.bloco || '—', 124, 12), prodTxt(p), sisTxt(p), String(cr.diasCronograma), dd(cr.inicio), pz ? dd(pz.inicio) + (pz.proprio ? '*' : '') : '—', pz ? String(pz.dias) : '—', st];
      let xx = M; cols.forEach(([, w, a], j) => { T(xx + 8, y, w - 16, 34, vals[j], { size: j === 1 || j === 3 ? 12 : 13, bold: j === 0 || j === 8, valign: 'm', align: a, color: j === 8 ? cor : j === 5 && pz && !pz.cabe ? C.r : C.ink }); xx += w; });
    });
    if (m.lista.some(x => x.pz && x.pz.proprio)) T(M, ty + 38 + itens.length * 34 + 8, 700, 14, '* data de início própria do projeto, informada no cronograma.', { size: 10.5, color: C.muted });
    return S;
  }

  /* Pontos de atenção */
  function cronAtencao(m, i, n) {
    const nf = m.fora.length;
    const { S, R, T } = baseC(m, i, n, 'Cronograma · pontos de atenção', nf ? `${plural(nf, 'projeto precisa', 'projetos precisam')} de mais prazo ou de reforço na equipe` : 'Todos os projetos cabem no prazo: próximos passos');
    const lw = 700, top = 168;
    R(M, top, lw, 488, C.w, { r: 10, line: C.line });
    T(M + 24, top + 16, lw - 48, 20, nf ? 'Projetos que passam do prazo do time de projetos' : 'Folga de cada projeto no prazo', { size: 15, bold: true });
    const lst = (nf ? m.fora : m.lista.filter(x => x.pz).sort((a, b) => (a.pz ? a.pz.diferenca : 0) - (b.pz ? b.pz.diferenca : 0)).reverse()).slice(0, 9);
    const vmax = Math.max(1, ...lst.map(x => Math.abs(x.pz ? x.pz.diferenca : 0)));
    lst.forEach((x, k) => {
      const y = top + 52 + k * 46, d = x.pz ? x.pz.diferenca : 0, bx = M + 24 + 330, bw = lw - 24 - 110 - (bx - M);
      T(M + 24, y, 320, 16, clip(x.cr.projeto.nome, 320, 13), { size: 13, bold: true });
      T(M + 24, y + 19, 320, 14, `${x.cr.diasCronograma} dias planejados · prazo de ${x.pz ? x.pz.dias : '—'} dias${x.cr.projeto.sistema ? ' · ' + sisTxt(x.cr.projeto) : ''}`, { size: 10.5, color: C.muted });
      R(bx, y + 10, bw, 12, C.g1, { r: 6 }); R(bx, y + 10, Math.max(6, bw * Math.abs(d) / vmax), 12, d > 0 ? C.r : C.g7, { r: 6 });
      T(M + lw - 24 - 100, y + 5, 100, 22, d > 0 ? `+${d} dias` : d < 0 ? `sobram ${-d}` : 'no limite', { size: 14, bold: true, color: d > 0 ? C.r : C.g7, align: 'r' });
    });
    if ((nf ? m.fora : m.lista).length > 9) T(M + 24, top + 52 + 9 * 46, lw - 48, 14, `+ ${(nf ? m.fora : m.lista).length - 9} projetos na tabela comparativa`, { size: 11, color: C.muted });
    const rx = M + lw + 24, rw = W - M - rx;
    R(rx, top, rw, 488, C.g9, { r: 10 });
    T(rx + 28, top + 22, rw - 56, 20, 'O QUE ISSO SIGNIFICA', { size: 12, bold: true, color: C.lima });
    const tot = m.fora.reduce((s, x) => s + x.pz.diferenca, 0);
    const pontos = nf ? [
      [`${plural(tot, 'dia útil', 'dias úteis')} a mais, somando os projetos fora do prazo.`],
      [`O fim de vigência não muda: para caber, o trabalho começa antes do início dado pelo time de projetos.`],
      ['Caminhos: antecipar o início, negociar a janela com o time de projetos ou reforçar a equipe nos meses de sobreposição.'],
      [m.comProd ? `${m.prod} produtos considerados, ${m.cotador.length} ${m.cotador.length === 1 ? 'projeto tem' : 'projetos têm'} cotador além do core.` : 'Informe a quantidade de produtos para dimensionar o esforço por produto.'],
    ] : [
      ['Todos os projetos cabem na janela dada pelo time de projetos.'],
      ['A folga de cada projeto aparece ao lado: quanto menor, maior o risco de atraso.'],
      [m.comProd ? `${m.prod} produtos considerados, ${m.cotador.length} ${m.cotador.length === 1 ? 'projeto tem' : 'projetos têm'} cotador além do core.` : 'Informe a quantidade de produtos para dimensionar o esforço por produto.'],
    ];
    pontos.forEach(([t], k) => { const y = top + 60 + k * 100; R(rx + 28, y + 4, 10, 10, C.lima, { r: 5 }); T(rx + 50, y, rw - 78, 90, t, { size: 15, color: C.w }); });
    return S;
  }

  function slidesCronograma(st) {
    const m = modelCron(st);
    const linhasTL = [];
    let g;
    m.lista.forEach(x => { if (m.agrupa && x.bloco !== g) { g = x.bloco; linhasTL.push({ grupo: g, reap: m.reapDe(g), n: m.lista.filter(y => y.bloco === g).length }); } linhasTL.push(x); });
    // 1 slide (padrão) ou 2 slides mais detalhados, quebrando de preferência entre blocos
    let pagTL = [linhasTL];
    if (Number(st.config.slidesLinhaTempo) === 2 && linhasTL.length > 3) {
      const meio = linhasTL.length / 2;
      let corte = Math.round(meio), melhor = Infinity;
      linhasTL.forEach((x, k) => { if (k > 0 && x.grupo !== undefined && Math.abs(k - meio) < melhor) { melhor = Math.abs(k - meio); corte = k; } });
      if (melhor > linhasTL.length / 4) corte = Math.round(meio);
      const b = linhasTL.slice(corte);
      if (b[0].grupo === undefined && m.agrupa) { const h = linhasTL.slice(0, corte).reverse().find(x => x.grupo !== undefined); if (h) b.unshift({ grupo: h.grupo, reap: h.reap, n: h.n, cont: true }); }
      pagTL = [linhasTL.slice(0, corte), b];
    }
    const POR2 = 12, pagTab = [];
    for (let k = 0; k < m.lista.length; k += POR2) pagTab.push(m.lista.slice(k, k + POR2));
    const n = 1 + (m.lista.length ? pagTL.length + pagTab.length + 1 : 0);
    const out = [cronResumo(m, 1, n)];
    if (!m.lista.length) return out;
    let i = 2;
    pagTL.forEach((pg, k) => out.push(cronTimeline(m, pg, i++, n, pagTL.length > 1 ? `${k + 1} de ${pagTL.length}` : '', Math.max(...pagTL.map(x => x.length)))));
    pagTab.forEach((pg, k) => out.push(cronTabela(m, pg, i++, n, pagTab.length > 1 ? `${k + 1} de ${pagTab.length}` : '')));
    out.push(cronAtencao(m, i++, n));
    return out;
  }

  /* ----- HTML ----- */
  const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function shapeHTML(s) {
    const box = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px`;
    if (s.t === 'rect') return `<div class="sx-r" style="${box};background:#${s.fill};${s.r ? `border-radius:${s.r}px;` : ''}${s.line ? `box-shadow:inset 0 0 0 1px #${s.line};` : ''}"></div>`;
    const jc = { t: 'flex-start', m: 'center', b: 'flex-end' }[s.valign], ta = { l: 'left', c: 'center', r: 'right' }[s.align];
    return `<div class="sx-t" style="${box};justify-content:${jc};text-align:${ta}${s.nowrap ? ';white-space:nowrap;overflow:hidden' : ''}">${s.paras.map(p => `<p>${p.map(r => `<span style="font-size:${r.size}px;color:#${r.c};font-weight:${r.b ? 700 : 400}">${escH(r.s) || '&nbsp;'}</span>`).join('')}</p>`).join('')}</div>`;
  }
  const htmlOf = list => list.map((S, i) => `<div class="sx-wrap"><div class="sx-slide" aria-label="Slide ${i + 1} de ${list.length}">${S.map(shapeHTML).join('')}</div></div>`).join('');

  /* ----- PowerPoint (.pptx) ----- */
  const EMU = 9525; // 1 px (em 1280 × 720) = 9525 EMU → 13,333 × 7,5 pol (16:9)
  const e = v => Math.round(v * EMU);
  const escX = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const GRP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

  function shapeXML(s, id) {
    const xfrm = `<a:xfrm><a:off x="${e(s.x)}" y="${e(s.y)}"/><a:ext cx="${Math.max(1, e(s.w))}" cy="${Math.max(1, e(s.h))}"/></a:xfrm>`;
    if (s.t === 'rect') {
      const geom = s.r ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${Math.min(50000, Math.round(s.r / Math.min(s.w, s.h) * 100000))}"/></a:avLst></a:prstGeom>` : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
      const ln = s.line ? `<a:ln w="9525"><a:solidFill><a:srgbClr val="${s.line}"/></a:solidFill></a:ln>` : '<a:ln><a:noFill/></a:ln>';
      return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Forma ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm}${geom}<a:solidFill><a:srgbClr val="${s.fill}"/></a:solidFill>${ln}</p:spPr></p:sp>`;
    }
    const anchor = { t: 't', m: 'ctr', b: 'b' }[s.valign], algn = { l: 'l', c: 'ctr', r: 'r' }[s.align];
    const ps = s.paras.map(p => `<a:p><a:pPr algn="${algn}"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>${p.map(r =>
      `<a:r><a:rPr lang="pt-BR" sz="${Math.round(r.size * 75)}" b="${r.b ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${r.c}"/></a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:rPr><a:t>${escX(r.s)}</a:t></a:r>`).join('')}</a:p>`).join('');
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Texto ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>`
      + `<p:txBody><a:bodyPr wrap="${s.nowrap ? 'none' : 'square'}" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${anchor}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${ps}</p:txBody></p:sp>`;
  }

  const THEME = `${HEAD}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Capacity Calculator"><a:themeElements>`
    + `<a:clrScheme name="Capacity Calculator"><a:dk1><a:srgbClr val="${C.ink}"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="${C.g9}"/></a:dk2><a:lt2><a:srgbClr val="${C.g0}"/></a:lt2>`
    + `<a:accent1><a:srgbClr val="${C.g9}"/></a:accent1><a:accent2><a:srgbClr val="${C.g6}"/></a:accent2><a:accent3><a:srgbClr val="${C.r}"/></a:accent3><a:accent4><a:srgbClr val="${C.gray}"/></a:accent4><a:accent5><a:srgbClr val="${C.g7}"/></a:accent5><a:accent6><a:srgbClr val="${C.r1}"/></a:accent6>`
    + `<a:hlink><a:srgbClr val="${C.g6}"/></a:hlink><a:folHlink><a:srgbClr val="${C.g9}"/></a:folHlink></a:clrScheme>`
    + '<a:fontScheme name="Arial"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>'
    + '<a:fmtScheme name="Office"><a:fillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3) + '</a:fillStyleLst>'
    + '<a:lnStyleLst>' + '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3) + '</a:lnStyleLst>'
    + '<a:effectStyleLst>' + '<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3) + '</a:effectStyleLst>'
    + '<a:bgFillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3) + '</a:bgFillStyleLst></a:fmtScheme>'
    + '</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';

  /** S: lista de slides (cada um, uma lista de formas). Também usado pela apresentação de contratação. */
  function pptxFiles(S, titulo) {
    const n = S.length;
    const rel = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
    const rels = list => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.join('')}</Relationships>`;
    const CT = 'application/vnd.openxmlformats-officedocument.presentationml.';
    const files = [];
    const add = (name, data) => files.push({ name, data });
    add('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
      + `<Override PartName="/ppt/presentation.xml" ContentType="${CT}presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="${CT}slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="${CT}slideLayout+xml"/>`
      + S.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="${CT}slide+xml"/>`).join('')
      + `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/presProps.xml" ContentType="${CT}presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="${CT}viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="${CT}tableStyles+xml"/>`
      + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>');
    add('_rels/.rels', rels([rel('rId1', 'officeDocument', 'ppt/presentation.xml'), '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>', rel('rId3', 'extended-properties', 'docProps/app.xml')]));
    const iso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    add('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
      + `<dc:title>${escX(titulo)}</dc:title><dc:creator>${escX('Capacity Calculator')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified></cp:coreProperties>`);
    add('docProps/app.xml', `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Capacity Calculator</Application><Slides>${n}</Slides></Properties>`);
    add('ppt/presentation.xml', `${HEAD}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>`
      + S.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${10 + i}"/>`).join('') + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
    add('ppt/_rels/presentation.xml.rels', rels([rel('rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'), rel('rId2', 'theme', 'theme/theme1.xml'), rel('rId3', 'presProps', 'presProps.xml'), rel('rId4', 'viewProps', 'viewProps.xml'), rel('rId5', 'tableStyles', 'tableStyles.xml')]
      .concat(S.map((_, i) => rel(`rId${10 + i}`, 'slide', `slides/slide${i + 1}.xml`)))));
    add('ppt/presProps.xml', `${HEAD}<p:presentationPr ${NS}/>`);
    add('ppt/viewProps.xml', `${HEAD}<p:viewPr ${NS}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>`);
    add('ppt/tableStyles.xml', `${HEAD}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`);
    add('ppt/theme/theme1.xml', THEME);
    const lvl = sz => `<a:lvl1pPr><a:defRPr sz="${sz}"><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr>`;
    add('ppt/slideMasters/slideMaster1.xml', `${HEAD}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GRP}</p:spTree></p:cSld>`
      + '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
      + `<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle>${lvl(3200)}</p:titleStyle><p:bodyStyle>${lvl(1800)}</p:bodyStyle><p:otherStyle>${lvl(1800)}</p:otherStyle></p:txStyles></p:sldMaster>`);
    add('ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([rel('rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'), rel('rId2', 'theme', '../theme/theme1.xml')]));
    add('ppt/slideLayouts/slideLayout1.xml', `${HEAD}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Em branco"><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`);
    add('ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([rel('rId1', 'slideMaster', '../slideMasters/slideMaster1.xml')]));
    S.forEach((shapes, i) => {
      add(`ppt/slides/slide${i + 1}.xml`, `${HEAD}<p:sld ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GRP}`
        + shapes.map((s, k) => shapeXML(s, k + 2)).join('') + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>');
      add(`ppt/slides/_rels/slide${i + 1}.xml.rels`, rels([rel('rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml')]));
    });
    return files;
  }

  const MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

  const pptxOf = (S, titulo) => XLSXW.zip(pptxFiles(S, titulo));
  const html = st => htmlOf(slides(st));
  async function download(st) {
    const data = await pptxOf(slides(st), 'Capacity: necessidade de pessoas');
    UI.download(`capacity-apresentacao-${new Date().toISOString().slice(0, 10)}.pptx`, data, MIME);
  }
  async function downloadCronograma(st) {
    const data = await pptxOf(slidesCronograma(st), 'Cronograma para a diretoria');
    UI.download(`capacity-cronograma-diretoria-${new Date().toISOString().slice(0, 10)}.pptx`, data, MIME);
  }
  const htmlCronograma = st => htmlOf(slidesCronograma(st));
  window.Apresentacao = { model, slides, html, download, pptxFiles, pptxOf, slidesCronograma, htmlCronograma, downloadCronograma, W, H };
})();
