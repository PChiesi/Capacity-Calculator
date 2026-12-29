/* ==========================================================================
   App — telas do Capacity Planning (passo a passo) e navegação por #rota.
   Passo 1 Módulos · 2 Projetos · 3 Cronograma · 4 Alocação · 5 Capacity mensal
   Apoio: Feriados, Configurações e dados, Manual e Histórico de alterações.
   ========================================================================== */
(function () {
  'use strict';

  const { esc, icon } = UI;
  const $ = (s, el = document) => el.querySelector(s);
  const S = () => Store.state;
  const num = (v, d = 1) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const int = v => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const pct = v => num((v || 0) * 100, 1) + '%';
  const fmtD = Charts.fmtD;
  const fmtIso = iso => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
  const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  /** Horas → "h:mm" (2 → "2:00", 1/3 → "0:20") */
  function fmtHoras(h) {
    if (h === '' || h == null || isNaN(h)) return '';
    const m = Math.round(Number(h) * 60);
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  }
  /** "2:00", "0:20", "2", "1,5" → horas (número) ou null */
  function lerHoras(txt) {
    const s = String(txt || '').trim().replace(',', '.');
    if (!s) return null;
    let m = /^(\d{1,2}):(\d{1,2})$/.exec(s);
    if (m) return (+m[1] * 60 + +m[2]) / 60;
    m = /^(\d{1,2})h(\d{0,2})$/i.exec(s);
    if (m) return (+m[1] * 60 + (+m[2] || 0)) / 60;
    const n = Number(s);
    return isNaN(n) || n < 0 ? null : n;
  }
  /** Percentual digitado (0 a 100) → fração de 0 a 1 */
  const lerPct = v => { const n = lerNum(v); return n === '' ? 0 : Math.min(1, Math.max(0, n / 100)); };
  const lerNum = v => { const s = String(v ?? '').trim().replace(/\s|%/g, '').replace(',', '.'); if (s === '') return ''; const n = Number(s); return isNaN(n) ? '' : n; };
  /** Confere um número digitado; se não for número, avisa e devolve o valor anterior ao campo */
  function numeroOk(e) {
    const t = String(e.target.value || '').trim();
    if (t && lerNum(t) === '') { UI.toast(`"${t}" não é um número`, 'error'); agendarRender(); return false; }
    return true;
  }

  /* ----- Datas digitadas: dd/mm/aaaa (também aceita colar d/m/aa, aaaa-mm-dd, ddmmaaaa, com - ou .) ----- */
  const p2 = n => String(n).padStart(2, '0');
  function dataValida(y, m, d) {
    if (y < 100) y += 2000;
    if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? `${y}-${p2(m)}-${p2(d)}` : null;
  }
  /** Texto → 'AAAA-MM-DD'; '' se vazio; null se não for uma data */
  function lerData(v) {
    const s = String(v ?? '').trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?$/, '');
    if (!s) return '';
    let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
    if (m) return dataValida(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s);
    if (m) return dataValida(+m[3], +m[2], +m[1]);
    m = /^(\d{2})(\d{2})(\d{4}|\d{2})$/.exec(s);
    if (m) return dataValida(+m[3], +m[2], +m[1]);
    return null;
  }
  const MESES_TXT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  /** Texto → 'AAAA-MM'; '' se vazio; null se não for um mês */
  function lerMes(v) {
    const s = String(v ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (!s) return '';
    let m = /^(\d{4})[-/.](\d{1,2})$/.exec(s), y, mm;
    if (m) { y = +m[1]; mm = +m[2]; }
    else if ((m = /^(\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s)) || (m = /^(\d{2})(\d{4})$/.exec(s))) { mm = +m[1]; y = +m[2]; }
    else if ((m = /^([a-z]{3})[a-z]*[-/. ]*(\d{2}|\d{4})$/.exec(s)) && MESES_TXT.includes(m[1])) { mm = MESES_TXT.indexOf(m[1]) + 1; y = +m[2]; }
    else return null;
    if (y < 100) y += 2000;
    return y >= 1900 && y <= 2200 && mm >= 1 && mm <= 12 ? `${y}-${p2(mm)}` : null;
  }
  const isoParaBr = iso => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
  const mesParaBr = ym => (ym ? `${ym.slice(5, 7)}/${ym.slice(0, 4)}` : '');
  /** Campo de data que aceita digitar e colar; o botão abre o calendário do navegador */
  const campoData = (iso, attrs, cls = '') => `<span class="date-wrap"><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" class="input date-in ${cls}" placeholder="dd/mm/aaaa" maxlength="30" data-date ${attrs} value="${isoParaBr(iso || '')}"><button type="button" class="date-pick" tabindex="-1" data-pick data-tip="Escolher no calendário" aria-label="Escolher no calendário">${icon('calendar')}</button><input type="date" class="date-native" tabindex="-1" aria-hidden="true" value="${iso || ''}"></span>`;
  const campoMes = (ym, attrs, cls = '') => `<span class="date-wrap"><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" class="input mes-in ${cls}" placeholder="mm/aaaa" maxlength="12" data-mes ${attrs} value="${mesParaBr(ym || '')}"><button type="button" class="date-pick" tabindex="-1" data-pick data-tip="Escolher no calendário" aria-label="Escolher no calendário">${icon('calendar')}</button><input type="month" class="date-native" tabindex="-1" aria-hidden="true" value="${ym || ''}"></span>`;
  /** Lê a data de um campo; se não der, avisa e devolve o valor anterior ao campo. undefined = inválida */
  function dataDoCampo(e) {
    const v = lerData(e.target.value);
    if (v === null) { UI.toast(`"${e.target.value.trim()}" não é uma data. Use dd/mm/aaaa.`, 'error'); agendarRender(); return undefined; }
    return v;
  }

  /* Escala da linha do tempo, guardada neste navegador */
  const KEY_ESCALA = 'capacity-calculator:escala-gantt';
  const escalaGantt = () => { try { const v = localStorage.getItem(KEY_ESCALA); return Charts.ESCALAS[v] ? v : 'meses'; } catch (e) { return 'meses'; } };

  /* ======================= Passos ======================= */
  const PASSOS = [
    { id: 'modulos', n: 1, nome: 'Módulos', sub: 'esforço de cada módulo', ic: 'puzzle' },
    { id: 'projetos', n: 2, nome: 'Projetos', sub: 'dias úteis e fim de vigência', ic: 'folder' },
    { id: 'cronograma', n: 3, nome: 'Cronograma', sub: 'calculado de trás para frente', ic: 'gantt' },
    { id: 'alocacao', n: 4, nome: 'Alocação', sub: 'esforço, reaproveitamento e pessoas', ic: 'users' },
    { id: 'capacity', n: 5, nome: 'Capacity mensal', sub: 'FTE necessário × equipe', ic: 'chart' },
  ];

  function situacao() {
    const st = S();
    const res = Calc.resumoModulos(st);
    const comDias = st.projetos.filter(p => Number(p.dias) > 0);
    const prontos = comDias.filter(p => p.fim);
    const linhas = Calc.alocacao(st);
    const esforco = linhas.filter(l => l.tipo === 'Etapa').reduce((s, l) => s + l.esforco, 0);
    const temPessoas = linhas.some(l => l.pessoas > 0);
    return {
      modulos: res.total > 0, nMod: res.modulos.filter(x => x.ativo).length, totalDias: res.total,
      projetos: prontos.length > 0, nProj: st.projetos.length, nProntos: prontos.length, nSemFim: comDias.length - prontos.length,
      cronograma: prontos.length > 0, alocacao: temPessoas, capacity: temPessoas, linhas, esforco,
    };
  }

  function stepper(atual) {
    const sit = situacao();
    return `<nav class="stepper" aria-label="Passo a passo">${PASSOS.map(p => {
      const feito = sit[p.id];
      return `<a href="#/${p.id}" class="step ${p.id === atual ? 'on' : ''} ${feito ? 'done' : ''}" ${p.id === atual ? 'aria-current="step"' : ''}>
        <span class="step-n">${feito && p.id !== atual ? icon('check') : p.n}</span><span class="step-t"><b>${p.nome}</b><small>${p.sub}</small></span></a>`;
    }).join('<span class="step-sep" aria-hidden="true"></span>')}</nav>`;
  }
  function navPassos(atual) {
    const i = PASSOS.findIndex(p => p.id === atual);
    const ant = PASSOS[i - 1], prox = PASSOS[i + 1];
    return `<div class="step-nav">${ant ? `<a class="btn" href="#/${ant.id}">${icon('arrowLeft')}Passo ${ant.n}: ${ant.nome}</a>` : '<a class="btn" href="#/">' + icon('arrowLeft') + 'Início</a>'}
      ${prox ? `<a class="btn btn-primary" href="#/${prox.id}">Passo ${prox.n}: ${prox.nome}${icon('arrowRight')}</a>` : `<button class="btn btn-primary" data-act="excel">${icon('download')}Exportar tudo para o Excel</button>`}</div>`;
  }
  const cabecalho = (passo, titulo, texto, acoes = '') => `${stepper(passo)}
    <div class="ds-page-head"><div><div class="eyebrow">Passo ${PASSOS.find(p => p.id === passo).n} de 5</div><h1>${titulo}</h1><p>${texto}</p></div><div class="row gap-1 row-wrap">${acoes}</div></div>`;
  const dica = (html, tipo = 'info') => `<div class="callout ${tipo}">${icon(tipo === 'warn' ? 'alert' : 'info')}<div>${html}</div></div>`;
  const stat = (rotulo, valor, sub = '', tom = '') => `<div class="kpi ${tom}"><span class="kpi-l">${rotulo}</span><span class="kpi-v">${valor}</span>${sub ? `<span class="kpi-s">${sub}</span>` : ''}</div>`;

  /* ======================= Início ======================= */
  function vInicio() {
    const sit = situacao();
    const st = S();
    const cap = Calc.capacity(st, sit.linhas);
    const pico = cap.meses.reduce((a, m) => (m.necessario > (a ? a.necessario : -1) ? m : a), null);
    const add = cap.meses.reduce((a, m) => (m.adicional > (a ? a.adicional : -1) ? m : a), null);
    const cards = PASSOS.map(p => {
      const txt = {
        modulos: sit.modulos ? `${sit.nMod} módulos · ${int(sit.totalDias)} dias úteis no total` : 'Nenhum módulo com dias ainda',
        projetos: `${sit.nProj} projetos · ${sit.nProntos} com fim de vigência`,
        cronograma: sit.cronograma ? `${sit.nProntos} cronogramas calculados` : 'Preencha um fim de vigência no passo 2',
        alocacao: sit.alocacao ? `${int(sit.esforco)} pessoa-dias de esforço nos projetos` : 'Sem esforço ou sem datas ainda',
        capacity: pico && pico.necessario ? `Pico de ${num(pico.necessario, 1)} FTE em ${Charts.mesCurto(pico.mes)}` : 'Sem FTE no período',
      }[p.id];
      return `<a class="card card-hover home-step ${sit[p.id] ? 'done' : ''}" href="#/${p.id}"><span class="home-n">${sit[p.id] ? icon('check') : p.n}</span>
        <span class="home-ic">${icon(p.ic)}</span><b>${p.nome}</b><small>${p.sub}</small><span class="home-st">${txt}</span></a>`;
    }).join('');
    return `<section class="hero card">
        <div class="hero-txt"><div class="eyebrow">Capacity Planning</div>
          <h1>Do esforço dos módulos ao <span class="hl">FTE de cada mês</span></h1>
          <p>Você diz quantos dias úteis cada módulo leva e quando cada projeto precisa estar pronto. O sistema monta o cronograma de trás para frente, calcula o esforço de cada mês e mostra quantas pessoas faltam.</p>
          <div class="row gap-1 row-wrap mt-3"><a class="btn btn-primary btn-lg" href="#/modulos">${icon('play')}Começar pelo passo 1</a>
          <button class="btn btn-lg" data-act="importar-planilha">${icon('upload')}Importar planilha (.xlsx)</button>
          <a class="btn btn-lg btn-ghost" href="#/manual">${icon('book')}Manual</a></div></div>
        <div class="hero-kpis">
          ${stat('Projetos calculados', `${sit.nProntos}<small>/${sit.nProj}</small>`, sit.nSemFim ? `${sit.nSemFim} sem fim de vigência` : 'todos com fim de vigência')}
          ${stat('Pico de FTE necessário', pico && pico.necessario ? num(pico.necessario, 1) : '—', pico && pico.necessario ? Charts.mesCurto(pico.mes) : '')}
          ${stat('Maior FTE adicional', add && add.adicional ? num(add.adicional, 1) : '0', add && add.adicional ? `${Charts.mesCurto(add.mes)} · equipe de ${num(add.atual, 1)}` : 'a equipe atual dá conta', add && add.adicional ? 'red' : 'green')}
        </div>
      </section>
      ${Store.vazio() ? `<div class="card card-pad start-card mt-3"><div><h3>Como você quer começar?</h3>
        <p class="muted">O sistema está vazio. Você pode montar tudo do zero, abrir um exemplo fictício para ver o cálculo funcionando ou trazer a sua planilha.</p></div>
        <div class="start-opts">
          <a class="start-opt" href="#/modulos">${icon('play')}<b>Começar do zero</b><small>Cadastre os módulos e depois os projetos.</small></a>
          <button class="start-opt" data-act="exemplo">${icon('puzzle')}<b>Abrir o exemplo</b><small>Equipe de 4 pessoas, 5 módulos e 7 projetos fictícios. Dá para apagar depois.</small></button>
          <button class="start-opt" data-act="importar-planilha">${icon('upload')}<b>Importar planilha</b><small>Lê a planilha Capacity Planning (.xlsx) neste navegador.</small></button></div></div>` : ''}
      <h2 class="sec-t">O passo a passo</h2>
      <div class="home-steps">${cards}</div>
      <div class="grid-2 mt-4">
        <div class="card card-pad"><h3>Como o cálculo funciona</h3><ol class="howto">
          <li><b>Módulos:</b> cada módulo tem dias úteis de esforço. O peso dele é a sua parte do total (ex.: 32 de 85 dias = 37,6%).</li>
          <li><b>Projetos:</b> cada projeto tem o total de dias úteis e o fim de vigência. Cada módulo recebe <i>dias do projeto × peso do módulo</i>.</li>
          <li><b>Cronograma:</b> os módulos entram em sequência e o último termina no fim de vigência. As datas saem de trás para frente.</li>
          <li><b>Alocação:</b> o esforço de cada módulo (seus dias, menos o que for reaproveitado) dividido pelos dias úteis do período dá as <i>pessoas</i> que ele ocupa.</li>
          <li><b>Capacity:</b> em cada mês, soma as pessoas de todos os módulos ativos e compara com a equipe atual (FTE 4 = 4 pessoas).</li></ol></div>
        <div class="card card-pad"><h3>Seus dados</h3>
          <p class="muted">Tudo fica salvo neste navegador, neste computador. Nada vai para a internet.</p>
          <div class="col gap-1 mt-3">
            <button class="btn" data-act="excel">${icon('download')}Exportar para o Excel (mesmas abas da planilha)</button>
            <button class="btn" data-act="backup-exportar">${icon('save')}Exportar backup (.json)</button>
            <a class="btn btn-ghost" href="#/configuracoes">${icon('settings')}Configurações e dados</a></div></div>
      </div>`;
  }

  /* ======================= Passo 1: Módulos ======================= */
  function vModulos() {
    const st = S();
    const res = Calc.resumoModulos(st);
    const rows = res.modulos.map((x, i) => {
      const m = x.modulo;
      const itens = m.itens.map(it => `<div class="item-row">
          <input class="input input-sm" data-act="item-nome" data-mod="${m.id}" data-item="${it.id}" data-k="in-${it.id}" value="${esc(it.nome)}" placeholder="Item de especificação" aria-label="Item de especificação">
          <input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.5" data-act="item-dias" data-mod="${m.id}" data-item="${it.id}" data-k="id-${it.id}" value="${it.dias === '' ? '' : it.dias}" aria-label="Dias úteis do item">
          <button class="btn btn-ghost btn-icon btn-sm" data-act="item-del" data-mod="${m.id}" data-item="${it.id}" data-tip="Tirar este item">${icon('x')}</button></div>`).join('');
      return `<tr class="${x.ativo ? '' : 'off'}">
        <td class="ord"><span class="ord-n">${i + 1}</span><span class="ord-b"><button class="btn btn-ghost btn-icon btn-xs" data-act="mod-up" data-id="${m.id}" ${i === 0 ? 'disabled' : ''} data-tip="Subir (o cronograma segue esta ordem)">${icon('arrowUp')}</button><button class="btn btn-ghost btn-icon btn-xs" data-act="mod-down" data-id="${m.id}" ${i === res.modulos.length - 1 ? 'disabled' : ''} data-tip="Descer">${icon('arrowDown')}</button></span></td>
        <td><label class="switch" data-tip="${x.ativo ? 'Considerado no cálculo' : 'Fora do cálculo'}"><input type="checkbox" data-act="mod-ativo" data-id="${m.id}" ${x.ativo ? 'checked' : ''}><span></span></label></td>
        <td><div class="mod-name"><i class="sw" style="background:${Charts.corModulo(st, m.id)}"></i><input class="input input-strong" data-act="mod-nome" data-id="${m.id}" data-k="mn-${m.id}" value="${esc(m.nome)}" aria-label="Nome do módulo"></div></td>
        <td class="itens">${itens}<button class="btn btn-ghost btn-sm add-item" data-act="item-add" data-mod="${m.id}">${icon('plus')}Item</button></td>
        <td class="c strong">${num(x.dias, x.dias % 1 ? 1 : 0)}</td>
        <td class="c"><div class="pbar"><i style="width:${x.pct * 100}%"></i></div><span class="pval">${x.ativo ? pct(x.pct) : '—'}</span></td>
        <td class="c"><button class="btn btn-ghost btn-icon btn-sm" data-act="mod-del" data-id="${m.id}" data-tip="Excluir módulo">${icon('trash')}</button></td></tr>`;
    }).join('');
    return `${cabecalho('modulos', 'Módulos e esforço', 'Defina os módulos que entram no cálculo e quantos dias úteis você pretende gastar em cada um. O peso de cada módulo (a média usada nos projetos) é a parte dele no total.',
      `<button class="btn btn-primary" data-act="mod-add">${icon('plus')}Novo módulo</button>`)}
      <div class="layout-side wide">
        <div class="card"><div class="table-wrap"><table class="table t-mod">
          <thead><tr><th>Ordem</th><th>Considerar</th><th>Módulo</th><th>Itens de especificação e dias úteis</th><th class="c">Dias úteis</th><th class="c">Peso (%)</th><th></th></tr></thead>
          <tbody>${rows || `<tr><td colspan="7"><div class="empty">${icon('puzzle')}<b>Nenhum módulo</b><span>Clique em Novo módulo para começar.</span></div></td></tr>`}</tbody>
          <tfoot><tr><td colspan="4" class="r strong">Total dos módulos considerados</td><td class="c strong">${num(res.total, res.total % 1 ? 1 : 0)}</td><td class="c strong">${res.total ? '100%' : '—'}</td><td></td></tr></tfoot>
        </table></div><div class="add-fim"><button class="btn btn-primary" data-act="mod-add">${icon('plus')}Novo módulo</button></div></div>
        <aside class="col gap-3">
          <div class="card card-pad"><h3>Peso de cada módulo</h3><p class="hint mb-2">É esta média que distribui os dias de cada projeto.</p>${Charts.barrasModulos(st, res) || '<p class="muted">Sem módulos considerados.</p>'}</div>
          ${dica('<b>Ordem importa:</b> no cronograma, os módulos entram nesta sequência, um depois do outro, e o último termina no fim de vigência. <b>Considerar</b> desligado tira o módulo do cálculo sem apagá-lo.')}
        </aside>
      </div>
      ${cardAcompanhamento(st)}
      ${navPassos('modulos')}`;
  }

  /** Fases de acompanhamento depois da entrega (fim de vigência = entrega das especificações) */
  const SUGESTAO_ACOMP = [
    ['Apoio a TI no desenvolvimento e dúvidas', 20, 0.3], ['Acompanhamento dos testes de QA', 10, 0.5],
    ['Publicação em produção', 3, 0.5], ['Piloto', 15, 0.25],
  ];
  function cardAcompanhamento(st) {
    const fs = st.acompanhamento || [];
    const emDias = fs.filter(f => f.ativo !== false && f.modo !== 'data');
    const total = emDias.reduce((s, f) => s + (Number(f.dias) || 0), 0);
    const esf = emDias.reduce((s, f) => s + (Number(f.dias) || 0) * (Number(f.dedicacao) || 0), 0);
    const rows = fs.map((f, i) => `<tr class="${f.ativo !== false ? '' : 'off'}">
      <td class="ord"><span class="ord-n">${i + 1}</span><span class="ord-b"><button class="btn btn-ghost btn-icon btn-xs" data-act="ac-up" data-id="${f.id}" ${i === 0 ? 'disabled' : ''} data-tip="Subir (as fases seguem esta ordem)">${icon('arrowUp')}</button><button class="btn btn-ghost btn-icon btn-xs" data-act="ac-down" data-id="${f.id}" ${i === fs.length - 1 ? 'disabled' : ''} data-tip="Descer">${icon('arrowDown')}</button></span></td>
      <td><label class="switch" data-tip="${f.ativo !== false ? 'Considerada no cálculo' : 'Fora do cálculo'}"><input type="checkbox" data-act="ac-ativo" data-id="${f.id}" ${f.ativo !== false ? 'checked' : ''}><span></span></label></td>
      <td><div class="mod-name"><i class="sw sw-acomp" style="--c:${Charts.corFase(st, f.id)}"></i><input class="input input-strong" data-act="ac-nome" data-id="${f.id}" data-k="acn-${f.id}" value="${esc(f.nome)}" aria-label="Nome da fase"></div></td>
      <td class="c"><div class="dur"><div class="segmented seg-xs" role="group"><button class="${f.modo !== 'data' ? 'on' : ''}" data-act="ac-modo" data-id="${f.id}" data-v="dias" data-tip="A fase dura um número de dias úteis">Dias úteis</button><button class="${f.modo === 'data' ? 'on' : ''}" data-act="ac-modo" data-id="${f.id}" data-v="data" data-tip="A fase vai até uma data limite; o app calcula os dias úteis">Data limite</button></div>
        ${f.modo === 'data' ? campoData(f.ate, `data-act="ac-ate" data-id="${f.id}" data-k="aca-${f.id}" aria-label="Data limite da fase"`, 'input-sm') : `<input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" min="0" step="1" data-act="ac-dias" data-id="${f.id}" data-k="acd-${f.id}" value="${f.dias === '' ? '' : f.dias}" aria-label="Dias úteis da fase">`}</div></td>
      <td class="c"><span class="pct-in"><input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" min="0" max="100" step="5" data-act="ac-ded" data-id="${f.id}" data-k="ace-${f.id}" value="${+((Number(f.dedicacao) || 0) * 100).toFixed(2)}" aria-label="Dedicação"><i>%</i></span></td>
      <td class="c strong">${f.modo === 'data' ? '<span class="muted" data-tip="Depende de quando cada projeto termina">por projeto</span>' : num((Number(f.dias) || 0) * (Number(f.dedicacao) || 0), 1)}</td>
      <td class="c"><button class="btn btn-ghost btn-icon btn-sm" data-act="ac-del" data-id="${f.id}" data-tip="Excluir fase">${icon('trash')}</button></td></tr>`).join('');
    return `<div class="card mt-4"><div class="card-head"><h3>Acompanhamento depois da entrega <small class="muted">padrão</small></h3><span class="row gap-1">${fs.length ? '' : `<button class="btn btn-sm" data-act="ac-sugestao">${icon('puzzle')}Usar sugestão</button>`}<button class="btn btn-sm btn-primary" data-act="ac-add">${icon('plus')}Nova fase</button></span></div>
      <p class="hint card-hint">O fim de vigência é a entrega das especificações. Depois dele, a pessoa ainda acompanha TI, QA, a publicação e o piloto, só que com parte do tempo. Cada fase vem depois da outra, a partir do dia útil seguinte ao fim de vigência. <b>Duração</b>: em dias úteis ou até uma <b>data limite</b> (o app conta os dias úteis até ela). <b>Dedicação</b> = quanto da pessoa a fase ocupa (50% = meia pessoa). Aqui fica o <b>padrão</b>: cada projeto tem o seu tempo, ajustado no passo 2, no botão <i>Acompanhamento</i> (dias, dedicação e quais fases).</p>
      <div class="table-wrap"><table class="table t-mod t-acomp"><thead><tr><th>Ordem</th><th>Considerar</th><th>Fase</th><th class="c">Duração</th><th class="c">Dedicação</th><th class="c">Esforço (pessoa-dias)</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="7" class="muted c">Nenhuma fase: o recurso sai do projeto no fim de vigência. Use a sugestão ou crie as suas.</td></tr>`}</tbody>
      ${fs.length ? `<tfoot><tr><td colspan="3" class="r strong">Total por projeto${fs.some(f => f.ativo !== false && f.modo === 'data') ? ' (fases em dias úteis)' : ''}</td><td class="c strong">${num(total, 0)}</td><td></td><td class="c strong">${num(esf, 1)}</td><td></td></tr></tfoot>` : ''}</table></div>
      ${fs.length ? `<div class="add-fim"><button class="btn btn-sm btn-primary" data-act="ac-add">${icon('plus')}Nova fase</button></div>` : ''}</div>`;
  }

  /* ======================= Passo 2: Projetos ======================= */
  function vProjetos() {
    const st = S();
    const nMod = st.modulos.filter(m => m.ativo !== false).length;
    const rows = st.projetos.map(p => {
      const cr = Calc.cronograma(st, p);
      const usados = Calc.modulosDoProjeto(st, p).length;
      let prev = '<span class="badge">Informe os dias úteis</span>';
      if (cr.dias != null && !p.fim) prev = `<span class="badge badge-warning">Falta o fim de vigência</span>`;
      else if (cr.inicio != null) prev = `<span class="prev"><span><b>${fmtD(cr.inicio)}</b> → ${fmtD(cr.fimUtil)}</span><small>${cr.diasCronograma} dias úteis no cronograma${cr.diasCronograma !== cr.dias ? ` (${cr.diasCronograma > cr.dias ? '+' : ''}${cr.diasCronograma - cr.dias} ${cr.linhas.some(l => l.usouMinimo) ? 'replanejado pelo mínimo dos módulos' : 'pelo mínimo de 1 dia por módulo'})` : ''}</small></span>`;
      return `<tr>
        <td><input type="color" class="color-in" data-act="proj-cor" data-id="${p.id}" value="${p.cor}" aria-label="Cor do projeto" data-tip="Cor do projeto nos gráficos"></td>
        <td><input class="input input-strong" data-act="proj-nome" data-id="${p.id}" data-k="pn-${p.id}" value="${esc(p.nome)}" aria-label="Nome do projeto"></td>
        <td><input class="input num-in" type="text" inputmode="decimal" autocomplete="off" min="0" step="1" data-act="proj-dias" data-id="${p.id}" data-k="pd-${p.id}" value="${p.dias === '' ? '' : p.dias}" aria-label="Dias úteis do projeto"></td>
        <td>${campoData(p.fim, `data-act="proj-fim" data-id="${p.id}" data-k="pf-${p.id}" aria-label="Fim de vigência"`, p.fim ? '' : 'falta')}</td>
        <td><button class="btn btn-sm" data-act="proj-mods" data-id="${p.id}" data-tip="Escolher os módulos deste projeto">${icon('puzzle')}${usados} de ${nMod}</button></td>
        <td>${(() => { const fs = Calc.fasesDoProjeto(st, p); const ac = cr.inicio != null ? cr.acompanhamento : null;
          const dias = ac ? ac.reduce((a, x) => a + x.diasUteis, 0) : null; const avisos = cr.avisosAcomp && cr.avisosAcomp.length;
          return `<button class="btn btn-sm ${avisos ? 'btn-warn' : fs.some(x => x.proprio) ? 'btn-tinted' : ''}" data-act="proj-acomp" data-id="${p.id}" data-tip="${avisos ? 'Há fase com data limite antes do início dela' : 'Duração e dedicação das fases de acompanhamento deste projeto'}">${icon('clock')}${fs.length ? `${fs.length} ${fs.length === 1 ? 'fase' : 'fases'}${ac ? ` · ${dias} dias` : ''}${ac && cr.fimAcompanhamento != null ? ` · até ${fmtD(cr.fimAcompanhamento)}` : ''}` : 'Nenhuma'}</button>`; })()}</td>
        <td>${prev}</td>
        <td class="c"><span class="row gap-0"><button class="btn btn-ghost btn-icon btn-sm" data-act="proj-dup" data-id="${p.id}" data-tip="Duplicar">${icon('copy')}</button><button class="btn btn-ghost btn-icon btn-sm" data-act="proj-del" data-id="${p.id}" data-tip="Excluir projeto">${icon('trash')}</button></span></td></tr>`;
    }).join('');
    const sit = situacao();
    return `${cabecalho('projetos', 'Projetos e fim de vigência', 'Diga quais projetos vão ser calculados, quantos dias úteis cada um leva e a data de fim de vigência. Os dias de cada projeto são distribuídos pelos módulos de acordo com o peso do passo 1.',
      `<button class="btn btn-primary" data-act="proj-add">${icon('plus')}Novo projeto</button>`)}
      ${avisoReplanejados(st)}
      ${sit.nSemFim ? dica(`<b>${sit.nSemFim} projeto(s) sem fim de vigência.</b> Eles ficam fora do cronograma; na alocação, valem as datas digitadas à mão (se houver).`, 'warn') : ''}
      <div class="card"><div class="table-wrap"><table class="table t-proj">
        <thead><tr><th></th><th>Projeto</th><th>Dias úteis</th><th>Fim de vigência</th><th>Módulos</th><th>Acompanhamento</th><th>Cronograma calculado</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="8"><div class="empty">${icon('folder')}<b>Nenhum projeto</b><span>Clique em Novo projeto.</span></div></td></tr>`}</tbody></table></div>
        <div class="add-fim"><button class="btn btn-primary" data-act="proj-add">${icon('plus')}Novo projeto</button></div></div>
      <div class="grid-2 mt-4">
        ${dica('<b>Fim de vigência em fim de semana ou feriado?</b> O cálculo usa o dia útil anterior, como na planilha. Um projeto sem dias úteis fica em branco no cronograma.')}
        ${dica('<b>Módulos por projeto:</b> se um projeto não usa algum módulo, desmarque em <i>Módulos</i>. O peso dos módulos restantes é recalculado só para ele, e os dias do projeto continuam os mesmos.')}
      </div>
      ${navPassos('projetos')}`;
  }

  function modalModulosProjeto(id) {
    const st = S(), p = Store.projeto(id);
    if (!p) return;
    const ativos = st.modulos.filter(m => m.ativo !== false);
    UI.modal({
      title: `Módulos de ${p.nome}`, subtitle: 'Desmarque os módulos que este projeto não usa. O peso dos demais é recalculado só para ele.',
      body: `<div class="chk-list">${ativos.map(m => `<label class="checkbox"><input type="checkbox" value="${m.id}" ${p.modulos[m.id] && p.modulos[m.id].ativo === false ? '' : 'checked'}><i class="sw" style="background:${Charts.corModulo(st, m.id)}"></i>${esc(m.nome)} <small class="muted">${num(Calc.diasModulo(m), 0)} dias</small></label>`).join('')}</div>
        <div class="row gap-1 mt-3"><button class="btn btn-sm" data-all="1">Marcar todos</button><button class="btn btn-sm" data-all="0">Desmarcar todos</button></div>`,
      foot: '<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>Salvar</button>',
      onMount(m) {
        m.el.querySelectorAll('[data-all]').forEach(b => { b.onclick = () => m.el.querySelectorAll('.chk-list input').forEach(c => { c.checked = b.dataset.all === '1'; }); });
        m.el.querySelector('[data-ok]').onclick = () => {
          Store.set(() => {
            m.el.querySelectorAll('.chk-list input').forEach(c => { p.modulos[c.value] = Object.assign({}, p.modulos[c.value], { ativo: c.checked }); });
          });
          m.close(); UI.toast('Módulos do projeto salvos');
        };
      },
    });
  }

  /** Acompanhamento de um projeto: cada projeto tem o seu tempo; vazio = padrão do passo 1 */
  function modalAcompProjeto(id) {
    const st = S(), p = Store.projeto(id);
    if (!p) return;
    const fs = st.acompanhamento || [];
    const o = f => (p.acomp && p.acomp[f.id]) || {};
    const ligada = f => (o(f).ativo != null ? o(f).ativo !== false : f.ativo !== false);
    const padraoTxt = f => (f.modo === 'data' ? `Padrão: até ${f.ate ? fmtIso(f.ate) : '—'}` : `Padrão: ${f.dias === '' ? 0 : f.dias} dias úteis`);
    const modoDe = f => (o(f).modo === 'dias' || o(f).modo === 'data' ? o(f).modo : (o(f).dias !== '' && o(f).dias != null ? 'dias' : ''));
    const linha = f => { const m = modoDe(f), x = o(f);
      return `<tr data-fase="${f.id}"><td><label class="switch"><input type="checkbox" data-c ${ligada(f) ? 'checked' : ''}><span></span></label></td>
        <td><i class="sw sw-acomp" style="--c:${Charts.corFase(st, f.id)}"></i>${esc(f.nome)}</td>
        <td><div class="dur"><select class="input input-sm" data-m aria-label="Duração"><option value="" ${m === '' ? 'selected' : ''}>${esc(padraoTxt(f))}</option><option value="dias" ${m === 'dias' ? 'selected' : ''}>Dias úteis</option><option value="data" ${m === 'data' ? 'selected' : ''}>Data limite</option></select>
          <span data-w="dias" ${m === 'dias' ? '' : 'hidden'}><input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" data-d value="${x.dias === '' || x.dias == null ? '' : x.dias}" placeholder="${f.dias === '' ? '0' : f.dias}" aria-label="Dias úteis"></span>
          <span data-w="data" ${m === 'data' ? '' : 'hidden'}>${campoData(x.ate || '', 'data-a aria-label="Data limite"', 'input-sm')}</span></div></td>
        <td class="c"><span class="pct-in"><input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" data-e value="${x.dedicacao === '' || x.dedicacao == null ? '' : +(x.dedicacao * 100).toFixed(2)}" placeholder="${+((Number(f.dedicacao) || 0) * 100).toFixed(2)}" aria-label="Dedicação"><i>%</i></span></td></tr>`; };
    const body = fs.length ? `<p class="hint mb-2">Para cada fase, use o padrão do passo 1 ou escolha <b>dias úteis</b> ou uma <b>data limite</b> (o app conta os dias úteis até ela). Dedicação vazia usa o padrão (em cinza). As fases vêm uma depois da outra, a partir do dia útil seguinte ao fim de vigência${p.fim ? ` (${fmtIso(p.fim)})` : ''}.</p>
      <div class="table-wrap"><table class="table table-sm t-acp"><thead><tr><th>Considerar</th><th>Fase</th><th>Duração</th><th class="c">Dedicação</th></tr></thead><tbody>${fs.map(linha).join('')}</tbody></table></div>`
      : `<div class="empty">${icon('clock')}<b>Nenhuma fase de acompanhamento</b><span>Crie as fases no <a href="#/modulos" data-close>passo 1</a>; depois ajuste o tempo de cada projeto aqui.</span></div>`;
    UI.modal({
      title: `Acompanhamento de ${p.nome}`, size: 'modal-acp', subtitle: 'Depois da entrega das especificações: até quando e quanto da pessoa cada fase leva neste projeto.',
      body,
      foot: fs.length ? '<button class="btn btn-ghost" data-padrao>Voltar ao padrão</button><button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>Salvar</button>' : '<button class="btn" data-close>Fechar</button>',
      onMount(m) {
        const mostra = tr => { const v = tr.querySelector('[data-m]').value; tr.querySelectorAll('[data-w]').forEach(w => { w.hidden = w.dataset.w !== v; }); };
        m.el.querySelectorAll('tr[data-fase]').forEach(tr => { tr.querySelector('[data-m]').onchange = () => mostra(tr); });
        const pad = m.el.querySelector('[data-padrao]');
        if (pad) pad.onclick = () => m.el.querySelectorAll('tr[data-fase]').forEach(tr => { const f = fs.find(x => x.id === tr.dataset.fase); tr.querySelector('[data-c]').checked = f.ativo !== false; tr.querySelector('[data-m]').value = ''; tr.querySelector('[data-d]').value = ''; tr.querySelector('[data-a]').value = ''; tr.querySelector('[data-e]').value = ''; mostra(tr); });
        const ok = m.el.querySelector('[data-ok]');
        if (ok) ok.onclick = () => {
          const novo = {};
          let erro = '';
          m.el.querySelectorAll('tr[data-fase]').forEach(tr => {
            const f = fs.find(x => x.id === tr.dataset.fase);
            const modo = tr.querySelector('[data-m]').value;
            const dTxt = tr.querySelector('[data-d]').value.trim(), aTxt = tr.querySelector('[data-a]').value.trim(), eTxt = tr.querySelector('[data-e]').value.trim();
            const d = lerNum(dTxt), e = lerNum(eTxt), a = lerData(aTxt);
            if (eTxt && e === '') erro = `Dedicação de "${f.nome}" não é um número.`;
            const x = {};
            const c = tr.querySelector('[data-c]').checked;
            if (c !== (f.ativo !== false)) x.ativo = c;
            if (modo === 'dias') { if (dTxt && d === '') erro = `Dias de "${f.nome}" não é um número.`; x.modo = 'dias'; if (d !== '') x.dias = Math.max(0, d); }
            if (modo === 'data') { if (!a) erro = `Informe a data limite de "${f.nome}" (dd/mm/aaaa).`; else { x.modo = 'data'; x.ate = a; } }
            if (e !== '') x.dedicacao = Math.min(1, Math.max(0, e / 100));
            if (Object.keys(x).length) novo[f.id] = x;
          });
          if (erro) { UI.toast(erro, 'error'); return; }
          Store.set(() => { p.acomp = novo; });
          m.close(); UI.toast('Acompanhamento do projeto salvo');
        };
      },
    });
  }

  /* ======================= Passo 3: Cronograma ======================= */
  const aberto = new Set(); // <details> abertos

  function opcoesCalculo() {
    const cfg = S().config;
    const seg = (act, val, opts) => `<div class="segmented" role="group">${opts.map(([v, t, tip]) => `<button class="${val === v ? 'on' : ''}" data-act="${act}" data-v="${v}" ${tip ? `data-tip="${esc(tip)}"` : ''}>${t}</button>`).join('')}</div>`;
    return `<div class="card card-pad opts">
      <div class="opt"><span class="opt-l">${icon('calendar')}Considerar</span>${seg('cfg-cal', cfg.calendario, [
        ['feriados', 'Dias úteis + feriados', 'Pula fins de semana e os feriados da lista (planilha: "Considerar feriados de SP?" = Sim)'],
        ['uteis', 'Só dias úteis', 'Pula só sábados e domingos; feriados contam como dia de trabalho (planilha: Não)'],
        ['corridos', 'Dias corridos', 'Todos os dias do calendário contam']])}</div>
      <div class="opt"><span class="opt-l">${icon('clock')}Módulo com menos de 1 dia</span>${seg('cfg-meio', cfg.menorQue1, [
        ['inteiro', 'Conta 1 dia inteiro', 'Todo módulo tem pelo menos 1 dia; o projeto pode começar antes'],
        ['divide', 'Divide o dia', 'O módulo divide o dia com o vizinho; o projeto fica com os dias exatos']])}</div>
      <div class="opt"><span class="opt-l">${icon('flag')}Mínimo do módulo</span>${seg('cfg-minimo', cfg.minimoModulo === 'nao' ? 'nao' : 'usar', [
        ['usar', 'Usar os dias do módulo', 'Se a proporção der menos dias que os informados no passo 1, vale o mínimo do módulo e o projeto começa antes (o fim de vigência não muda)'],
        ['nao', 'Só a proporção', 'Os dias do projeto são divididos só pela proporção, mesmo que um módulo fique abaixo dos seus dias']])}</div>
    </div>`;
  }

  /* ----- Cronograma para a diretoria: prazo do time de projetos, blocos, produtos ----- */
  /** Projetos na ordem dos blocos (os sem bloco no fim). Devolve também o nome do bloco de cada um. */
  function porBloco(st, crs) {
    const ordem = new Map(st.blocos.map((b, i) => [b.id, i]));
    const nome = cr => { const b = st.blocos.find(x => x.id === cr.projeto.bloco); return b ? b.nome : ''; };
    const tag = n => { const b = st.blocos.find(x => x.nome === n); return b && Charts.REAP[b.reap] || null; };
    const idx = cr => (ordem.has(cr.projeto.bloco) ? ordem.get(cr.projeto.bloco) : 1e6);
    const lista = crs.map((c, i) => [c, i]).sort((a, b) => idx(a[0]) - idx(b[0]) || a[1] - b[1]).map(x => x[0]);
    return { lista, nome, tag, agrupa: st.blocos.length > 0 && crs.some(c => ordem.has(c.projeto.bloco)) };
  }
  const prazoTxt = pz => (pz.cabe ? (pz.diferenca < 0 ? `cabe, sobram ${-pz.diferenca} dias` : 'cabe no prazo') : `${pz.diferenca} dias a mais`);
  const badgePrazo = pz => (pz ? `<span class="badge ${pz.cabe ? 'badge-success' : 'badge-danger'}" data-tip="${pz.cabe ? 'O planejado cabe na janela dada pelo time de projetos' : `O planejado começa ${pz.antecedencia} dias úteis antes do início dado pelo time de projetos`}">${prazoTxt(pz)}</span>` : '—');
  function cardDiretoria(st, crs, pzMap) {
    const cfg = st.config;
    const optBloco = p => `<option value="">Sem bloco</option>${st.blocos.map(b => `<option value="${b.id}" ${p.bloco === b.id ? 'selected' : ''}>${esc(b.nome)}</option>`).join('')}`;
    const linhas = crs.map(c => { const p = c.projeto, pz = pzMap.get(p.id);
      return `<tr><td><span class="pdot" style="background:${p.cor}"></span><b>${esc(p.nome)}</b></td>
        <td><select class="input input-sm" data-act="pj-bloco" data-id="${p.id}" aria-label="Bloco do projeto">${optBloco(p)}</select></td>
        <td><input class="input input-sm num-in" type="text" inputmode="numeric" autocomplete="off" data-act="pj-produtos" data-id="${p.id}" data-k="pp-${p.id}" value="${p.produtos === '' || p.produtos == null ? '' : p.produtos}" placeholder="—" aria-label="Quantidade de produtos"></td>
        <td><div class="segmented seg-sm" role="group">${[['core', 'Só core', 'Os produtos usam só o sistema core'], ['cotador', 'Core + cotador', 'Os produtos têm cotador além do core']].map(([v, t, tip]) => `<button class="${p.sistema === v ? 'on' : ''}" data-act="pj-sistema" data-id="${p.id}" data-v="${v}" data-tip="${tip}">${t}</button>`).join('')}</div></td>
        <td class="c"><label class="switch-l" data-tip="Mostrar a faixa do prazo do time de projetos e comparar com o planejado"><input type="checkbox" data-act="pj-temprazo" data-id="${p.id}" ${p.semPrazo ? '' : 'checked'} aria-label="Usar o prazo do time de projetos"> ${p.semPrazo ? 'Não' : 'Sim'}</label></td>
        <td>${p.semPrazo ? '<span class="muted">—</span>' : `${campoData(p.prazoInicio, `data-act="pj-prazo" data-id="${p.id}" data-k="pz-${p.id}" aria-label="Início dado pelo time de projetos"`, 'input-sm')}<small class="muted d-block">${p.prazoInicio ? 'data própria do projeto' : pz ? `automático: ${fmtD(pz.inicio)}` : 'falta o cronograma'}</small>`}</td>
        <td class="c">${p.semPrazo ? '<span class="badge">sem prazo</span>' : badgePrazo(pz)}</td></tr>`; }).join('');
    return `<div class="card mt-3"><div class="card-head row between wrap gap-2"><div><h3>Para a diretoria</h3><span class="hint">Só no cronograma: prazo do time de projetos, blocos e produtos. Entram na linha do tempo e no PowerPoint.</span></div>
        <span class="row gap-1"><button class="btn" data-act="cr-slides">${icon('play')}Ver os slides</button><button class="btn btn-primary" data-act="cr-pptx">${icon('download')}PowerPoint para a diretoria</button></span></div>
      <div class="card-pad opts dir-opts">
        <div class="opt"><span class="opt-l">${icon('flag')}Prazo do time de projetos</span><span class="row gap-1 nowrap"><input class="input input-sm num-in w-num" type="text" inputmode="numeric" autocomplete="off" data-act="cfg-prazo" data-k="cfg-prazo" value="${cfg.prazoMeses === '' || cfg.prazoMeses == null ? 2 : cfg.prazoMeses}" aria-label="Meses antes do fim de vigência"><span class="muted">meses antes do fim de vigência</span></span></div>
        <div class="opt"><span class="opt-l">${icon('gantt')}Linha do tempo no PowerPoint</span><div class="segmented" role="group">${[['1', '1 slide', 'Todos os projetos num slide só'], ['2', '2 slides', 'Divide os projetos em dois slides, com linhas maiores e mais detalhadas (quebra entre blocos sempre que possível)']].map(([v, t, tip]) => `<button class="${String(cfg.slidesLinhaTempo || 1) === v ? 'on' : ''}" data-act="cfg-slides-lt" data-v="${v}" data-tip="${tip}">${t}</button>`).join('')}</div></div>
        <div class="opt opt-grow"><span class="opt-l">${icon('layers')}Blocos</span><span class="bloco-list">${st.blocos.map(b => `<span class="bloco-chip"><input class="input input-sm" data-act="bl-nome" data-id="${b.id}" data-k="bl-${b.id}" value="${esc(b.nome)}" aria-label="Nome do bloco"><select class="input input-sm sel-reap ${b.reap ? 'reap-' + b.reap : ''}" data-act="bl-reap" data-id="${b.id}" aria-label="Reaproveitamento do bloco" data-tip="Tag do bloco: tem reaproveitamento ou não (ajuda a justificar os prazos)"><option value="">Reaproveitamento?</option><option value="sim" ${b.reap === 'sim' ? 'selected' : ''}>Com reaproveitamento</option><option value="nao" ${b.reap === 'nao' ? 'selected' : ''}>Sem reaproveitamento</option></select><button class="btn btn-sm btn-ghost btn-icon" data-act="bl-del" data-id="${b.id}" data-tip="Excluir o bloco (os projetos ficam sem bloco)" aria-label="Excluir bloco">${icon('x')}</button></span>`).join('')}<button class="btn btn-sm" data-act="bl-add">${icon('plus')}Novo bloco</button></span></div>
      </div>
      <div class="table-wrap"><table class="table table-sm t-dir"><thead><tr><th>Projeto</th><th>Bloco</th><th class="c">Produtos</th><th>Sistema</th><th class="c">Prazo do time</th><th>Início dado pelo time</th><th class="c">Planejado × prazo</th></tr></thead><tbody>${linhas}</tbody></table></div></div>`;
  }

  function vCronograma() {
    const st = S();
    const crs = st.projetos.map(p => Calc.cronograma(st, p));
    const ok = crs.filter(c => c.inicio != null);
    const recs = Calc.alocacao(st).filter(l => l.tipo === 'Recuperacao');
    const recMap = new Map(recs.map(r => [r.projeto.id, r]));
    const ini = ok.length ? Math.min(...ok.map(c => c.inicio)) : null;
    const fim = ok.length ? Math.max(...ok.map(c => c.fimUtil)) : null;
    const meio = crs.reduce((s, c) => s + c.linhas.filter(l => l.menorQue1).length, 0);
    const minimos = crs.reduce((s, c) => s + c.linhas.filter(l => l.usouMinimo).length, 0);
    const pzMap = new Map(); ok.forEach(c => { const z = Calc.prazoProjetos(st, c); if (z) pzMap.set(c.projeto.id, z); });
    const pzs = [...pzMap.values()], dentro = pzs.filter(z => z.cabe).length;
    const grp = porBloco(st, crs), okG = grp.lista.filter(c => c.inicio != null);
    let gAnt;
    const resumo = grp.lista.map(c => (grp.agrupa && grp.nome(c) !== gAnt ? `<tr class="tr-grp"><td colspan="9">${esc((gAnt = grp.nome(c)) || 'Sem bloco')}${grp.tag(gAnt) ? ` <span class="tag-reap ${grp.tag(gAnt).cls}">${grp.tag(gAnt).t}</span>` : ''}</td></tr>` : '') + resumoLinha(c)).join('');
    function resumoLinha(c) { const pz = pzMap.get(c.projeto.id); return  `<tr class="${c.inicio == null ? 'off' : ''}"><td><span class="pdot" style="background:${c.projeto.cor}"></span><b>${esc(c.projeto.nome)}</b>${Charts.infoProdutos(c.projeto) ? `<small class="muted d-block">${esc(Charts.infoProdutos(c.projeto))}</small>` : ''}</td>
      <td class="c">${c.dias == null ? '—' : int(c.dias)}</td><td class="c">${c.projeto.fim ? fmtIso(c.projeto.fim) : '<span class="badge badge-warning">sem data</span>'}</td>
      <td class="c strong">${fmtD(c.inicio)}</td><td class="c ${c.diasCronograma > c.dias ? 'amber-t strong' : ''}" ${c.diasCronograma > c.dias ? `data-tip="Os módulos pedem mais dias que os ${int(c.dias)} informados: vale o mínimo de cada módulo e o projeto começa antes"` : ''}>${c.diasCronograma == null ? '—' : int(c.diasCronograma)}</td><td class="c">${pz ? fmtD(pz.inicio) : '—'}${pz && pz.proprio ? ' <span class="badge badge-info" data-tip="Data própria do projeto">próprio</span>' : ''}</td><td class="c">${pz ? int(pz.dias) : '—'}</td><td class="c">${badgePrazo(pz)}</td><td class="c">${c.fimAcompanhamento != null ? fmtD(c.fimAcompanhamento) : '—'}</td></tr>`; }
    const detalhes = ok.map(c => {
      const id = 'cr-' + c.projeto.id;
      return `<details class="card det" data-det="${id}" ${aberto.has(id) ? 'open' : ''}><summary><span class="pdot" style="background:${c.projeto.cor}"></span><b>${esc(c.projeto.nome)}</b>
          <span class="muted">${fmtD(c.inicio)} → ${fmtD(c.fimUtil)} · ${c.diasCronograma} dias${c.fimAcompanhamento != null ? ` · acompanhamento até ${fmtD(c.fimAcompanhamento)}` : ''}</span>${c.linhas.some(l => l.usouMinimo) ? `<span class="badge badge-info">${c.linhas.filter(l => l.usouMinimo).length} no mínimo do módulo</span>` : ''}${c.linhas.some(l => l.menorQue1) ? `<span class="badge badge-warning">${c.linhas.filter(l => l.menorQue1).length} com menos de 1 dia</span>` : ''}${icon('chevronDown', 'chev')}</summary>
        <div class="table-wrap"><table class="table table-sm"><thead><tr><th>Módulo</th><th class="c">% do módulo</th><th class="c">Dias exatos</th><th class="c">Mínimo do módulo</th><th class="c">Dias úteis</th><th class="c">Início</th><th class="c">Fim</th><th>Observação</th></tr></thead>
        <tbody>${c.linhas.map(l => `<tr><td><i class="sw" style="background:${Charts.corModulo(st, l.modulo.id)}"></i>${esc(l.modulo.nome)}</td><td class="c">${pct(l.pct)}</td><td class="c">${num(l.diasExatos, 1)}</td><td class="c">${l.minimo || '—'}</td><td class="c strong ${l.usouMinimo ? 'amber-t' : ''}">${l.diasUteis}</td><td class="c">${fmtD(l.inicio)}</td><td class="c">${fmtD(l.fim)}</td><td class="obs">${esc(l.observacao)}</td></tr>`).join('')}${c.acompanhamento.map(a => `<tr class="acomp-row"><td><i class="sw sw-acomp" style="--c:${Charts.corFase(st, a.fase.id)}"></i>${esc(a.fase.nome)}</td><td class="c" colspan="3"><span class="muted">acompanhamento · ${pct(a.dedicacao)} de uma pessoa${a.proprio ? ' · tempo deste projeto' : ''}</span></td><td class="c strong">${a.diasUteis}</td><td class="c">${fmtD(a.inicio)}</td><td class="c">${fmtD(a.fim)}</td><td class="obs">Depois da entrega</td></tr>`).join('')}</tbody></table></div></details>`;
    }).join('');
    return `${cabecalho('cronograma', 'Cronograma calculado', 'Todo o planejamento sai daqui: cada módulo ocupa os seus dias, em sequência, e o último termina no fim de vigência. Mude as opções e veja o cronograma se refazer na hora.',
      `<button class="btn" data-act="print">${icon('print')}Imprimir</button><button class="btn" data-act="excel">${icon('download')}Excel</button>`)}
      ${opcoesCalculo()}
      ${avisoReplanejados(st)}
      ${(() => { const a = projetosAntes(st); if (!a.length) return ''; const modo = modoAntes(st.config);
        return dica(`<b>${a.length === 1 ? '1 projeto começaria' : a.length + ' projetos começariam'} antes do início do planejamento (${fmtD(Calc.inicioPlanejamento(st.config))}):</b> ${a.map(c => `${esc(c.projeto.nome)} (${fmtD(c.inicio)})`).join(', ')}. ${modo === 'recuperar' ? 'O cronograma continua igual e o trabalho dos dias que ficaram para trás vira uma <b>recuperação</b>, com pessoas a mais até o fim de vigência (veja abaixo e na linha do tempo).' : modo === 'apertar' ? 'Na alocação e na capacity, os módulos deles são <b>apertados</b> até o fim de vigência, com mais pessoas ao mesmo tempo.' : 'Na capacity, o trabalho de antes é considerado <b>já feito</b>.'} Mude isso no <a href="#/capacity">passo 5</a>.`, 'warn'); })()}
      ${cardDiretoria(st, grp.lista, pzMap)}
      <div class="kpis kpis-6 mt-3">${stat('Projetos no cronograma', `${ok.length}<small>/${crs.length}</small>`, crs.length - ok.length ? `${crs.length - ok.length} sem fim de vigência ou dias` : 'todos calculados')}
        ${stat('Primeiro início', fmtD(ini), ini != null ? 'o projeto que começa antes' : '')}
        ${stat('Último fim', fmtD(fim), fim != null ? 'o fim de vigência mais distante' : '')}
        ${stat('Dentro do prazo do time', pzs.length ? `${dentro}<small>/${pzs.length}</small>` : '—', pzs.length ? (pzs.length - dentro ? `${pzs.length - dentro} ${pzs.length - dentro === 1 ? 'pede' : 'pedem'} mais dias que o prazo` : 'todos cabem na janela') : '', pzs.length - dentro ? 'red' : '')}
        ${stat('Módulos no mínimo', int(minimos), st.config.minimoModulo === 'nao' ? 'opção desligada: só a proporção' : 'a proporção deu menos que os dias do módulo', minimos ? 'amber' : '')}
        ${stat('Módulos com menos de 1 dia', int(meio), st.config.menorQue1 === 'divide' ? 'dividem o dia com o vizinho' : 'contados como 1 dia inteiro', meio ? 'amber' : '')}</div>
      ${ok.length ? `<div class="card card-pad mt-3"><div class="card-title"><div><h3>Linha do tempo</h3><span class="hint">Passe o mouse numa barra para ver as datas do módulo. ◆ = fim de vigência. Colchete em cima = prazo do time de projetos (azul cabe, vermelho não cabe). Nas escalas maiores, role para os lados.</span></div>
          <div class="gantt-tools"><span class="opt-l">Escala</span><div class="segmented" role="group">${Object.entries(Charts.ESCALAS).map(([k, e]) => `<button class="${escalaGantt() === k ? 'on' : ''}" data-act="gantt-escala" data-v="${k}">${e.nome}</button>`).join('')}</div></div></div>
        ${Charts.gantt(st, okG, { escala: escalaGantt(), recuperacao: recMap, prazo: pzMap, grupoDe: grp.agrupa ? c => grp.nome(c) : null, tagGrupo: grp.tag })}${Charts.legendaModulos(st, new Set(ok.flatMap(c => c.linhas.map(l => l.modulo.id))))}${Charts.legendaFases(st, new Set(ok.flatMap(c => c.acompanhamento.map(a => a.fase.id))))}${recs.length ? '<div class="legend"><span><i class="lg-perdido"></i>Dias de atraso (antes do início do planejamento)</span><span><i style="background:var(--red)"></i>Recuperação: pessoas a mais até o fim de vigência</span></div>' : ''}</div>`
        : `<div class="card mt-3"><div class="empty">${icon('gantt')}<b>Nada para mostrar ainda</b><span>Informe os dias úteis e o fim de vigência dos projetos no <a href="#/projetos">passo 2</a>.</span></div></div>`}
      ${cardRecuperacao(recs)}
      <div class="card mt-3"><div class="card-head"><h3>Resumo por projeto</h3><span class="hint">Prazo do time de projetos: ${st.config.prazoMeses ?? 2} ${Number(st.config.prazoMeses ?? 2) === 1 ? 'mês' : 'meses'} antes do fim de vigência, ou a data própria do projeto.</span></div><div class="table-wrap"><table class="table table-sm t-res">
        <thead><tr><th>Projeto</th><th class="c">Dias úteis</th><th class="c">Fim de vigência</th><th class="c">Início planejado</th><th class="c">Dias no cronograma</th><th class="c" data-tip="Início da janela dada pelo time de projetos">Início do prazo</th><th class="c">Dias do prazo</th><th class="c">Planejado × prazo</th><th class="c">Acompanhamento até</th></tr></thead><tbody>${resumo}</tbody></table></div></div>
      ${ok.length ? `<div class="row between mt-4 mb-2"><h2 class="sec-t m0">Módulos de cada projeto</h2><span class="row gap-1"><button class="btn btn-sm btn-ghost" data-act="det-all" data-v="1">Abrir todos</button><button class="btn btn-sm btn-ghost" data-act="det-all" data-v="0">Fechar todos</button></span></div><div class="col gap-2">${detalhes}</div>` : ''}
      ${navPassos('cronograma')}`;
  }

  /* ======================= Passo 4: Alocação ======================= */
  function vAlocacao() {
    const st = S(), cfg = st.config;
    const linhas = Calc.alocacao(st);
    const etapas = linhas.filter(l => l.tipo === 'Etapa');
    const total = etapas.reduce((s, l) => s + l.esforco, 0);
    const pctIn = (v, attrs, rot) => `<span class="pct-in"><input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" min="0" max="100" step="5" ${attrs} value="${v ? +(v * 100).toFixed(2) : ''}" placeholder="0" aria-label="${rot}"><i>%</i></span>`;
    const blocos = st.projetos.map(p => {
      const ls = etapas.filter(l => l.projeto === p);
      if (!ls.length) return '';
      const id = 'al-' + p.id;
      const rec = linhas.find(l => l.tipo === 'Recuperacao' && l.projeto === p);
      const acs = linhas.filter(l => l.tipo === 'Acompanhamento' && l.projeto === p);
      const esf = ls.reduce((s, l) => s + l.esforco, 0) + (rec ? rec.esforco : 0) + acs.reduce((s, l) => s + l.esforco, 0);
      const datas = ls.filter(l => l.ini != null);
      const periodo = datas.length ? `${fmtD(Math.min(...datas.map(l => l.ini)))} → ${fmtD(Math.max(...datas.map(l => l.fim)))}` : 'sem datas';
      const origem = ls.some(l => l.origem === 'apertado') ? `<span class="badge badge-warning" data-tip="Começaria antes do início do planejamento: os módulos foram apertados até o fim de vigência">apertado × ${num(ls[0].fatorAperto, 1)}</span>`
        : rec ? `<span class="badge badge-danger" data-tip="Começaria ${rec.diasAtraso} dias úteis antes do início do planejamento: o trabalho desses dias é recuperado por pessoas a mais até o fim de vigência">${rec.diasAtraso} dias de atraso · +${rec.extras} ${rec.extras === 1 ? 'pessoa' : 'pessoas'}</span>`
        : ls.some(l => l.origem === 'antes do planejamento') ? '<span class="badge badge-danger">todo antes do planejamento</span>'
        : ls.some(l => l.origem === 'cronograma') ? '<span class="badge badge-success">datas do cronograma</span>' : ls.some(l => l.origem === 'manual') ? '<span class="badge badge-info">datas digitadas</span>' : '<span class="badge badge-warning">sem datas</span>';
      const maxP = Math.max(0, ...ls.map(l => l.pessoas)) + (rec ? rec.pessoas : 0);
      const rows = ls.map(l => {
        const m = l.modulo, k = `${p.id}-${m.id}`;
        const datasCel = l.origem === 'cronograma' || l.origem === 'apertado' || l.origem === 'antes do planejamento' || l.origem === 'atrasado'
          ? `<td class="c">${fmtD(l.ini)}</td><td class="c">${fmtD(l.fim)}</td>`
          : `<td class="c">${campoData(Calc.toIso(l.ini), `data-act="al-ini" data-p="${p.id}" data-m="${m.id}" data-k="ai-${k}" aria-label="Início"`, 'input-sm')}</td><td class="c">${campoData(Calc.toIso(l.fim), `data-act="al-fim" data-p="${p.id}" data-m="${m.id}" data-k="af-${k}" aria-label="Fim"`, 'input-sm')}</td>`;
        return `<tr><td><i class="sw" style="background:${Charts.corModulo(st, m.id)}"></i>${esc(m.nome)}</td>${datasCel}
          <td class="c">${l.diasModulo}</td>
          <td class="c">${pctIn(l.reap, `data-act="al-reap" data-p="${p.id}" data-m="${m.id}" data-k="ar-${k}"`, 'Reaproveitamento')}</td>
          <td class="c strong">${num(l.esforco, 1)}${l.perdido > 0.05 ? `<small class="muted d-block" data-tip="Parte do módulo que caía antes do início do planejamento: foi para a recuperação">${num(l.perdido, 1)} na recuperação</small>` : ''}</td><td class="c">${l.diasUteis || '—'}</td><td class="c strong">${l.diasUteis ? num(l.pessoas, 2) : '—'}</td></tr>`;
      }).join('') + (rec ? `<tr class="rec-row"><td><i class="sw" style="background:var(--red)"></i><b>Recuperação do atraso</b><small class="muted d-block">${rec.diasAtraso} dias úteis antes do planejamento</small></td><td class="c">${fmtD(rec.ini)}</td><td class="c">${fmtD(rec.fim)}</td><td class="c">—</td><td class="c">—</td>
          <td class="c strong">${num(rec.esforco, 1)}</td><td class="c">${rec.diasUteis}</td><td class="c strong red">${num(rec.pessoas, 2)}<small class="d-block">${comoFicaRec(rec)}</small></td></tr>` : '')
        + acs.map(a => `<tr class="acomp-row"><td><i class="sw sw-acomp" style="--c:${Charts.corFase(st, a.fase.id)}"></i>${esc(a.fase.nome)}<small class="muted d-block">acompanhamento depois da entrega${a.origem === 'antes do planejamento' ? ' · antes do planejamento' : ''}</small></td><td class="c">${fmtD(a.ini)}</td><td class="c">${fmtD(a.fim)}</td><td class="c">${a.diasModulo}</td><td class="c"><span class="muted" data-tip="Dedicação: quanto da pessoa a fase ocupa. Mude no passo 1.">${pct(a.dedicacao)}</span></td>
          <td class="c strong">${num(a.esforco, 1)}</td><td class="c">${a.diasUteis || '—'}</td><td class="c strong">${a.diasUteis ? num(a.pessoas, 2) : '—'}</td></tr>`).join('');
      return `<details class="card det" data-det="${id}" ${aberto.has(id) ? 'open' : ''}><summary><span class="pdot" style="background:${p.cor}"></span><b>${esc(p.nome)}</b><span class="muted">${periodo}</span>${origem}<span class="sum-fte">${num(esf, 1)} pessoa-dias${maxP ? ` · até ${num(maxP, 1)} ${maxP < 1.05 && maxP > 0.95 ? 'pessoa' : 'pessoas'}` : ''}</span>${icon('chevronDown', 'chev')}</summary>
        <div class="apply-all"><span>Aplicar a todos os módulos deste projeto:</span>
          <span class="pct-in"><input class="input input-sm num-in" type="text" inputmode="decimal" autocomplete="off" min="0" max="100" step="5" placeholder="0" data-apply-r="${p.id}" aria-label="Reaproveitamento para todos"><i>%</i></span><button class="btn btn-sm" data-act="al-apply-r" data-p="${p.id}">Reaproveitamento</button></div>
        <div class="table-wrap"><table class="table table-sm t-al"><thead><tr><th>Módulo</th><th class="c">Início</th><th class="c">Fim</th><th class="c">Dias do módulo</th><th class="c">Reaproveitado</th><th class="c">Esforço (pessoa-dias)</th><th class="c">Dias úteis do período</th><th class="c">Pessoas</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
    }).join('');
    const dem = linhas.filter(l => l.tipo === 'Demanda');
    const demRows = dem.map(l => { const d = l.demanda; return `<tr>
      <td><input class="input input-sm" data-act="dm-nome" data-id="${d.id}" data-k="dn-${d.id}" value="${esc(d.nome)}" placeholder="Ex.: Sustentação" aria-label="Nome da demanda"></td>
      <td><input class="input input-sm" data-act="dm-jornada" data-id="${d.id}" data-k="dj-${d.id}" value="${esc(d.jornada)}" placeholder="Jornada" aria-label="Jornada"></td>
      <td class="c">${campoData(d.inicio, `data-act="dm-inicio" data-id="${d.id}" data-k="di-${d.id}" aria-label="Início"`, 'input-sm')}</td>
      <td class="c">${campoData(d.fim, `data-act="dm-fim" data-id="${d.id}" data-k="df-${d.id}" aria-label="Fim"`, 'input-sm')}</td>
      <td class="c"><input class="input input-sm hora-in" data-act="dm-horas" data-id="${d.id}" data-k="dh-${d.id}" value="${fmtHoras(d.horas)}" placeholder="h:mm" aria-label="Horas por dia"></td>
      <td class="c">${pctIn(d.reap, `data-act="dm-reap" data-id="${d.id}" data-k="dr-${d.id}"`, 'Reaproveitamento')}</td>
      <td class="c">${l.diasUteis || '—'}</td><td class="c strong">${l.diasUteis ? num(l.pessoas, 2) : '—'}</td><td class="c"><button class="btn btn-ghost btn-icon btn-sm" data-act="dm-del" data-id="${d.id}" data-tip="Excluir demanda">${icon('trash')}</button></td></tr>`; }).join('');
    return `${cabecalho('alocacao', 'Esforço e pessoas', 'Cada módulo de cada projeto tem um esforço em pessoa-dias, que vem do peso do módulo. Dividido pelos dias úteis do período, ele diz quantas pessoas o módulo ocupa. Isso alimenta a capacity mensal.',
      `<button class="btn" data-act="excel">${icon('download')}Excel</button>`)}
      <div class="card card-pad opts">
        <div class="opt"><span class="opt-l">${icon('clock')}Horas de um dia de trabalho</span><input class="input input-sm hora-in" data-act="cfg-carga" data-k="cfg-carga" value="${fmtHoras(cfg.cargaDiaria)}" aria-label="Carga horária diária"></div>
        <div class="opt"><span class="opt-l">Esforço total dos projetos</span><b class="opt-v">${num(total, 1)} pessoa-dias</b></div>
      </div>
      ${dica(`<b>Esforço</b> = dias exatos do módulo no projeto × (100% − reaproveitado). <b>Pessoas</b> = esforço ÷ dias úteis do período. Com as datas do cronograma, cada módulo ocupa cerca de <b>1 pessoa</b> enquanto dura, e os módulos de um projeto vêm um depois do outro. Projeto que começaria antes do início do planejamento ganha uma linha de <b>recuperação do atraso</b>: o esforço dos dias que ficaram para trás, refeito por pessoas a mais até o fim de vigência. <b>Reaproveitado</b> é a parte que já existe em outro projeto: 40% reaproveitado = o módulo pede 60% do esforço. Os dias úteis seguem a opção do cronograma (passo 3).`)}
      <div class="row between mt-4 mb-2"><h2 class="sec-t m0">Projetos <small class="muted">${num(total, 1)} pessoa-dias no total</small></h2><span class="row gap-1"><button class="btn btn-sm btn-ghost" data-act="det-all" data-v="1">Abrir todos</button><button class="btn btn-sm btn-ghost" data-act="det-all" data-v="0">Fechar todos</button></span></div>
      <div class="col gap-2">${blocos || `<div class="card"><div class="empty">${icon('users')}<b>Nenhum projeto</b><span>Cadastre no <a href="#/projetos">passo 2</a>.</span></div></div>`}</div>
      <div class="card mt-4"><div class="card-head"><h3>Demandas do dia a dia</h3><button class="btn btn-sm btn-primary" data-act="dm-add">${icon('plus')}Nova demanda</button></div>
        <p class="hint card-hint">Sustentação e outras demandas fora dos projetos: informe o período e quantas horas por dia elas tomam da equipe. ${fmtHoras(cfg.cargaDiaria)} por dia = 1 pessoa.</p>
        <div class="table-wrap"><table class="table table-sm"><thead><tr><th>Demanda</th><th>Jornada</th><th class="c">Início</th><th class="c">Fim</th><th class="c">Horas por dia</th><th class="c">Reaproveitado</th><th class="c">Dias úteis</th><th class="c">Pessoas</th><th></th></tr></thead>
        <tbody>${demRows || '<tr><td colspan="9" class="muted c">Nenhuma demanda.</td></tr>'}</tbody></table></div><div class="add-fim"><button class="btn btn-sm btn-primary" data-act="dm-add">${icon('plus')}Nova demanda</button></div></div>
      ${navPassos('alocacao')}`;
  }

  /* ======================= Passo 5: Capacity mensal ======================= */
  let modoCap = 'equipe';
  function vCapacity() {
    const st = S(), cfg = st.config;
    const cap = Calc.capacity(st);
    const M = cap.meses;
    const pico = M.reduce((a, m) => (!a || m.necessario > a.necessario ? m : a), null);
    const add = M.reduce((a, m) => (!a || m.adicional > a.adicional ? m : a), null);
    const acima = M.filter(m => m.adicional > 0);
    const media = M.length ? M.reduce((s, m) => s + m.necessario, 0) / M.length : 0;
    const th = M.map(m => `<th class="c">${Charts.mesCurto(m.mes)}</th>`).join('');
    const temRec = M.some(m => m.recuperacao > 0);
    const corLeg = p => (p.recuperacao ? `background:repeating-linear-gradient(45deg, ${p.cor || '#46606F'} 0 3px, color-mix(in srgb, ${p.cor || '#46606F'} 35%, transparent) 3px 6px)` : `background:${p.cor || '#46606F'}`);
    const linhaProj = modoCap === 'projetos' ? cap.porProjeto.map(p => `<tr class="sub"><td><span class="pdot" style="${corLeg(p)}"></span>${esc(p.nome)}</td>${M.map(m => `<td class="c">${p.valores[m.mes] ? num(p.valores[m.mes], 1) : ''}</td>`).join('')}</tr>`).join('') : '';
    const seg = `<div class="segmented" role="group"><button class="${modoCap === 'equipe' ? 'on' : ''}" data-act="cap-modo" data-v="equipe">Equipe atual × adicional</button><button class="${modoCap === 'projetos' ? 'on' : ''}" data-act="cap-modo" data-v="projetos">Por projeto</button></div>`;
    const legenda = modoCap === 'projetos'
      ? `<div class="legend">${cap.porProjeto.map(p => `<span><i style="${corLeg(p)}"></i>${esc(p.nome)}</span>`).join('')}<span><i class="lg-line"></i>Equipe atual</span></div>`
      : '<div class="legend"><span><i style="background:color-mix(in srgb, var(--green) 16%, transparent);border:1px solid color-mix(in srgb, var(--green) 40%, transparent)"></i>Equipe atual (capacidade)</span><span><i style="background:var(--green)"></i>Necessário coberto pela equipe</span><span><i style="background:var(--red)"></i>FTE adicional</span><span><i class="lg-line dark"></i>FTE necessário</span></div>';
    return `${cabecalho('capacity', 'Capacity mensal', 'Em cada mês, soma as pessoas de todos os módulos e demandas ativos, pelos dias úteis em que cada um cai no mês, e compara com a equipe atual (FTE 4 = 4 pessoas). O que passa da equipe é o FTE adicional.',
      `<a class="btn btn-primary" href="#/apresentacao">${icon('play')}Apresentação</a><button class="btn" data-act="print">${icon('print')}Imprimir</button><button class="btn" data-act="excel">${icon('download')}Excel</button>`)}
      <div class="card card-pad opts">
        <div class="opt"><span class="opt-l">${icon('calendar')}Primeiro mês</span>${campoMes(cfg.mesInicio, `data-act="cfg-mes" data-k="cfg-mes" aria-label="Primeiro mês"`, 'input-sm')}</div>
        <div class="opt"><span class="opt-l">Período</span><div class="segmented" role="group"><button class="${cfg.periodo !== 'fixo' ? 'on' : ''}" data-act="cfg-periodo" data-v="auto" data-tip="Vai do primeiro mês até o último mês com trabalho (módulos, recuperação, acompanhamento e demandas)">Até o último projeto</button><button class="${cfg.periodo === 'fixo' ? 'on' : ''}" data-act="cfg-periodo" data-v="fixo" data-tip="Mostra uma quantidade fixa de meses">Quantidade fixa</button></div>${cfg.periodo === 'fixo' ? '' : `<small class="muted">${M.length} meses: ${Charts.mesCurto(M[0].mes)} a ${Charts.mesCurto(M[M.length - 1].mes)}</small>`}</div>
        ${cfg.periodo !== 'fixo' ? '' : `<div class="opt"><span class="opt-l">Quantidade de meses</span><input type="text" inputmode="decimal" autocomplete="off" class="input input-sm num-in" min="1" max="120" data-act="cfg-meses" data-k="cfg-meses" value="${cfg.meses}" aria-label="Quantidade de meses"></div>`}
        <div class="opt"><span class="opt-l">${icon('users')}FTE atual (todos os meses)</span><input type="text" inputmode="decimal" autocomplete="off" class="input input-sm num-in" min="0" step="0.5" data-act="cfg-fte" data-k="cfg-fte" value="${cfg.fteAtualPadrao}" aria-label="FTE atual padrão"></div>
        <div class="opt"><span class="opt-l" data-tip="Parte do tempo da equipe que sobra para os projetos e demandas, tirando férias, reuniões e afins">Disponibilidade da equipe</span><span class="pct-in"><input type="text" inputmode="decimal" autocomplete="off" class="input input-sm num-in" min="10" max="100" step="5" data-act="cfg-disp" data-k="cfg-disp" value="${Math.round(cap.disponibilidade * 100)}" aria-label="Disponibilidade da equipe"><i>%</i></span></div>
        <div class="opt grow r"><button class="btn btn-sm btn-ghost" data-act="fte-limpar" ${Object.keys(st.fteAtual).length ? '' : 'disabled'} data-tip="Volta todos os meses para o FTE atual padrão">${icon('refresh')}Limpar ajustes por mês</button></div>
      </div>
      ${opcoesPlanejamento()}
      ${avisoFora(cap)}
      ${cardRecuperacao(Calc.alocacao(st).filter(l => l.tipo === 'Recuperacao'), true)}
      <div class="kpis mt-3">
        ${stat('Pessoas a mais no pico', int(cap.contratar), cap.contratar ? 'arredondado para cima: pessoas inteiras' : 'a equipe dá conta', cap.contratar ? 'red' : 'green')}
        ${stat('Pico de FTE necessário', pico && pico.necessario ? num(pico.necessario, 1) : '—', pico && pico.necessario ? Charts.mesCurto(pico.mes) : '')}
        ${stat('Maior FTE adicional', add && add.adicional ? num(add.adicional, 1) : '0', add && add.adicional ? Charts.mesCurto(add.mes) : 'a equipe dá conta', add && add.adicional ? 'red' : 'green')}
        ${stat('Meses acima da equipe', `${acima.length}<small>/${M.length}</small>`, acima.length ? `${Charts.mesCurto(acima[0].mes)} a ${Charts.mesCurto(acima[acima.length - 1].mes)}` : '')}
        ${stat('Média de FTE necessário', num(media, 1), 'no período')}
      </div>
      <div class="card card-pad mt-3"><div class="card-title"><h3>FTE por mês</h3>${seg}</div><div class="chart-wrap">${Charts.capacity(cap, { modo: modoCap })}</div>${legenda}</div>
      <div class="card mt-3"><div class="card-head"><h3>Tabela mês a mês</h3><span class="hint">Mude o FTE atual de um mês direto na tabela.</span></div>
        <div class="table-wrap"><table class="table table-sm t-cap"><thead><tr><th>Métrica</th>${th}</tr></thead><tbody>
          <tr><td class="strong">FTE necessário</td>${M.map(m => `<td class="c strong">${num(m.necessario, 1)}</td>`).join('')}</tr>
          ${M.some(m => m.acompanhamento > 0) ? `<tr class="sub"><td>do acompanhamento depois da entrega</td>${M.map(m => `<td class="c">${m.acompanhamento > 0 ? num(m.acompanhamento, 1) : ''}</td>`).join('')}</tr>` : ''}
          ${temRec ? `<tr class="sub"><td>da recuperação de atraso</td>${M.map(m => `<td class="c ${m.recuperacao > 0 ? 'red' : 'muted'}">${m.recuperacao > 0 ? num(m.recuperacao, 1) : ''}</td>`).join('')}</tr>` : ''}
          ${linhaProj}
          <tr><td class="strong">FTE atual</td>${M.map(m => `<td class="c"><input class="input input-xs ${st.fteAtual[m.mes] != null ? 'mexido' : ''}" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.5" data-act="fte-mes" data-mes="${m.mes}" data-k="fm-${m.mes}" value="${m.atual}" aria-label="FTE atual em ${Charts.mesCurto(m.mes)}"></td>`).join('')}</tr>
          <tr><td class="strong">FTE adicional</td>${M.map(m => `<td class="c ${m.adicional > 0 ? 'red strong' : 'muted'}">${num(m.adicional, 1)}</td>`).join('')}</tr>
        </tbody></table></div></div>
      ${navPassos('capacity')}`;
  }

  /** Início do planejamento e o que fazer com projeto que começaria antes dele (passos 3 e 5) */
  function opcoesPlanejamento() {
    const cfg = S().config;
    const lim = Calc.inicioPlanejamento(cfg);
    const modo = modoAntes(cfg);
    const bt = (v, txt, tip) => `<button class="${modo === v ? 'on' : ''}" data-act="cfg-antes" data-v="${v}" data-tip="${tip}">${txt}</button>`;
    return `<div class="card card-pad opts mt-3">
      <div class="opt"><span class="opt-l">${icon('play')}Início do planejamento</span>${campoData(cfg.inicioPlanejamento, `data-act="cfg-iniplan" data-k="cfg-iniplan" aria-label="Início do planejamento"`, 'input-sm')}${cfg.inicioPlanejamento ? '' : `<small class="muted">vazio = ${fmtD(lim)} (1º mês da capacity)</small>`}</div>
      <div class="opt"><span class="opt-l">Projeto que começaria antes disso</span><div class="segmented" role="group">
        ${bt('recuperar', 'Recuperar com pessoas a mais', 'O cronograma continua igual. O trabalho dos dias que ficaram para trás é refeito por pessoas a mais, do início do planejamento até o fim de vigência, e aparece separado na linha do tempo')}
        ${bt('apertar', 'Apertar os módulos', 'Os módulos são apertados entre o início do planejamento e o fim de vigência, na mesma ordem, com mais pessoas ao mesmo tempo')}
        ${bt('ignorar', 'Considerar já feito', 'O trabalho de antes já foi feito: só conta o que cai a partir do início do planejamento')}</div></div>
    </div>`;
  }
  /** Projetos em que a proporção deixou módulos abaixo do mínimo: o app aponta e mostra o replanejado */
  function avisoReplanejados(st) {
    const lista = st.projetos.map(p => Calc.cronograma(st, p)).filter(c => c.linhas.some(l => l.usouMinimo));
    if (!lista.length) return '';
    const item = c => `<li><b>${esc(c.projeto.nome)}</b>: informado ${int(c.dias)} dias úteis, <b>replanejado para ${int(c.diasCronograma)}</b>${c.inicio != null ? ` (começa em ${fmtD(c.inicio)})` : ''}. ${c.linhas.filter(l => l.usouMinimo).map(l => `${esc(l.modulo.nome)} ${l.proporcao} → ${l.diasUteis}`).join(' · ')}</li>`;
    return dica(`<b>${lista.length === 1 ? '1 projeto não coube' : lista.length + ' projetos não couberam'} nos dias úteis informados.</b> Pela proporção, alguns módulos ficariam abaixo do mínimo deles (passo 1), então o cronograma foi replanejado com o mínimo e encaixado até o fim de vigência:<ul class="plain-list">${lista.map(item).join('')}</ul>Para ver só a proporção, mude a opção <b>Mínimo do módulo</b> no <a href="#/cronograma">passo 3</a>.`, 'warn');
  }
  const modoAntes = cfg => (cfg.antesDoInicio === 'ignorar' || cfg.antesDoInicio === 'apertar' ? cfg.antesDoInicio : 'recuperar');
  /** "1 pessoa por 30 dias + 1 por 20 dias" */
  function comoFicaRec(r) {
    const p = n => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
    if (r.cheias && r.diasResto) return `${p(r.cheias)} por ${r.diasUteis} dias + 1 por ${r.diasResto} dias`;
    if (r.cheias) return `${p(r.cheias)} por ${r.diasUteis} dias`;
    return `1 pessoa por ${r.diasResto} dias`;
  }
  /** Quadro da recuperação de atraso (passos 3 e 5) */
  function cardRecuperacao(recs, compacto) {
    if (!recs.length) return '';
    const total = recs.reduce((s, r) => s + r.extras, 0);
    const rows = recs.map(r => `<tr><td><span class="pdot" style="background:${r.projeto.cor}"></span><b>${esc(r.projeto.nome)}</b><small class="muted d-block">começaria em ${fmtD(r.inicioCronograma)}</small></td><td class="c strong red">${r.diasAtraso}</td>
      <td class="c">${fmtD(r.ini)} → ${fmtD(r.fim)}<small class="muted d-block">${r.diasUteis} dias úteis</small></td><td class="c">${num(r.esforco, 1)}</td><td class="c strong red">+${r.extras}<small class="muted d-block">${num(r.pessoas, 2)} FTE</small></td><td>${comoFicaRec(r)}</td></tr>`).join('');
    return `<div class="card mt-3 card-rec"><div class="card-head"><h3>${icon('alert')}Recuperação de atraso</h3><span class="hint">${recs.length === 1 ? '1 projeto começa' : recs.length + ' projetos começam'} atrasado: ${total} ${total === 1 ? 'pessoa' : 'pessoas'} a mais no total dos projetos, para chegar no fim de vigência${compacto ? ', já somadas no FTE necessário' : ''}.</span></div>
      <p class="hint card-hint">O fim de vigência não muda e o cronograma segue no ritmo normal. O trabalho dos dias que ficaram antes do início do planejamento é refeito em paralelo, até o fim de vigência: <b>pessoas a mais = esforço atrasado ÷ dias que sobram</b>, arredondado para cima.</p>
      <div class="table-wrap"><table class="table table-sm"><thead><tr><th>Projeto</th><th class="c">Dias de atraso</th><th class="c">Período da recuperação</th><th class="c">Esforço atrasado (pessoa-dias)</th><th class="c">Pessoas a mais</th><th>Como montar</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  /** Projetos que começariam antes do planejamento */
  function projetosAntes(st) {
    const lim = Calc.inicioPlanejamento(st.config);
    if (lim == null) return [];
    return st.projetos.map(p => Calc.cronograma(st, p)).filter(c => c.inicio != null && c.inicio < lim);
  }
  /** Esforço que não entra no gráfico */
  function avisoFora(cap) {
    const f = cap.fora, itens = [];
    if (f.antes > 0.05) itens.push(`<b>${num(f.antes, 1)} pessoa-dias</b> caem antes do primeiro mês e não aparecem no gráfico.`);
    if (f.depois > 0.05) itens.push(`<b>${num(f.depois, 1)} pessoa-dias</b> caem depois do último mês: aumente a quantidade de meses.`);
    if (f.semData.length) itens.push(`Sem fim de vigência nem datas digitadas, fora da conta: <b>${f.semData.map(esc).join(', ')}</b>.`);
    if (f.passado.length) itens.push(`Terminam antes do início do planejamento, fora da conta: <b>${f.passado.map(esc).join(', ')}</b>.`);
    return itens.length ? dica(`<b>Nem todo o esforço está no gráfico.</b><ul class="plain-list">${itens.map(x => `<li>${x}</li>`).join('')}</ul>`, 'warn') : '';
  }

  /* ======================= Feriados ======================= */
  function vFeriados() {
    const st = S();
    const anos = [...new Set(st.feriados.map(d => +d.slice(0, 4)))].sort();
    const difs = anos.map(a => {
      const calc = Calc.feriadosSP(a), lista = st.feriados.filter(d => +d.slice(0, 4) === a);
      const falta = calc.filter(f => !lista.includes(f.data));
      const sobra = lista.filter(d => !calc.some(f => f.data === d));
      return { ano: a, falta, sobra };
    }).filter(x => x.falta.length || x.sobra.length);
    const rows = st.feriados.map(d => { const w = Calc.weekday(Calc.toDay(d)); return `<tr class="${w === 0 || w === 6 ? 'off' : ''}"><td class="c strong">${fmtIso(d)}</td><td>${DIAS_SEMANA[w]}${w === 0 || w === 6 ? ' <small class="muted">(fim de semana: não muda nada)</small>' : ''}</td>
      <td><input class="input input-sm" data-act="fer-nome" data-d="${d}" data-k="fn-${d}" value="${esc((st.nomesFeriados || {})[d] || '')}" placeholder="Nome (opcional)" aria-label="Nome do feriado"></td>
      <td class="c"><button class="btn btn-ghost btn-icon btn-sm" data-act="fer-del" data-d="${d}" data-tip="Tirar este feriado">${icon('trash')}</button></td></tr>`; }).join('');
    const ano = new Date().getFullYear();
    return `<div class="ds-page-head"><div><div class="eyebrow">Apoio</div><h1>Feriados</h1><p>Usados na alocação (como na planilha) e no cronograma quando a opção <b>Dias úteis + feriados</b> estiver escolhida. Hoje o cronograma ${st.config.calendario === 'feriados' ? '<b>considera</b>' : '<b>não considera</b>'} os feriados.</p></div></div>
      <div class="layout-side">
        <div class="card"><div class="card-head"><h3>${st.feriados.length} feriados</h3><button class="btn btn-sm btn-ghost" data-act="fer-limpar" ${st.feriados.length ? '' : 'disabled'}>${icon('trash')}Tirar todos</button></div>
          <div class="table-wrap"><table class="table table-sm"><thead><tr><th class="c">Data</th><th>Dia da semana</th><th>Nome</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="c muted">Nenhum feriado.</td></tr>'}</tbody></table></div></div>
        <aside class="col gap-3">
          <div class="card card-pad"><h3>Adicionar um feriado</h3><div class="field mt-2"><label class="label">Data</label>${campoData('', `id="fer-data" data-k="fer-data" aria-label="Data do feriado"`)}</div><div class="field"><label class="label">Nome</label><input class="input" id="fer-nomenovo" placeholder="Ex.: Ponte de Natal"></div><button class="btn btn-primary mt-3" data-act="fer-add">${icon('plus')}Adicionar</button></div>
          <div class="card card-pad"><h3>Gerar feriados de São Paulo</h3><p class="hint mt-1">Nacionais, do estado e da cidade de São Paulo, com Carnaval, Sexta-feira Santa e Corpus Christi calculados pela Páscoa.</p>
            <div class="row gap-1 mt-2"><input type="text" inputmode="decimal" autocomplete="off" class="input num-in" id="fer-ano1" value="${anos[0] || ano}" aria-label="Do ano"><span class="muted">até</span><input type="text" inputmode="decimal" autocomplete="off" class="input num-in" id="fer-ano2" value="${anos[anos.length - 1] || ano + 2}" aria-label="Até o ano"></div>
            <button class="btn mt-3" data-act="fer-gerar">${icon('sparkles')}Gerar e somar à lista</button></div>
          ${difs.length ? dica(`<b>Conferência com o calendário calculado:</b><ul class="small-list">${difs.map(x => `<li><b>${x.ano}:</b> ${x.falta.length ? `faltam ${x.falta.map(f => `${fmtIso(f.data)} (${esc(f.nome)})`).join(', ')}` : ''}${x.falta.length && x.sobra.length ? '; ' : ''}${x.sobra.length ? `não batem: ${x.sobra.map(fmtIso).join(', ')}` : ''}</li>`).join('')}</ul><button class="btn btn-sm mt-2" data-act="fer-corrigir">${icon('check')}Trocar pela lista calculada desses anos</button>`, 'warn') : ''}
        </aside></div>`;
  }

  /* ======================= Configurações e dados ======================= */
  function vConfig() {
    const st = S(), cfg = st.config;
    return `<div class="ds-page-head"><div><div class="eyebrow">Ferramenta</div><h1>Configurações e dados</h1><p>Carregue a sua planilha, guarde um backup ou recomece. As opções de cálculo também ficam nos passos 3, 4 e 5.</p></div></div>
      <div class="grid-2">
        <div class="card card-pad"><h3>Trazer dados</h3>
          <div class="col gap-2 mt-3">
            <button class="btn btn-primary" data-act="importar-planilha">${icon('upload')}Importar planilha Capacity Planning (.xlsx)</button>
            <p class="hint">Lê as abas Tese, Cronograma, Projetos, Calendario/Feriados e Capacity Mensal. O arquivo é lido aqui mesmo, no navegador. Substitui os dados atuais.</p>
            <button class="btn" data-act="backup-importar">${icon('upload')}Importar backup (.json)</button>
            <button class="btn" data-act="exemplo">${icon('refresh')}Carregar o exemplo fictício</button>
            <button class="btn btn-ghost danger-t" data-act="zerar">${icon('trash')}Começar do zero (mantém os feriados)</button></div></div>
        <div class="card card-pad"><h3>Levar dados</h3>
          <div class="col gap-2 mt-3">
            <button class="btn" data-act="excel">${icon('download')}Exportar para o Excel</button>
            <p class="hint">Abas Tese, Cronograma, Projetos, Capacity Mensal e Feriados, com os valores calculados.</p>
            <button class="btn" data-act="backup-exportar">${icon('save')}Exportar backup (.json)</button>
            <p class="hint">Guarda tudo para abrir em outro computador ou navegador (Importar backup).</p></div></div>
        <div class="card card-pad"><h3>Opções de cálculo</h3><dl class="cfg-list">
          <dt>Cronograma considera</dt><dd>${{ feriados: 'dias úteis + feriados', uteis: 'só dias úteis (feriados contam)', corridos: 'dias corridos' }[cfg.calendario]} · <a href="#/cronograma">mudar</a></dd>
          <dt>Módulo com menos de 1 dia</dt><dd>${cfg.menorQue1 === 'divide' ? 'divide o dia' : 'conta 1 dia inteiro'} · <a href="#/cronograma">mudar</a></dd>
          <dt>Início do planejamento</dt><dd>${fmtD(Calc.inicioPlanejamento(cfg))} · projeto que começaria antes: ${{ ignorar: 'considerado já feito', apertar: 'módulos apertados até o fim de vigência', recuperar: 'recuperado com pessoas a mais até o fim de vigência' }[modoAntes(cfg)]} · <a href="#/capacity">mudar</a></dd>
          <dt>Disponibilidade da equipe</dt><dd>${Math.round(Calc.disponibilidade(cfg) * 100)}% · <a href="#/capacity">mudar</a></dd>
          <dt>Dia de trabalho</dt><dd>${fmtHoras(cfg.cargaDiaria)} (converte as horas das demandas em pessoas) · <a href="#/alocacao">mudar</a></dd>
          <dt>Período da capacity</dt><dd>${cfg.periodo === 'fixo' ? `${cfg.meses} meses` : 'até o último mês com trabalho'} a partir de ${Charts.mesCurto(cfg.mesInicio)} · FTE atual ${num(cfg.fteAtualPadrao, 1)} · <a href="#/capacity">mudar</a></dd></dl>
</div>
        <div class="card card-pad"><h3>Onde ficam os dados</h3><ul class="plain-list">
          <li>Tudo fica salvo <b>neste navegador, neste computador</b>. Nada vai para a internet.</li>
          <li>Outro navegador ou computador começa vazio: use <b>Exportar backup</b> aqui e <b>Importar backup</b> lá.</li>
          <li><b>Baixar para usar offline</b> (no topo) baixa o sistema inteiro num só arquivo HTML, que abre com dois cliques.</li></ul>
          <p class="hint mt-2">Agora: ${st.modulos.length} módulos, ${st.projetos.length} projetos, ${st.demandas.length} demandas, ${st.feriados.length} feriados.</p></div>
      </div>`;
  }

  /* ======================= Apresentação para a liderança ======================= */
  let deck = sessionStorage.getItem('cc:deck') === 'cronograma' ? 'cronograma' : 'lideranca';
  const htmlDeck = st => (deck === 'cronograma' ? Apresentacao.htmlCronograma(st) : Apresentacao.html(st));
  function vApresentacao() {
    const st = S();
    const semCron = !st.projetos.some(p => Calc.cronograma(st, p).inicio != null);
    const vazio = deck === 'cronograma' ? semCron : semCron && !st.demandas.length;
    const nCron = semCron ? 0 : Apresentacao.slidesCronograma(st).length;
    const seg = `<div class="segmented mt-2" role="group"><button class="${deck === 'lideranca' ? 'on' : ''}" data-act="sx-deck" data-v="lideranca">Para a liderança · 3 slides</button><button class="${deck === 'cronograma' ? 'on' : ''}" data-act="sx-deck" data-v="cronograma">Cronograma para a diretoria${nCron ? ` · ${nCron} slides` : ''}</button></div>`;
    const tit = deck === 'cronograma' ? 'Cronograma para a diretoria' : 'Apresentação para a liderança';
    const txt = deck === 'cronograma' ? 'O cronograma em slides: resumo, linha do tempo por bloco, o planejado na ferramenta comparado com o prazo do time de projetos e os pontos de atenção. Blocos, produtos e prazo são definidos no passo 3.'
      : 'Três slides com os principais números e impactos do planejamento, para defender a contratação de pessoas. Tudo sai dos dados preenchidos nos passos 1 a 5 e se atualiza sozinho.';
    return `<div class="sx-view"><div class="ds-page-head sx-head"><div><div class="eyebrow">Resultado</div><h1>${tit}</h1><p>${txt}</p>${seg}</div><div class="row gap-1 row-wrap">${`<button class="btn btn-primary" data-act="sx-apresentar" ${vazio ? 'disabled' : ''}>${icon('play')}Apresentar</button><button class="btn" data-act="sx-pptx" ${vazio ? 'disabled' : ''}>${icon('download')}PowerPoint</button><button class="btn" data-act="print" ${vazio ? 'disabled' : ''}>${icon('print')}PDF / imprimir</button>`}</div></div>
      ${vazio ? `<div class="card"><div class="empty">${icon('folder')}<b>Nada para apresentar ainda</b><span>Cadastre módulos e projetos com fim de vigência, ou abra o exemplo fictício.</span></div></div>`
        : `${dica('<b>Apresentar</b> abre em tela cheia: use as setas do teclado (ou clique) para passar os slides e Esc para sair. O <b>PowerPoint</b> sai com formas editáveis. Mude os dados nos passos e os slides acompanham.')}<div class="sx-deck mt-3">${htmlDeck(st)}</div>`}</div>`;
  }
  function ajustarSlides() { document.querySelectorAll('.sx-wrap').forEach(w => w.style.setProperty('--k', w.clientWidth / Apresentacao.W)); }
  function apresentar() {
    const html = htmlDeck(S());
    const ov = document.createElement('div');
    ov.className = 'sx-present';
    ov.innerHTML = `${html}<div class="sx-ctrl"><button type="button" data-p="-1" aria-label="Slide anterior">‹</button><span></span><button type="button" data-p="1" aria-label="Próximo slide">›</button><button type="button" data-x aria-label="Sair">×</button></div>`;
    document.body.appendChild(ov);
    const ws = [...ov.querySelectorAll('.sx-wrap')];
    let i = 0;
    const fit = () => { const k = Math.min(innerWidth / Apresentacao.W, innerHeight / Apresentacao.H); ws.forEach(w => { w.style.setProperty('--k', k); w.style.width = Apresentacao.W * k + 'px'; w.style.height = Apresentacao.H * k + 'px'; }); };
    const show = () => { ws.forEach((w, k) => { w.hidden = k !== i; }); ov.querySelector('.sx-ctrl span').textContent = `${i + 1} / ${ws.length}`; };
    const go = d => { i = Math.max(0, Math.min(ws.length - 1, i + d)); show(); };
    const sair = () => { removeEventListener('keydown', key); removeEventListener('resize', fit); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); ov.remove(); };
    const key = e => { if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(1); } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(-1); } else if (e.key === 'Escape') sair(); };
    ov.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.x != null) return sair(); if (b) return go(+b.dataset.p); go(e.clientX < innerWidth / 3 ? -1 : 1); });
    addEventListener('keydown', key); addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', function f() { if (!document.fullscreenElement && ov.isConnected) { document.removeEventListener('fullscreenchange', f); sair(); } });
    fit(); show();
    if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
  }

  /* ======================= Manual ======================= */
  function vManual(sub, q) {
    return Manual.render(sub, q);
  }

  /* ======================= Roteador ======================= */
  const ROTAS = {
    '': { v: vInicio, nav: 'inicio', t: 'Início' },
    modulos: { v: vModulos, nav: 'modulos', t: 'Passo 1 · Módulos' },
    projetos: { v: vProjetos, nav: 'projetos', t: 'Passo 2 · Projetos' },
    cronograma: { v: vCronograma, nav: 'cronograma', t: 'Passo 3 · Cronograma' },
    alocacao: { v: vAlocacao, nav: 'alocacao', t: 'Passo 4 · Alocação' },
    capacity: { v: vCapacity, nav: 'capacity', t: 'Passo 5 · Capacity mensal' },
    apresentacao: { v: vApresentacao, nav: 'apresentacao', t: 'Apresentação' },
    feriados: { v: vFeriados, nav: 'feriados', t: 'Feriados' },
    configuracoes: { v: vConfig, nav: 'config', t: 'Configurações e dados' },
    manual: { v: vManual, nav: 'manual', t: 'Manual' },
  };
  function rota() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const [base, sub] = path.split('/');
    return { base: base || '', sub: sub || '', q: new URLSearchParams(qs || '') };
  }
  let ultimaRota = null;
  /* O redesenho depois de uma alteração espera o foco chegar ao próximo campo (Tab ou clique),
     para não devolver o cursor ao campo antigo nem engolir o clique. */
  let pendente = false, apertando = false;
  function agendarRender() { if (pendente) return; pendente = true; setTimeout(() => { if (!apertando) desenharAgora(); }, 0); }
  function desenharAgora() { pendente = false; render(); }
  function render() {
    const r = rota();
    const R = ROTAS[r.base] || ROTAS[''];
    const chave = location.hash;
    const mudouRota = chave !== ultimaRota;
    // guarda o foco e a rolagem para redesenhar sem pular
    const ae = document.activeElement;
    const foco = ae && ae.dataset && ae.dataset.k;
    // sem data-k (botões etc.): guarda a posição entre os elementos que recebem foco
    const FOCAVEIS = 'input:not([tabindex="-1"]),button:not([tabindex="-1"]),select,textarea,a[href],summary';
    const idxFoco = !foco && ae && ae !== document.body && $('#view').contains(ae) ? [...$('#view').querySelectorAll(FOCAVEIS)].indexOf(ae) : -1;
    const sel = foco && typeof ae.selectionStart === 'number' ? [ae.selectionStart, ae.selectionEnd] : null;
    const y = window.scrollY;
    const rolagens = {};
    document.querySelectorAll('[data-scroll]').forEach(el => { rolagens[el.dataset.scroll] = el.scrollLeft; });
    $('#view').innerHTML = R.v(r.sub, r.q);
    ajustarSlides();
    document.querySelectorAll('.ds-nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === (r.base === 'manual' && r.sub === 'historico' ? 'historico' : R.nav)));
    $('#crumbs').innerHTML = `<a href="#/">Capacity Calculator</a>${icon('chevronRight')}<span class="current">${esc(r.base === 'manual' && r.sub === 'historico' ? 'Histórico de alterações' : R.t)}</span>`;
    document.title = `${r.base === 'manual' && r.sub === 'historico' ? 'Histórico de alterações' : R.t} · Capacity Calculator`;
    if (mudouRota) { window.scrollTo(0, 0); ultimaRota = chave; $('#view').focus({ preventScroll: true }); }
    else {
      window.scrollTo(0, y);
      Object.entries(rolagens).forEach(([k, v]) => { const el = document.querySelector(`[data-scroll="${k}"]`); if (el) el.scrollLeft = v; });
      if (foco) { const el = document.querySelector(`[data-k="${CSS.escape(foco)}"]`); if (el) { el.focus({ preventScroll: true }); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* inputs sem seleção */ } } }
      else if (idxFoco >= 0) { const el = $('#view').querySelectorAll(FOCAVEIS)[idxFoco]; if (el) el.focus({ preventScroll: true }); }
    }
    Manual.marcarVisto && r.base === 'manual' && Manual.marcarVisto();
    atualizarSelo();
    if (r.base === 'manual') Manual.depoisDeDesenhar && Manual.depoisDeDesenhar(r.sub, r.q);
  }
  function atualizarSelo() { const s = $('#nav-manual-new'); if (s) s.hidden = !Manual.temNovidade(); }

  /* ======================= Ações ======================= */
  function mover(lista, id, d) {
    const i = lista.findIndex(x => x.id === id), j = i + d;
    if (i < 0 || j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  const proj = id => Store.projeto(id);
  const modCfg = (p, m) => (p.modulos[m] = p.modulos[m] || {});

  const ON_CHANGE = {
    'mod-nome': (e, d) => Store.set(() => { Store.modulo(d.id).nome = e.target.value.trim() || 'Módulo'; }),
    'mod-ativo': (e, d) => Store.set(() => { Store.modulo(d.id).ativo = e.target.checked; }),
    'ac-nome': (e, d) => Store.set(s => { fase(s, d.id).nome = e.target.value.trim() || 'Acompanhamento'; }),
    'ac-ativo': (e, d) => Store.set(s => { fase(s, d.id).ativo = e.target.checked; }),
    'ac-dias': (e, d) => numeroOk(e) && Store.set(s => { fase(s, d.id).dias = lerNum(e.target.value); }),
    'ac-ate': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(s => { fase(s, d.id).ate = v; }); },
    'ac-ded': (e, d) => numeroOk(e) && Store.set(s => { fase(s, d.id).dedicacao = Math.min(1, lerPct(e.target.value) || 0); }),
    'item-nome': (e, d) => Store.set(() => { Store.modulo(d.mod).itens.find(i => i.id === d.item).nome = e.target.value; }),
    'item-dias': (e, d) => numeroOk(e) && Store.set(() => { Store.modulo(d.mod).itens.find(i => i.id === d.item).dias = lerNum(e.target.value); }),
    'proj-nome': (e, d) => Store.set(() => { proj(d.id).nome = e.target.value.trim() || 'Projeto'; }),
    'proj-dias': (e, d) => numeroOk(e) && Store.set(() => { proj(d.id).dias = lerNum(e.target.value); }),
    'proj-fim': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(() => { proj(d.id).fim = v; }); },
    'pj-bloco': (e, d) => Store.set(() => { proj(d.id).bloco = e.target.value; }),
    'pj-produtos': (e, d) => { if (!numeroOk(e)) return; const n = lerNum(e.target.value); Store.set(() => { proj(d.id).produtos = n === '' || n == null ? '' : Math.max(0, Math.round(n)); }); },
    'pj-temprazo': (e, d) => Store.set(() => { proj(d.id).semPrazo = !e.target.checked; }),
    'pj-prazo': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(() => { proj(d.id).prazoInicio = v; }); },
    'bl-reap': (e, d) => Store.set(s => { const b = s.blocos.find(x => x.id === d.id); if (b) b.reap = e.target.value; }),
    'bl-nome': (e, d) => Store.set(s => { const b = s.blocos.find(x => x.id === d.id); if (b) b.nome = e.target.value.trim() || 'Bloco'; }),
    'cfg-prazo': e => { if (!numeroOk(e)) return; const n = lerNum(e.target.value); Store.set(s => { s.config.prazoMeses = n === '' || n == null ? 2 : Math.max(0, Math.min(60, Math.round(n))); }); },
    'proj-cor': (e, d) => Store.set(() => { proj(d.id).cor = e.target.value; }),
    'al-ini': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(() => { modCfg(proj(d.p), d.m).ini = v; }); },
    'al-fim': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(() => { modCfg(proj(d.p), d.m).fim = v; }); },
    'al-reap': (e, d) => numeroOk(e) && Store.set(() => { modCfg(proj(d.p), d.m).reap = lerPct(e.target.value); }),
    'dm-nome': (e, d) => Store.set(s => { s.demandas.find(x => x.id === d.id).nome = e.target.value; }),
    'dm-jornada': (e, d) => Store.set(s => { s.demandas.find(x => x.id === d.id).jornada = e.target.value; }),
    'dm-inicio': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(s => { s.demandas.find(x => x.id === d.id).inicio = v; }); },
    'dm-fim': (e, d) => { const v = dataDoCampo(e); if (v !== undefined) Store.set(s => { s.demandas.find(x => x.id === d.id).fim = v; }); },
    'dm-horas': (e, d) => { const h = lerHoras(e.target.value); if (h == null && e.target.value.trim()) { UI.toast('Use horas no formato h:mm', 'error'); return agendarRender(); } Store.set(s => { s.demandas.find(x => x.id === d.id).horas = h || 0; }); },
    'dm-reap': (e, d) => numeroOk(e) && Store.set(s => { s.demandas.find(x => x.id === d.id).reap = lerPct(e.target.value); }),
    'cfg-carga': e => { const h = lerHoras(e.target.value); if (!h) { UI.toast('Carga diária inválida (ex.: 7:45)', 'error'); return agendarRender(); } Store.set(s => { s.config.cargaDiaria = h; }); },
    'cfg-mes': e => { const v = lerMes(e.target.value); if (!v) { if (v === null) UI.toast(`"${e.target.value.trim()}" não é um mês. Use mm/aaaa.`, 'error'); return agendarRender(); } Store.set(s => { s.config.mesInicio = v; }); },
    'cfg-meses': e => { if (!numeroOk(e)) return; const n = lerNum(e.target.value); if (!n) return agendarRender(); Store.set(s => { s.config.meses = Math.max(1, Math.min(120, Math.round(n))); }); },
    'cfg-disp': e => { if (!numeroOk(e)) return; const n = lerNum(e.target.value); Store.set(s => { s.config.disponibilidade = n ? Math.min(1, Math.max(0.1, n / 100)) : 1; }); },
    'cfg-iniplan': e => { const v = dataDoCampo(e); if (v !== undefined) Store.set(s => { s.config.inicioPlanejamento = v; }); },
    'cfg-fte': e => numeroOk(e) && Store.set(s => { s.config.fteAtualPadrao = lerNum(e.target.value) || 0; }),
    'fte-mes': (e, d) => numeroOk(e) && Store.set(s => { const v = lerNum(e.target.value); if (v === '' || v === s.config.fteAtualPadrao) delete s.fteAtual[d.mes]; else s.fteAtual[d.mes] = v; }),
    'fer-nome': (e, d) => Store.set(s => { s.nomesFeriados[d.d] = e.target.value.trim(); if (!s.nomesFeriados[d.d]) delete s.nomesFeriados[d.d]; }),
  };

  const fase = (s, id) => s.acompanhamento.find(f => f.id === id);
  const moverFase = (id, dir) => Store.set(s => { const a = s.acompanhamento, i = a.findIndex(f => f.id === id), j = i + dir; if (i < 0 || j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
  const ON_CLICK = {
    'cfg-periodo': d => Store.set(s => { s.config.periodo = d.v; if (d.v === 'fixo') s.config.meses = Calc.capacity(Object.assign({}, s, { config: Object.assign({}, s.config, { periodo: 'auto' }) })).meses.length; }),
    'ac-add': () => { Store.set(s => { s.acompanhamento.push({ id: Store.uid('a'), nome: 'Nova fase', dias: '', dedicacao: 0.5, ativo: true }); }); focarUltimo('[data-act="ac-nome"]'); },
    'ac-sugestao': () => Store.set(s => { SUGESTAO_ACOMP.forEach(([nome, dias, dedicacao]) => s.acompanhamento.push({ id: Store.uid('a'), nome, dias, dedicacao, ativo: true })); }),
    'ac-up': d => moverFase(d.id, -1),
    'ac-modo': d => Store.set(s => { fase(s, d.id).modo = d.v; }),
    'ac-down': d => moverFase(d.id, 1),
    'ac-del': async d => { const f = fase(S(), d.id); if (await UI.confirm({ title: `Excluir a fase “${f.nome}”?`, message: 'Ela sai do acompanhamento de todos os projetos.', confirmText: 'Excluir', danger: true })) Store.set(s => { s.acompanhamento = s.acompanhamento.filter(x => x.id !== d.id); s.projetos.forEach(p => { if (p.acomp) delete p.acomp[d.id]; }); }); },
    'gantt-escala': d => { try { localStorage.setItem(KEY_ESCALA, d.v); } catch (e) { /* sem acesso */ } render(); const n = document.querySelector('[data-scroll="gantt"]'); if (n) n.scrollLeft = 0; },
    'mod-add': () => { Store.set(s => { const id = Store.uid('m'); s.modulos.push({ id, nome: 'Novo módulo', ativo: true, itens: [{ id: Store.uid('i'), nome: '', dias: '' }] }); }); focarUltimo('[data-act="mod-nome"]'); },
    'mod-up': d => Store.set(s => mover(s.modulos, d.id, -1)),
    'mod-down': d => Store.set(s => mover(s.modulos, d.id, 1)),
    'mod-del': async d => { const m = Store.modulo(d.id); if (await UI.confirm({ title: `Excluir o módulo “${m.nome}”?`, message: 'Ele sai de todos os projetos, com as horas digitadas nele.', confirmText: 'Excluir', danger: true })) Store.set(s => { s.modulos = s.modulos.filter(x => x.id !== d.id); s.projetos.forEach(p => { delete p.modulos[d.id]; }); }); },
    'item-add': d => { Store.set(() => { Store.modulo(d.mod).itens.push({ id: Store.uid('i'), nome: '', dias: '' }); }); },
    'item-del': d => Store.set(() => { const m = Store.modulo(d.mod); m.itens = m.itens.filter(i => i.id !== d.item); }),
    'proj-add': () => { Store.set(s => { s.projetos.push({ id: Store.uid('p'), nome: `Projeto ${s.projetos.length + 1}`, dias: '', fim: '', cor: Store.proximaCor(), modulos: {} }); }); focarUltimo('[data-act="proj-nome"]'); },
    'proj-dup': d => Store.set(s => { const p = proj(d.id), i = s.projetos.indexOf(p); const c = Store.clone(p); c.id = Store.uid('p'); c.nome = p.nome + ' (cópia)'; c.cor = Store.proximaCor(); s.projetos.splice(i + 1, 0, c); }),
    'proj-del': async d => { const p = proj(d.id); if (await UI.confirm({ title: `Excluir o projeto “${p.nome}”?`, message: 'Some do cronograma, da alocação e da capacity.', confirmText: 'Excluir', danger: true })) Store.set(s => { s.projetos = s.projetos.filter(x => x.id !== d.id); }); },
    'proj-mods': d => modalModulosProjeto(d.id),
    'proj-acomp': d => modalAcompProjeto(d.id),
    'pj-sistema': d => Store.set(() => { const p = proj(d.id); p.sistema = p.sistema === d.v ? '' : d.v; }),
    'cfg-slides-lt': d => Store.set(s => { s.config.slidesLinhaTempo = Number(d.v); }),
    'bl-add': () => { Store.set(s => { s.blocos.push({ id: Store.uid('b'), nome: `Bloco ${s.blocos.length + 1}` }); }); focarUltimo('[data-act="bl-nome"]'); },
    'bl-del': d => Store.set(s => { s.blocos = s.blocos.filter(b => b.id !== d.id); s.projetos.forEach(p => { if (p.bloco === d.id) p.bloco = ''; }); }),
    'cr-pptx': async () => { try { await Apresentacao.downloadCronograma(S()); UI.toast('PowerPoint baixado'); } catch (e) { console.error(e); UI.toast('Não foi possível gerar o PowerPoint', 'error'); } },
    'cfg-antes': d => Store.set(s => { s.config.antesDoInicio = d.v; }),
    'cfg-cal': d => Store.set(s => { s.config.calendario = d.v; }),
    'cfg-minimo': d => Store.set(s => { s.config.minimoModulo = d.v; }),
    'cfg-meio': d => Store.set(s => { s.config.menorQue1 = d.v; }),
    'det-all': d => { document.querySelectorAll('details[data-det]').forEach(el => { el.open = d.v === '1'; if (el.open) aberto.add(el.dataset.det); else aberto.delete(el.dataset.det); }); },
    'al-apply-r': d => { const inp = document.querySelector(`[data-apply-r="${d.p}"]`); const r = lerPct(inp.value); Store.set(s => { const p = proj(d.p); Calc.modulosDoProjeto(s, p).forEach(({ modulo }) => { modCfg(p, modulo.id).reap = r; }); }); UI.toast('Reaproveitamento aplicado a todos os módulos'); },
    'dm-add': () => { Store.set(s => { s.demandas.push({ id: Store.uid('d'), nome: 'Demandas do dia a dia', jornada: '', inicio: '', fim: '', horas: s.config.cargaDiaria, reap: 0 }); }); focarUltimo('[data-act="dm-nome"]'); },
    'dm-del': d => Store.set(s => { s.demandas = s.demandas.filter(x => x.id !== d.id); }),
    'cap-modo': d => { modoCap = d.v; render(); },
    'fte-limpar': () => Store.set(s => { s.fteAtual = {}; }),
    'fer-add': () => { const v = lerData($('#fer-data').value); if (v === null) return UI.toast('Data inválida. Use dd/mm/aaaa.', 'error'); const n = $('#fer-nomenovo').value.trim(); if (!v) return UI.toast('Escolha a data', 'error'); Store.set(s => { if (!s.feriados.includes(v)) s.feriados.push(v); s.feriados.sort(); if (n) s.nomesFeriados[v] = n; }); UI.toast('Feriado adicionado'); },
    'fer-del': d => Store.set(s => { s.feriados = s.feriados.filter(x => x !== d.d); delete s.nomesFeriados[d.d]; }),
    'fer-limpar': async () => { if (await UI.confirm({ title: 'Tirar todos os feriados?', confirmText: 'Tirar todos', danger: true })) Store.set(s => { s.feriados = []; s.nomesFeriados = {}; }); },
    'fer-gerar': () => {
      const a1 = +$('#fer-ano1').value, a2 = +$('#fer-ano2').value;
      if (!a1 || !a2 || a2 < a1 || a2 - a1 > 30) return UI.toast('Anos inválidos', 'error');
      let n = 0;
      Store.set(s => { for (let a = a1; a <= a2; a++) Calc.feriadosSP(a).forEach(f => { if (!s.feriados.includes(f.data)) { s.feriados.push(f.data); n++; } if (!s.nomesFeriados[f.data]) s.nomesFeriados[f.data] = f.nome; }); s.feriados.sort(); });
      UI.toast(`${n} feriado(s) somado(s) à lista`);
    },
    'fer-corrigir': async () => {
      if (!(await UI.confirm({ title: 'Trocar pela lista calculada?', message: 'Nos anos com diferença, a lista passa a ser a dos feriados nacionais e de São Paulo calculados. Datas a mais nesses anos (pontes, por exemplo) saem.', confirmText: 'Trocar' }))) return;
      Store.set(s => {
        const anos = [...new Set(s.feriados.map(d => +d.slice(0, 4)))];
        anos.forEach(a => { s.feriados = s.feriados.filter(d => +d.slice(0, 4) !== a); Calc.feriadosSP(a).forEach(f => { s.feriados.push(f.data); s.nomesFeriados[f.data] = f.nome; }); });
        s.feriados.sort();
      });
      UI.toast('Feriados corrigidos');
    },
    'excel': () => Exportar.excel().then(() => UI.toast('Excel gerado')).catch(e => UI.toast('Não foi possível gerar o Excel: ' + e.message, 'error')),
    'print': () => window.print(),
    'sx-apresentar': () => apresentar(),
    'sx-deck': d => { deck = d.v; sessionStorage.setItem('cc:deck', deck); render(); },
    'cr-slides': () => { deck = 'cronograma'; sessionStorage.setItem('cc:deck', deck); location.hash = '#/apresentacao'; },
    'sx-pptx': async () => { try { await (deck === 'cronograma' ? Apresentacao.downloadCronograma(S()) : Apresentacao.download(S())); UI.toast('PowerPoint baixado'); } catch (e) { UI.toast('Não foi possível gerar o PowerPoint', 'error'); } },
    'importar-planilha': () => $('#file-xlsx').click(),
    'backup-exportar': backupExportar,
    'backup-importar': () => $('#file-json').click(),
    'exemplo': async () => { if (await UI.confirm({ title: 'Abrir o exemplo fictício?', message: Store.vazio() ? 'Abre 5 módulos, 7 projetos e uma demanda inventados, para você ver o cálculo funcionando. Dá para apagar depois em Configurações e dados.' : 'Os dados atuais serão substituídos pelo exemplo. Exporte um backup antes, se quiser guardá-los.', confirmText: 'Abrir o exemplo', danger: !Store.vazio() })) { Store.exemplo(); UI.toast('Exemplo aberto'); } },
    'zerar': async () => { if (await UI.confirm({ title: 'Começar do zero?', message: 'Módulos, projetos, demandas e ajustes saem. Os feriados ficam. Exporte um backup antes, se quiser guardá-los.', confirmText: 'Apagar e começar', danger: true })) { Store.zerar(); location.hash = '#/modulos'; UI.toast('Tudo limpo: comece pelos módulos'); } },
  };

  function focarUltimo(sel) { setTimeout(() => { const all = document.querySelectorAll(sel); const el = all[all.length - 1]; if (el) { el.focus(); el.select && el.select(); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30); }

  function backupExportar() {
    const dados = Object.assign({ app: 'capacity-planning', exportadoEm: new Date().toISOString() }, Store.state);
    UI.download(`capacity-planning-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(dados, null, 1));
    UI.toast('Backup exportado');
  }

  async function lerXlsx(file) {
    try {
      if (typeof XLSX === 'undefined') throw new Error('leitor de planilhas não carregou');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { cellFormula: true, cellDates: true });
      const { state, avisos } = Importar.ler(XLSX, wb);
      const nova = Store.normalizar(Object.assign({}, state, { config: Object.assign({}, Store.CONFIG_PADRAO, state.config) }));
      const res = Calc.resumoModulos(nova);
      const ok = await new Promise(resolve => {
        let feito = false;
        UI.modal({
          title: 'Importar esta planilha?', subtitle: esc(file.name),
          body: `<ul class="plain-list"><li><b>${nova.modulos.length}</b> módulos (${int(res.total)} dias úteis no total)</li><li><b>${nova.projetos.length}</b> projetos, ${nova.projetos.filter(p => p.fim).length} com fim de vigência</li><li><b>${nova.demandas.length}</b> demanda(s), <b>${nova.feriados.length}</b> feriados</li>
            <li>Cronograma: ${nova.config.calendario === 'feriados' ? 'considera feriados' : 'só dias úteis'}, módulo com menos de 1 dia ${nova.config.menorQue1 === 'divide' ? 'divide o dia' : 'conta 1 dia inteiro'}</li>
            <li>Capacity: ${nova.config.meses} meses a partir de ${Charts.mesCurto(nova.config.mesInicio)}, FTE atual ${num(nova.config.fteAtualPadrao, 1)}</li></ul>
            ${avisos.length ? dica(avisos.map(esc).join('<br>'), 'warn') : ''}<p class="hint mt-2">Os dados atuais serão substituídos.</p>`,
          foot: '<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>Importar</button>',
          onMount(m) { m.el.querySelector('[data-ok]').onclick = () => { feito = true; m.close(); resolve(true); }; },
          onClose() { if (!feito) resolve(false); },
        });
      });
      if (!ok) return;
      Store.replace(nova);
      location.hash = '#/projetos';
      UI.toast('Planilha importada');
    } catch (e) {
      UI.toast('Não foi possível ler a planilha: ' + e.message, 'error', { timeout: 7000 });
    }
  }
  async function lerJson(file) {
    try {
      const d = JSON.parse(await file.text());
      if (!d || !Array.isArray(d.modulos) || !Array.isArray(d.projetos)) throw new Error('não é um backup do Capacity Planning');
      if (!(await UI.confirm({ title: 'Importar este backup?', message: `${d.modulos.length} módulos e ${d.projetos.length} projetos. Os dados atuais serão substituídos.`, confirmText: 'Importar' }))) return;
      delete d.app; delete d.exportadoEm;
      Store.replace(d);
      UI.toast('Backup importado');
    } catch (e) { UI.toast('Arquivo inválido: ' + e.message, 'error'); }
  }

  /* ======================= Início ======================= */
  function init() {
    Store.init();
    Store.on(agendarRender);
    const view = $('#view');
    // Enquanto o mouse está apertado, o redesenho espera: assim o clique cai no botão ou campo certo
    document.addEventListener('pointerdown', () => { apertando = true; }, true);
    const soltar = () => setTimeout(() => { apertando = false; if (pendente) desenharAgora(); }, 0);
    document.addEventListener('pointerup', soltar, true);
    document.addEventListener('pointercancel', soltar, true);
    // Datas: barras automáticas ao digitar (15 → 15/, 15/03 → 15/03/)
    view.addEventListener('input', e => {
      const t = e.target;
      if (!t.matches || !(t.matches('[data-date]') || t.matches('[data-mes]')) || e.inputType !== 'insertText') return;
      let v = t.value;
      if (/\/\/$/.test(v)) { t.value = v = v.slice(0, -1); return; } // a pessoa digitou a barra que o sistema já tinha posto
      if (t.matches('[data-date]') && (/^\d{2}$/.test(v) || /^\d{2}\/\d{2}$/.test(v))) t.value = v + '/';
      if (t.matches('[data-mes]') && /^\d{2}$/.test(v)) t.value = v + '/';
    });
    // Botão do calendário: abre o seletor do navegador e copia a data escolhida para o campo de texto
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      const wrap = b.closest('.date-wrap'), txt = wrap.querySelector('[data-date],[data-mes]'), nat = wrap.querySelector('.date-native');
      const atual = txt.matches('[data-mes]') ? lerMes(txt.value) : lerData(txt.value);
      if (atual) nat.value = atual;
      try { nat.showPicker(); } catch (err) { nat.focus(); nat.click(); }
    });
    document.addEventListener('change', e => {
      const nat = e.target;
      if (!nat.classList || !nat.classList.contains('date-native')) return;
      e.stopPropagation();
      const txt = nat.closest('.date-wrap').querySelector('[data-date],[data-mes]');
      txt.value = txt.matches('[data-mes]') ? mesParaBr(nat.value) : isoParaBr(nat.value);
      txt.dispatchEvent(new Event('change', { bubbles: true }));
    }, true);
    view.addEventListener('change', e => {
      const t = e.target.closest('[data-act]');
      if (!t || !ON_CHANGE[t.dataset.act]) return;
      ON_CHANGE[t.dataset.act](e, t.dataset);
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-act]');
      if (!t || !ON_CLICK[t.dataset.act] || t.disabled) return;
      if (t.tagName === 'A') e.preventDefault();
      ON_CLICK[t.dataset.act](t.dataset, e);
    });
    view.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.det) { if (d.open) aberto.add(d.dataset.det); else aberto.delete(d.dataset.det); } }, true);
    // Enter num campo confirma (dispara o change)
    view.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input.input') && e.target.type !== 'checkbox') e.target.blur(); });
    $('#file-xlsx').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) lerXlsx(f); });
    $('#file-json').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) lerJson(f); });
    // tema
    const tema = () => { const t = document.documentElement.dataset.theme; $('#theme-btn').innerHTML = `${icon(t === 'dark' ? 'sun' : 'moon')}Tema ${t === 'dark' ? 'claro' : 'escuro'}`; };
    $('#theme-btn').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('capacity-planning:theme', t); } catch (e) { /* sem armazenamento */ } tema(); };
    tema();
    // menu no celular
    $('#menu-btn').onclick = () => document.querySelector('.ds-shell').classList.toggle('nav-open');
    $('#nav-scrim').onclick = () => document.querySelector('.ds-shell').classList.remove('nav-open');
    window.addEventListener('resize', ajustarSlides);
    window.addEventListener('hashchange', () => { document.querySelector('.ds-shell').classList.remove('nav-open'); render(); });
    render();
  }
  window.App = { render, fmtHoras, lerHoras };
  document.addEventListener('DOMContentLoaded', init);
})();
