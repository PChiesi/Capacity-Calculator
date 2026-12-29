#!/usr/bin/env node
/* Confere o motor de cálculo (assets/js/calc.js) com casos calculados à mão.
   Uso:  node tests/testar-calculo.js */
const path = require('path');
const Calc = require(path.join(__dirname, '..', 'assets/js/calc.js'));
const EXEMPLO = require(path.join(__dirname, '..', 'assets/js/exemplo.js'));
const iso = Calc.toIso, d = Calc.toDay;
const clone = o => JSON.parse(JSON.stringify(o));

let ok = 0, falhas = 0;
function igual(rotulo, a, b) {
  if (a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9)) { ok++; return; }
  falhas++; console.log('  ✗', rotulo, '→ sistema:', a, '| esperado:', b);
}
const fer = anos => anos.flatMap(y => Calc.feriadosSP(y).map(f => f.data));
const estado = (extra = {}) => Object.assign({
  config: { calendario: 'uteis', menorQue1: 'inteiro', minimoModulo: 'nao', periodo: 'fixo', cargaDiaria: 7.75, mesInicio: '2027-03', meses: 2, fteAtualPadrao: 0 },
  modulos: [
    { id: 'a', nome: 'A', ativo: true, itens: [{ id: 'i1', nome: '', dias: 1 }] },
    { id: 'b', nome: 'B', ativo: true, itens: [{ id: 'i2', nome: '', dias: 1 }] },
  ],
  projetos: [], demandas: [], feriados: fer([2027]), fteAtual: {},
}, extra);

/* 1) Arredondamento e calendário */
igual('ARRED 2,5', Calc.round0(2.5), 3);
igual('ARRED −2,5', Calc.round0(-2.5), -3);
igual('ARRED 0,1+0,2 (ruído)', Calc.round0((0.1 + 0.2) * 10 - 0.5), 3);
const uteis = Calc.calendar('uteis', []), comFer = Calc.calendar('feriados', fer([2027])), corr = Calc.calendar('corridos', []);
igual('dias úteis de março/2027', uteis.networkdays(d('2027-03-01'), d('2027-03-31')), 23);
igual('dias úteis de março/2027 com feriados (Sexta-feira Santa 26/03)', comFer.networkdays(d('2027-03-01'), d('2027-03-31')), 22);
igual('dias corridos de março/2027', corr.networkdays(d('2027-03-01'), d('2027-03-31')), 31);
igual('5 dias úteis antes de 12/03/2027', iso(uteis.workday(d('2027-03-12'), -5)), '2027-03-05');
igual('dia útil seguinte a 20/04/2027 com feriados (pula Tiradentes)', iso(comFer.workday(d('2027-04-20'), 1)), '2027-04-22');
igual('Páscoa 2027', iso(Calc.pascoa(2027)), '2027-03-28');
const f27 = Calc.feriadosSP(2027).map(f => f.data);
['2027-02-08', '2027-02-09', '2027-03-26', '2027-05-27', '2027-11-20'].forEach(x => igual('feriado ' + x, f27.includes(x), true));

