/* ==========================================================================
   Store — os dados do usuário, salvos neste navegador (localStorage).
   Estrutura:
     config    opções de cálculo (calendário, menos de 1 dia, carga horária, meses…)
     modulos   [{ id, nome, ativo, itens:[{ id, nome, dias }] }]        (passo 1)
     acompanhamento [{ id, nome, dias, dedicacao (0–1), ativo }]          (passo 1: depois da entrega)
     projetos  [{ id, nome, dias, fim, cor,
                  modulos:{ idModulo:{ ativo, reap, ini, fim } }, acomp:{ idFase:{ ativo } } }]  (passo 2 e 4)
     demandas  [{ id, nome, jornada, inicio, fim, horas, reap }]          (passo 4)
     feriados  ['AAAA-MM-DD', …]
     nomesFeriados { 'AAAA-MM-DD': 'nome' }
     fteAtual  { 'AAAA-MM': número }                                     (passo 5)
   ========================================================================== */
(function () {
  'use strict';

  const KEY = 'capacity-calculator:v2';
  const KEY_ANTIGA = 'capacity-planning:v1'; // versão 1.0: abria com dados de outra planilha; é apagada
  const listeners = new Set();
  const clone = o => JSON.parse(JSON.stringify(o));
  let seq = Date.now() % 100000;
  const uid = p => `${p}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

  const CORES = ['#006729', '#00A3A8', '#65A518', '#003960', '#D9822B', '#2E6EA6', '#7A5195', '#C2185B', '#8D6E63', '#00897B', '#5C6BC0', '#B58900', '#46606F'];

  const CONFIG_PADRAO = {
    calendario: 'uteis',          // 'feriados' | 'uteis' | 'corridos'  (Cronograma C3: Sim = feriados, Não = uteis)
    menorQue1: 'inteiro',         // 'inteiro' | 'divide'                 (Cronograma C4)
    minimoModulo: 'usar',         // 'usar' (módulo nunca fica abaixo dos seus dias) | 'nao' (só a proporção)
    inicioPlanejamento: '',       // vazio = 1º dia do mês inicial da capacity
    antesDoInicio: 'recuperar',   // 'recuperar' (pessoas extras até o fim de vigência) | 'apertar' (módulos apertados) | 'ignorar' (já feito)
    disponibilidade: 1,           // parte do tempo da equipe que vai para projetos e demandas
    cargaDiaria: 7.75,            // horas de um dia de trabalho (7:45): converte as horas das demandas em pessoas
    mesInicio: '',
    meses: 25,                    // usado só com periodo 'fixo'
    prazoMeses: 2,
    slidesLinhaTempo: 1,          // linha do tempo do PowerPoint da diretoria: 1 ou 2 slides                // prazo do time de projetos: meses antes do fim de vigência
    periodo: 'auto',              // 'auto' (até o último mês com trabalho) | 'fixo' (quantidade de meses)
    fteAtualPadrao: 4,
  };

  function vazio() {
    const hoje = new Date();
    return {
      versao: 3,
      config: Object.assign({}, CONFIG_PADRAO, { mesInicio: `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}` }),
      modulos: [], acompanhamento: [], blocos: [], projetos: [], demandas: [], feriados: [], nomesFeriados: {}, fteAtual: {},
    };
  }

  /** Completa campos que faltam (dados antigos, backup ou importação) */
  function normalizar(s) {
    const base = vazio();
    s = Object.assign(base, s || {});
    s.config = Object.assign({}, CONFIG_PADRAO, base.config.mesInicio ? { mesInicio: base.config.mesInicio } : {}, s.config || {});
    if (!s.config.mesInicio) s.config.mesInicio = base.config.mesInicio;
    // versão 1.5: a recuperação de atraso passou a ser o padrão no lugar de "apertar"
    if ((Number(s.versao) || 2) < 3 && s.config.antesDoInicio === 'apertar') s.config.antesDoInicio = 'recuperar';
    s.versao = 3;
    s.modulos = (s.modulos || []).map(m => ({ id: m.id || uid('m'), nome: m.nome || 'Módulo', ativo: m.ativo !== false, itens: (m.itens || []).map(it => ({ id: it.id || uid('i'), nome: it.nome || '', dias: it.dias === '' || it.dias == null ? '' : Number(it.dias) })) }));
    s.projetos = (s.projetos || []).map((p, i) => ({
      id: p.id || uid('p'), nome: p.nome || `Projeto ${i + 1}`, dias: p.dias === '' || p.dias == null ? '' : Number(p.dias),
      fim: p.fim || '', cor: p.cor || CORES[i % CORES.length],
      modulos: p.modulos || {}, acomp: p.acomp || {},
      bloco: p.bloco || '', produtos: p.produtos === '' || p.produtos == null ? '' : Number(p.produtos), sistema: p.sistema === 'cotador' || p.sistema === 'core' ? p.sistema : '', prazoInicio: p.prazoInicio || '', semPrazo: !!p.semPrazo,
    }));
    s.blocos = (s.blocos || []).map(b => ({ id: b.id || uid('b'), nome: b.nome || 'Bloco', reap: b.reap === 'sim' || b.reap === 'nao' ? b.reap : '' }));
    s.acompanhamento = (s.acompanhamento || []).map(f => ({ id: f.id || uid('a'), nome: f.nome || 'Acompanhamento', dias: f.dias === '' || f.dias == null ? '' : Number(f.dias), dedicacao: f.dedicacao == null || f.dedicacao === '' ? 0.5 : Number(f.dedicacao), ativo: f.ativo !== false, modo: f.modo === 'data' ? 'data' : 'dias', ate: f.ate || '' }));
    s.demandas = (s.demandas || []).map(d => Object.assign({ id: d.id || uid('d'), nome: '', jornada: '', inicio: '', fim: '', horas: s.config.cargaDiaria, reap: 0 }, d));
    s.feriados = [...new Set((s.feriados || []).filter(Boolean))].sort();
    s.nomesFeriados = s.nomesFeriados || {};
    s.fteAtual = s.fteAtual || {};
    delete s.config.calendarioAlocacao; delete s.config.diasMes; delete s.config.horasPadrao;
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return normalizar(JSON.parse(raw));
    } catch (e) { /* dados corrompidos: começa vazio */ }
    return null;
  }

  const Store = {
    KEY, CORES, CONFIG_PADRAO, uid, clone, normalizar,
    state: null,
    primeiraVez: false,
    init() {
      try { localStorage.removeItem(KEY_ANTIGA); } catch (e) { /* sem acesso */ }
      const s = load();
      this.primeiraVez = !s;
      this.state = s || this.inicial();
      if (!s) this.save(true);
    },
    /** Estado vazio com os feriados nacionais e de São Paulo deste ano e dos dois próximos */
    inicial() {
      const v = normalizar(vazio());
      const ano = new Date().getFullYear();
      [ano, ano + 1, ano + 2].forEach(y => Calc.feriadosSP(y).forEach(f => { v.feriados.push(f.data); v.nomesFeriados[f.data] = f.nome; }));
      v.feriados = [...new Set(v.feriados)].sort();
      return v;
    },
    /** Sem módulos e sem projetos: a tela inicial pergunta como começar */
    vazio() { return !this.state.modulos.length && !this.state.projetos.length; },
    save(silent) {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { UI && UI.toast('Não foi possível salvar neste navegador (armazenamento cheio ou bloqueado).', 'error'); }
      if (!silent) listeners.forEach(fn => fn());
    },
    /** Muda os dados e salva: Store.set(s => { s.projetos.push(...) }) */
    set(fn) { fn(this.state); this.save(); },
    replace(novo) { this.state = normalizar(novo); this.save(); },
    exemplo() {
      const e = clone(window.EXEMPLO);
      const anos = new Set();
      e.projetos.forEach(p => p.fim && anos.add(+p.fim.slice(0, 4)));
      e.demandas.forEach(d => { if (d.inicio) anos.add(+d.inicio.slice(0, 4)); if (d.fim) anos.add(+d.fim.slice(0, 4)); });
      const ys = [...anos]; const lo = Math.min(...ys) - 1, hi = Math.max(...ys) + 1;
      for (let y = lo; y <= hi; y++) Calc.feriadosSP(y).forEach(f => { e.feriados.push(f.data); e.nomesFeriados[f.data] = f.nome; });
      this.replace(e);
    },
    zerar() {
      const v = vazio();
      v.feriados = clone(this.state.feriados);
      v.nomesFeriados = clone(this.state.nomesFeriados || {});
      this.replace(v);
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    projeto(id) { return this.state.projetos.find(p => p.id === id); },
    modulo(id) { return this.state.modulos.find(m => m.id === id); },
    proximaCor() { return CORES[this.state.projetos.length % CORES.length]; },
  };
  window.Store = Store;
})();
