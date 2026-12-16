/* ==========================================================================
   Exportar — gera o Excel (.xlsx) com as mesmas abas da planilha Capacity Planning:
   Tese, Cronograma, Projetos, Capacity Mensal e Feriados (valores calculados).
   Usa o gerador próprio (assets/js/xlsx-writer.js, window.XLSXW): sem internet.
   ========================================================================== */
(function () {
  'use strict';

  const VERDE = '#006729', ESC = '#062414', AZUL = '#003960', LINHA = '#DAE3DD', SUAVE = '#F1F5F2';
  const STYLES = {
    title: { b: true, sz: 16, color: AZUL },
    sub: { sz: 10, color: '#46606F' },
    head: { b: true, color: '#FFFFFF', fill: VERDE, border: VERDE, wrap: true },
    headC: { b: true, color: '#FFFFFF', fill: VERDE, border: VERDE, wrap: true, h: 'center' },
    grupo: { b: true, color: '#FFFFFF', fill: ESC, border: ESC },
    cell: { border: LINHA },
    strong: { b: true, border: LINHA },
    num: { border: LINHA, fmt: '0', h: 'center' },
    dec1: { border: LINHA, fmt: '0.0', h: 'center' },
    dec3: { border: LINHA, fmt: '0.000', h: 'center' },
    pct: { border: LINHA, fmt: '0.0%', h: 'center' },
    data: { border: LINHA, fmt: 'dd/mm/yyyy', h: 'center' },
    dataIn: { border: LINHA, fmt: 'dd/mm/yyyy', h: 'center', fill: '#FFF6CC' },
    hora: { border: LINHA, fmt: '[h]:mm', h: 'center' },
    mes: { b: true, color: '#FFFFFF', fill: VERDE, border: VERDE, fmt: 'mmm/yy', h: 'center' },
    fte: { border: LINHA, fmt: '0.0', h: 'center' },
    fteRed: { border: LINHA, fmt: '0.0', h: 'center', color: '#C80015', b: true },
    obs: { border: LINHA, color: '#8F5E00', i: true },
    soft: { border: LINHA, fill: SUAVE, b: true },
  };
  const c = (v, s) => ({ v, s });
  const serial = day => (day == null ? null : day + 25569); // dia (desde 1970) → número de série do Excel
  const dataIso = iso => serial(Calc.toDay(iso));

  async function gerar() {
    const st = Store.state;
    const sheets = [];
    const agora = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

    /* Tese */
    const res = Calc.resumoModulos(st);
    const T = [[c('Tese — módulos e esforço', 'title')], [c(`Exportado do Capacity Planning em ${agora}. % do módulo = dias do módulo ÷ ${res.total} dias (módulos considerados).`, 'sub')], [],
      [c('Módulo', 'head'), c('Item de especificação', 'head'), c('Dias úteis', 'headC'), c('% do item', 'headC'), c('% do módulo', 'headC'), c('Considerado', 'headC')]];
    res.modulos.forEach(x => {
      (x.modulo.itens.length ? x.modulo.itens : [{ nome: '', dias: 0 }]).forEach((it, k) => {
        T.push([c(k ? '' : x.modulo.nome, k ? 'cell' : 'strong'), c(it.nome, 'cell'), c(Number(it.dias) || 0, 'num'),
          c(x.ativo && res.total ? (Number(it.dias) || 0) / res.total : 0, 'pct'), k ? c('', 'cell') : c(x.pct, 'pct'), c(k ? '' : (x.ativo ? 'Sim' : 'Não'), 'num')]);
      });
    });
    T.push([], [c('Projetos (teses)', 'head'), c('Dias úteis', 'headC'), c('Fim de vigência', 'headC'), c('Módulos considerados', 'headC')]);
    st.projetos.forEach(p => T.push([c(p.nome, 'strong'), c(p.dias === '' ? '' : Number(p.dias), 'num'), c(dataIso(p.fim), 'dataIn'), c(Calc.modulosDoProjeto(st, p).length, 'num')]));
    sheets.push({ name: 'Tese', tab: VERDE, cols: [34, 46, 12, 11, 12, 12], rows: T, freeze: { row: 4 } });

    /* Cronograma */
    const cfg = st.config;
    const calTxt = { feriados: 'Dias úteis, sem fins de semana e feriados', uteis: 'Dias úteis, sem fins de semana (feriados contam)', corridos: 'Dias corridos' }[cfg.calendario];
    const C = [[c('Cronograma por projeto — calculado do fim de vigência para trás', 'title')],
      [c(`Calendário: ${calTxt}. Módulo com menos de 1 dia: ${cfg.menorQue1 === 'divide' ? 'divide o dia' : 'conta 1 dia inteiro'}.`, 'sub')], [],
      [c('Projeto', 'head'), c('Dias úteis', 'headC'), c('Fim de vigência', 'headC'), c('Fim (dia útil)', 'headC'), c('Início', 'headC'), c('Dias no cronograma', 'headC')]];
    const crs = st.projetos.map(p => Calc.cronograma(st, p));
    crs.forEach(cr => C.push([c(cr.projeto.nome, 'strong'), c(cr.dias == null ? '' : cr.dias, 'num'), c(serial(cr.fimVigencia), 'dataIn'), c(serial(cr.fimUtil), 'data'), c(serial(cr.inicio), 'data'), c(cr.diasCronograma == null ? '' : cr.diasCronograma, 'num')]));
    C.push([], [c('Projeto', 'head'), c('Módulo', 'head'), c('% do módulo', 'headC'), c('Dias exatos', 'headC'), c('Dias úteis', 'headC'), c('Início', 'headC'), c('Fim', 'headC'), c('Observação', 'head')]);
    const filtroIni = C.length;
    crs.forEach(cr => cr.linhas.forEach(l => C.push([c(cr.projeto.nome, 'cell'), c(l.modulo.nome, 'cell'), c(l.pct, 'pct'), c(l.diasExatos, 'dec1'), c(l.diasUteis, 'num'), c(serial(l.inicio), 'data'), c(serial(l.fim), 'data'), c(l.observacao, 'obs')])));
    crs.forEach(cr => cr.acompanhamento.forEach(a => C.push([c(cr.projeto.nome, 'cell'), c(`Acompanhamento: ${a.fase.nome}`, 'cell'), c('', 'cell'), c('', 'cell'), c(a.diasUteis, 'num'), c(serial(a.inicio), 'data'), c(serial(a.fim), 'data'), c(`Depois da entrega · ${Math.round(a.dedicacao * 100)}% de uma pessoa`, 'obs')])));
    sheets.push({ name: 'Cronograma', tab: AZUL, cols: [30, 30, 12, 12, 11, 13, 13, 52], rows: C, freeze: { row: 4 }, filter: `A${filtroIni}:H${C.length}` });

    /* Projetos (alocação) */
    const linhas = Calc.alocacao(st);
    const P = [[c('Projetos — esforço e pessoas por módulo', 'title')],
      [c(`Esforço = dias do módulo × (1 − reaproveitado). Pessoas = esforço ÷ dias úteis do período. Demandas: pessoas = horas por dia ÷ ${fmtH(cfg.cargaDiaria)}.`, 'sub')], [],
      [c('Projeto', 'head'), c('Tipo', 'head'), c('Módulo ou jornada', 'head'), c('Reaproveitado', 'headC'), c('Início', 'headC'), c('Fim', 'headC'), c('Dias do módulo', 'headC'), c('Horas por dia', 'headC'), c('Esforço (pessoa-dias)', 'headC'), c('Dias úteis do período', 'headC'), c('Pessoas', 'headC'), c('Origem das datas', 'head')]];
    let ultimo = null;
    linhas.forEach(l => {
      const grupo = l.tipo === 'Demanda' ? (l.demanda.nome || 'Demandas') : l.projeto.nome;
      const rec = l.tipo === 'Recuperacao', ac = l.tipo === 'Acompanhamento';
      if (grupo !== ultimo) { P.push([c(grupo, 'grupo'), c(l.tipo === 'Demanda' ? 'Demanda' : 'Projeto', 'grupo'), ...Array.from({ length: 10 }, () => c('', 'grupo'))]); ultimo = grupo; }
      const dem = l.tipo === 'Demanda';
      P.push([c(grupo, 'cell'), c(rec ? 'Recuperação' : l.tipo, 'cell'), c(dem ? l.demanda.jornada : rec ? `Recuperação do atraso (${l.diasAtraso} dias): ${l.extras} pessoa(s) a mais` : ac ? `${l.fase.nome} (${Math.round(l.dedicacao * 100)}% de dedicação)` : l.modulo.nome, 'cell'), c(Number(l.reap) || 0, 'pct'),
        c(serial(l.ini), 'data'), c(serial(l.fim), 'data'), c(dem || rec ? '' : l.diasModulo, 'num'), c(dem ? (l.horas || 0) / 24 : '', 'hora'), c(l.esforco, 'dec1'), c(l.diasUteis, 'num'), c(l.pessoas, 'dec3'), c(l.origem, 'cell')]);
    });
    sheets.push({ name: 'Projetos', tab: '#65A518', cols: [30, 10, 30, 13, 12, 12, 12, 11, 14, 14, 10, 16], rows: P, freeze: { row: 4 } });

    /* Capacity Mensal */
    const cap = Calc.capacity(st, linhas);
    const mesSerial = ym => serial(Calc.limitesMes(ym).ini);
    const head = [c('Métrica', 'head'), ...cap.meses.map(m => c(mesSerial(m.mes), 'mes'))];
    const K = [[c('Capacity mensal — FTE necessário × equipe atual', 'title')], [c(`Pessoas de cada linha × dias úteis da linha no mês ÷ dias úteis do mês ÷ disponibilidade da equipe (${Math.round(Calc.disponibilidade(cfg) * 100)}%). FTE = pessoas. FTE adicional = necessário − atual (nunca negativo).`, 'sub')], [], head,
      [c('FTE Necessário', 'soft'), ...cap.meses.map(m => c(m.necessario, 'fte'))],
      [c('FTE Atual', 'soft'), ...cap.meses.map(m => c(m.atual, 'fte'))],
      [c('FTE Adicional', 'soft'), ...cap.meses.map(m => c(m.adicional, m.adicional > 0 ? 'fteRed' : 'fte'))],
      [], [c('FTE necessário por projeto', 'head'), ...cap.meses.map(m => c(mesSerial(m.mes), 'mes'))],
      ...cap.porProjeto.map(x => [c(x.nome, 'cell'), ...cap.meses.map(m => c(x.valores[m.mes] || 0, 'fte'))])];
    sheets.push({ name: 'Capacity Mensal', tab: '#E60018', cols: [30, ...cap.meses.map(() => 9)], rows: K, freeze: { row: 4, col: 1 } });

    /* Feriados */
    const F = [[c('Feriados', 'title')], [c(st.config.calendario === 'feriados' ? 'Usados no cronograma e na alocação.' : 'Usados na alocação (aba Projetos). No cronograma, só se a opção de feriados estiver ligada.', 'sub')], [], [c('Data', 'headC'), c('Dia da semana', 'head'), c('Nome', 'head')]];
    const dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    st.feriados.forEach(d => F.push([c(dataIso(d), 'data'), c(dias[Calc.weekday(Calc.toDay(d))], 'cell'), c((st.nomesFeriados || {})[d] || '', 'cell')]));
    sheets.push({ name: 'Feriados', tab: '#46606F', cols: [13, 14, 36], rows: F, freeze: { row: 4 } });

    sheets[0].active = true;
    const bytes = await XLSXW.build({ title: 'Capacity Planning', author: 'Capacity Planning', styles: STYLES, sheets });
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `capacity-planning-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function fmtH(h) { const m = Math.round((Number(h) || 0) * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; }

  window.Exportar = { excel: gerar };
})();