/* 2) Cronograma de trás para frente */
{
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 10, fim: '2027-03-12', modulos: {} }] });
  const c = Calc.cronograma(st, st.projetos[0]);
  igual('fim útil', iso(c.fimUtil), '2027-03-12');
  igual('início do projeto', iso(c.inicio), '2027-03-01');
  igual('A: dias', c.linhas[0].diasUteis, 5);
  igual('A: início', iso(c.linhas[0].inicio), '2027-03-01');
  igual('A: fim', iso(c.linhas[0].fim), '2027-03-05');
  igual('B: início', iso(c.linhas[1].inicio), '2027-03-08');
  igual('B: fim', iso(c.linhas[1].fim), '2027-03-12');
  // fim de vigência no domingo: usa a sexta
  st.projetos[0].fim = '2027-03-14';
  igual('fim no domingo → sexta', iso(Calc.cronograma(st, st.projetos[0]).fimUtil), '2027-03-12');
}
{
  const st = estado();
  st.modulos.push({ id: 'c', nome: 'C', ativo: true, itens: [{ id: 'i3', nome: '', dias: 1 }] });
  st.projetos = [{ id: 'p', nome: 'P', dias: 10, fim: '2027-03-31', modulos: {} }];
  igual('arredondamento acumulado 3/4/3', Calc.cronograma(st, st.projetos[0]).linhas.map(l => l.diasUteis).join('/'), '3/4/3');
  st.projetos[0].modulos = { b: { ativo: false } };
  igual('módulo desmarcado no projeto: 5/5', Calc.cronograma(st, st.projetos[0]).linhas.map(l => l.diasUteis).join('/'), '5/5');
}
{
  const st = estado();
  st.modulos[1].itens[0].dias = 99;
  st.projetos = [{ id: 'p', nome: 'P', dias: 10, fim: '2027-03-31', modulos: {} }];
  const c1 = Calc.cronograma(st, st.projetos[0]);
  igual('menos de 1 dia, inteiro: 1 + 10', c1.diasCronograma, 11);
  igual('observação inteiro', !!c1.linhas[0].observacao, true);
  st.config.menorQue1 = 'divide';
  const c2 = Calc.cronograma(st, st.projetos[0]);
  igual('menos de 1 dia, divide: 0 + 10', c2.diasCronograma, 10);
  igual('módulo de 0 dia fica no dia do vizinho', iso(c2.linhas[0].inicio), iso(c2.linhas[1].inicio));
}

/* 3) Esforço, pessoas e capacity */
{
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 10, fim: '2027-03-12', modulos: {} }] });
  let L = Calc.alocacao(st);
  igual('módulo do cronograma: esforço', L[0].esforco, 5);
  igual('módulo do cronograma: 1 pessoa', L[0].pessoas, 1);
  let cap = Calc.capacity(st, L);
  igual('março: 10 de 23 dias úteis com 1 pessoa', cap.meses[0].necessario, 10 / 23);
  igual('abril: nada', cap.meses[1].necessario, 0);

  st.projetos[0].modulos = { a: { reap: 0.5 } };
  L = Calc.alocacao(st);
  igual('50% reaproveitado: esforço', L[0].esforco, 2.5);
  igual('50% reaproveitado: meia pessoa', L[0].pessoas, 0.5);
  igual('março com reaproveitamento', Calc.capacity(st, L).meses[0].necessario, 7.5 / 23);
}
{
  // Sem fim de vigência e todos os módulos com o período do projeto inteiro: o esforço não cresce com o período
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 10, fim: '', modulos: {
    a: { ini: '2027-03-01', fim: '2027-03-31' }, b: { ini: '2027-03-01', fim: '2027-03-31' } } }] });
  const L = Calc.alocacao(st);
  igual('datas digitadas: origem', L[0].origem, 'manual');
  igual('datas digitadas: pessoas = 5 ÷ 23', L[0].pessoas, 5 / 23);
  igual('datas digitadas: março soma o esforço do projeto (10 pessoa-dias)', Calc.capacity(st, L).meses[0].necessario * 23, 10);
}
{
  const st = estado({ demandas: [{ id: 'd', nome: 'Sustentação', inicio: '2027-03-01', fim: '2027-04-30', horas: 7.75, reap: 0 }] });
  st.fteAtual = { '2027-03': 0.25 };
  let cap = Calc.capacity(st);
  igual('demanda de 7:45 por dia = 1 pessoa em março', cap.meses[0].necessario, 1);
  igual('e em abril', cap.meses[1].necessario, 1);
  igual('adicional = necessário − atual', cap.meses[0].adicional, 0.75);
  igual('FTE atual padrão no outro mês', cap.meses[1].atual, 0);
  st.demandas[0].horas = 3.875; st.demandas[0].fim = '2027-03-12';
  cap = Calc.capacity(st);
  igual('demanda de meio dia por 10 dos 23 dias úteis', cap.meses[0].necessario, 0.5 * 10 / 23);
}

/* 4) Esforço exato, aperto antes do planejamento, disponibilidade e o que fica fora */
{
  // "Conta 1 dia inteiro" arruma a agenda, mas não cria trabalho: o esforço continua sendo o dia exato
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 10, fim: '2027-03-31', modulos: {} }] });
  st.modulos[1].itens[0].dias = 99;
  const L = Calc.alocacao(st);
  igual('módulo de 0,1 dia: janela de 1 dia', L[0].diasUteis, 1);
  igual('módulo de 0,1 dia: esforço 0,1', L[0].esforco, 0.1);
  igual('esforço do projeto = 10', L.reduce((s, l) => s + l.esforco, 0), 10);
}
{
  // Projeto de 20 dias que termina em 12/03/2027 começaria em 12/02; o planejamento começa em 01/03 (10 dias úteis)
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 20, fim: '2027-03-12', modulos: {} }] });
  const cr = Calc.cronograma(st, st.projetos[0]);
  igual('cronograma continua começando em 15/02', iso(cr.inicio), '2027-02-15');
  st.config.antesDoInicio = 'apertar';
  let L = Calc.alocacao(st);
  igual('apertado: origem', L[0].origem, 'apertado');
  igual('apertado: A de 01/03 a 05/03', iso(L[0].ini) + ' ' + iso(L[0].fim), '2027-03-01 2027-03-05');
  igual('apertado: B de 08/03 a 12/03', iso(L[1].ini) + ' ' + iso(L[1].fim), '2027-03-08 2027-03-12');
  igual('apertado: 2 pessoas', L[0].pessoas, 2);
  let cap = Calc.capacity(st, L);
  igual('apertado: março soma os 20 pessoa-dias', cap.meses[0].necessario * 23, 20);
  igual('apertado: nada fora do período', cap.fora.antes, 0);
  st.config.antesDoInicio = 'ignorar';
  L = Calc.alocacao(st); cap = Calc.capacity(st, L);
  igual('ignorar: 1 pessoa', L[0].pessoas, 1);
  igual('ignorar: 10 pessoa-dias antes do primeiro mês', cap.fora.antes, 10);
  st.config.antesDoInicio = 'apertar';
  st.projetos[0].fim = '2027-02-26';
  L = Calc.alocacao(st); cap = Calc.capacity(st, L);
  igual('projeto todo antes do planejamento: fica de fora e avisa', cap.fora.passado.join(), 'P');
  igual('projeto todo antes do planejamento: sem pessoas', L[0].pessoas, 0);
}
{
  const st = estado({ demandas: [{ id: 'd', nome: 'S', inicio: '2027-03-01', fim: '2027-03-31', horas: 7.75, reap: 0 }] });
  st.config.disponibilidade = 0.8; st.config.fteAtualPadrao = 1;
  const cap = Calc.capacity(st);
  igual('disponibilidade de 80%: 1 pessoa de trabalho pede 1,25', cap.meses[0].necessario, 1.25);
  igual('pessoas a contratar no pico (arredondado para cima)', cap.contratar, 1);
  st.projetos = [{ id: 'p', nome: 'Sem data', dias: 10, fim: '', modulos: {} }];
  igual('projeto sem datas aparece no aviso', Calc.capacity(st).fora.semData.join(), 'Sem data');
}

{
  // Recuperação (padrão): exemplo do Pedro. Projeto de 80 dias úteis, 50 deles antes do planejamento (01/03)
  // e 30 entre 01/03 e o fim de vigência (09/04). O cronograma continua; os 50 dias perdidos são refeitos
  // por pessoas extras até o fim: 50 ÷ 30 = 1,67 → 2 pessoas a mais, uma por 30 dias e outra por 20 dias.
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 80, fim: '2027-04-09', modulos: {} }] });
  const L = Calc.alocacao(st);
  const R = L.find(l => l.tipo === 'Recuperacao');
  igual('recuperar: A todo antes do planejamento fica sem datas', L[0].ini, null);
  igual('recuperar: B continua de 01/03 até o fim', iso(L[1].ini) + ' ' + iso(L[1].fim), '2027-03-01 2027-04-09');
  igual('recuperar: B segue com 1 pessoa', L[1].pessoas, 1);
  igual('recuperar: B faz só os 30 dias que sobram', L[1].esforco, 30);
  igual('recuperar: 50 dias de atraso', R.diasAtraso, 50);
  igual('recuperar: 50 pessoa-dias a recuperar', R.esforco, 50);
  igual('recuperar: em 30 dias', R.diasUteis, 30);
  igual('recuperar: 1,67 pessoa a mais por dia', R.pessoas, 50 / 30);
  igual('recuperar: 2 pessoas a mais', R.extras, 2);
  igual('recuperar: 1 o período todo', R.cheias, 1);
  igual('recuperar: e outra por 20 dias', R.diasResto, 20);
  const cap = Calc.capacity(st, L);
  igual('recuperar: nada antes do primeiro mês', cap.fora.antes, 0);
  igual('recuperar: março tem 2,67 pessoas (1 do cronograma + 1,67 da recuperação)', cap.meses[0].necessario, 1 + 50 / 30);
  igual('recuperar: a recuperação aparece separada no mês', cap.meses[0].recuperacao, 50 / 30);
  igual('recuperar: soma de março e abril = 80 pessoa-dias', cap.meses[0].necessario * 23 + cap.meses[1].necessario * 22, 80);
  igual('recuperar: série separada por projeto', cap.porProjeto.some(x => x.recuperacao), true);
  const e = Calc.equipeRecuperacao(60, 30);
  igual('recuperar: 60 em 30 dias = 2 pessoas cheias, sem resto', e.extras + '/' + e.cheias + '/' + e.diasResto, '2/2/0');
}

{
  // Mínimo do módulo (pedido do Pedro): Produtos tem 20 dias no passo 1; a proporção do projeto dá 18 → vale 20.
  // Se a proporção der 20 ou mais, vale a conta. O fim de vigência não muda: o projeto começa antes.
  const st = estado({
    modulos: [
      { id: 'a', nome: 'Levantamento', ativo: true, itens: [{ id: 'i1', nome: '', dias: 30 }] },
      { id: 'b', nome: 'Produtos', ativo: true, itens: [{ id: 'i2', nome: '', dias: 20 }] },
    ],
    projetos: [{ id: 'p', nome: 'P', dias: 45, fim: '2027-03-31', modulos: {} }],
  });
  st.config.minimoModulo = 'usar';
  let cr = Calc.cronograma(st, st.projetos[0]);
  igual('mínimo: Levantamento daria 27 e assume os 30 do módulo', cr.linhas[0].diasUteis, 30);
  igual('mínimo: Produtos daria 18 pela proporção', cr.linhas[1].proporcao, 18);
  igual('mínimo: Produtos assume os 20 do módulo', cr.linhas[1].diasUteis, 20);
  igual('mínimo: marcado como mínimo', cr.linhas[1].usouMinimo, true);
  igual('mínimo: o projeto é refeito pelos módulos (30 + 20 = 50 dias)', cr.diasCronograma, 50);
  igual('mínimo: fim de vigência continua em 31/03', iso(cr.linhas[1].fim), '2027-03-31');
  igual('mínimo: Produtos começa 20 dias úteis antes (04/03)', iso(cr.linhas[1].inicio), '2027-03-04');
  igual('mínimo: esforço de Produtos = 20', Calc.alocacao(st).filter(l => l.tipo === 'Etapa')[1].esforco, 20);
  st.projetos[0].dias = 60;
  cr = Calc.cronograma(st, st.projetos[0]);
  igual('mínimo: com 60 dias a proporção dá 24 e vale a conta', cr.linhas[1].diasUteis + '/' + cr.linhas[1].usouMinimo, '24/false');
  st.projetos[0].dias = 45; st.config.minimoModulo = 'nao';
  igual('mínimo desligado: só a proporção (18)', Calc.cronograma(st, st.projetos[0]).linhas[1].diasUteis, 18);
}

{
  // Acompanhamento depois da entrega: o fim de vigência é a entrega das especificações; depois dele o recurso
  // ainda acompanha TI e QA. Fases em sequência, pessoas = dedicação.
  const st = estado({
    acompanhamento: [
      { id: 'f1', nome: 'Apoio a TI', dias: 5, dedicacao: 0.5, ativo: true },
      { id: 'f2', nome: 'QA', dias: 3, dedicacao: 0.2, ativo: true },
      { id: 'f3', nome: 'Desligada', dias: 9, dedicacao: 1, ativo: false },
    ],
    projetos: [{ id: 'p', nome: 'P', dias: 10, fim: '2027-03-12', modulos: {}, acomp: {} }],
  });
  const cr = Calc.cronograma(st, st.projetos[0]);
  igual('acompanhamento: 2 fases (a desligada fica de fora)', cr.acompanhamento.length, 2);
  igual('acompanhamento: Apoio a TI de 15/03 a 19/03', iso(cr.acompanhamento[0].inicio) + ' ' + iso(cr.acompanhamento[0].fim), '2027-03-15 2027-03-19');
  igual('acompanhamento: QA de 22/03 a 24/03', iso(cr.acompanhamento[1].inicio) + ' ' + iso(cr.acompanhamento[1].fim), '2027-03-22 2027-03-24');
  igual('acompanhamento: fim do acompanhamento 24/03', iso(cr.fimAcompanhamento), '2027-03-24');
  const L = Calc.alocacao(st).filter(l => l.tipo === 'Acompanhamento');
  igual('acompanhamento: Apoio a TI = 0,5 pessoa', L[0].pessoas, 0.5);
  igual('acompanhamento: esforço 5 × 50% + 3 × 20% = 3,1', L.reduce((s, l) => s + l.esforco, 0), 3.1);
  const cap = Calc.capacity(st);
  igual('acompanhamento: aparece separado no mês', cap.meses[0].acompanhamento * 23, 3.1);
  st.projetos[0].acomp = { f1: { ativo: false } };
  igual('acompanhamento: desligado só neste projeto', Calc.cronograma(st, st.projetos[0]).acompanhamento.map(a => a.fase.id).join(), 'f2');
  // cada projeto com o seu tempo: dias e dedicação próprios, e pode ligar uma fase desligada no padrão
  st.projetos[0].acomp = { f2: { dias: 8, dedicacao: 0.4 }, f3: { ativo: true, dias: 2 } };
  const cr2 = Calc.cronograma(st, st.projetos[0]);
  igual('acompanhamento por projeto: fases f1, f2 e f3', cr2.acompanhamento.map(a => a.fase.id).join(), 'f1,f2,f3');
  igual('acompanhamento por projeto: QA com 8 dias e 40%', cr2.acompanhamento[1].diasUteis + '/' + cr2.acompanhamento[1].dedicacao, '8/0.4');
  igual('acompanhamento por projeto: f3 usa a dedicação padrão (100%) com 2 dias', cr2.acompanhamento[2].diasUteis + '/' + cr2.acompanhamento[2].dedicacao, '2/1');
  igual('acompanhamento por projeto: fim em 02/04', iso(cr2.fimAcompanhamento), '2027-04-02');
  // data limite no lugar de dias: QA vai até 26/03 (sexta), o app calcula os dias úteis
  st.projetos[0].acomp = { f2: { modo: 'data', ate: '2027-03-28' } };
  const cr3 = Calc.cronograma(st, st.projetos[0]);
  igual('data limite: QA de 22/03 até o dia útil antes de 28/03 (26/03)', iso(cr3.acompanhamento[1].inicio) + ' ' + iso(cr3.acompanhamento[1].fim), '2027-03-22 2027-03-26');
  igual('data limite: 5 dias úteis calculados', cr3.acompanhamento[1].diasUteis, 5);
  igual('data limite: mantém a dedicação padrão (20%)', cr3.acompanhamento[1].dedicacao, 0.2);
  st.projetos[0].acomp = { f2: { modo: 'data', ate: '2027-03-10' } };
  const cr4 = Calc.cronograma(st, st.projetos[0]);
  igual('data limite antes do início: fase fica de fora com aviso', cr4.acompanhamento.length + '/' + cr4.avisosAcomp.length, '1/1');
  st.acompanhamento[0].modo = 'data'; st.acompanhamento[0].ate = '2027-03-17'; st.projetos[0].acomp = {};
  igual('data limite no padrão: Apoio a TI de 15/03 a 17/03', Calc.cronograma(st, st.projetos[0]).acompanhamento[0].diasUteis, 3);
}

{
  // Período automático: projeto com acompanhamento até meados de 2029 → a capacity vai até lá
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 10, fim: '2029-06-15', modulos: {} }] });
  st.config.mesInicio = '2027-01'; st.config.meses = 24; st.config.periodo = 'auto';
  const cap = Calc.capacity(st);
  igual('período automático: começa em jan/2027', cap.meses[0].mes, '2027-01');
  igual('período automático: termina em jun/2029', cap.meses[cap.meses.length - 1].mes, '2029-06');
  igual('período automático: nada depois do último mês', cap.fora.depois, 0);
  st.config.periodo = 'fixo';
  igual('período fixo: 24 meses e avisa o que ficou depois', Calc.capacity(st).meses.length + '/' + (Calc.capacity(st).fora.depois > 0), '24/true');
}

{
  // Prazo do time de projetos: 2 meses antes do fim de vigência (31/03 → 31/01, dia útil 01/02)
  const st = estado({ projetos: [{ id: 'p', nome: 'P', dias: 30, fim: '2027-03-31', modulos: {} }] });
  const cr = Calc.cronograma(st, st.projetos[0]);
  let pz = Calc.prazoProjetos(st, cr);
  igual('prazo: começa no 1º dia útil a partir de 31/01/2027 (01/02)', iso(pz.inicio), '2027-02-01');
  igual('prazo: 43 dias úteis até 31/03', pz.dias, 43);
  igual('prazo: 30 dias planejados cabem', pz.cabe, true);
  st.projetos[0].dias = 60;
  pz = Calc.prazoProjetos(st, Calc.cronograma(st, st.projetos[0]));
  igual('prazo: 60 dias planejados pedem 17 a mais', pz.diferenca, 17);
  igual('prazo: o planejado começa 17 dias úteis antes', pz.antecedencia, 17);
  st.config.prazoMeses = 3;
  igual('prazo: com 3 meses começa em 31/12/2026', iso(Calc.prazoProjetos(st, Calc.cronograma(st, st.projetos[0])).inicio), '2026-12-31');
  st.projetos[0].prazoInicio = '2027-03-01';
  igual('prazo: data do próprio projeto', Calc.prazoProjetos(st, Calc.cronograma(st, st.projetos[0])).dias, 23);
  st.projetos[0].semPrazo = true;
  igual('prazo: projeto sem a faixa de prazo não compara', Calc.prazoProjetos(st, Calc.cronograma(st, st.projetos[0])), null);
  igual('menos 1 mês de 31/03 = 28/02', iso(Calc.menosMeses(d('2027-03-31'), 1)), '2027-02-28');
}

/* 5) Exemplo: a soma da capacity fecha com o esforço de todas as linhas */
{
  const st = clone(EXEMPLO); st.feriados = fer([2026, 2027, 2028]); st.config.meses = 17; st.config.mesInicio = '2026-12';
  const L = Calc.alocacao(st);
  const cal = Calc.calendar(st.config.calendario, st.feriados);
  const somaMeses = Calc.capacity(st, L).meses.reduce((s, m) => { const lim = Calc.limitesMes(m.mes); return s + m.necessario * cal.networkdays(lim.ini, lim.fim); }, 0);
  const esforco = L.reduce((s, l) => s + l.esforco, 0);
  igual('exemplo: pessoa-dias por mês somam o esforço total', +somaMeses.toFixed(6), +esforco.toFixed(6));
  const esperado = st.projetos.reduce((s, p) => s + Calc.cronograma(st, p).linhas.reduce((a, l) => a + l.diasExatos * Calc.fatorReap((p.modulos[l.modulo.id] || {}).reap), 0), 0);
  igual('exemplo: esforço dos projetos = dias × (1 − reaproveitado)', +L.filter(l => l.tipo === 'Etapa').reduce((s, l) => s + l.esforco, 0).toFixed(6), +esperado.toFixed(6));
}

console.log(`\n${ok} conferências certas, ${falhas} diferenças.`);
process.exit(falhas ? 1 : 0);
