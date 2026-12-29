/* ==========================================================================
   Exemplo genérico: uma equipe de 4 pessoas, 5 módulos e 7 projetos fictícios.
   Só entra quando a pessoa escolhe "Começar com o exemplo".
   ========================================================================== */
(function (root) {
  'use strict';
  const it = (id, nome, dias) => ({ id, nome, dias });
  const EXEMPLO = {
    versao: 3,
    config: { calendario: 'feriados', menorQue1: 'inteiro', cargaDiaria: 7.75, mesInicio: '2027-01', meses: 12, fteAtualPadrao: 4 },
    modulos: [
      { id: 'm1', nome: 'Levantamento', ativo: true, itens: [it('i1', 'Entendimento do negócio', 2), it('i2', 'Requisitos', 4)] },
      { id: 'm2', nome: 'Desenho da solução', ativo: true, itens: [it('i3', 'Especificação funcional', 5), it('i4', 'Protótipos de tela', 2)] },
      { id: 'm3', nome: 'Construção', ativo: true, itens: [it('i5', 'Configuração', 9), it('i6', 'Integrações', 6)] },
      { id: 'm4', nome: 'Testes', ativo: true, itens: [it('i7', 'Testes integrados', 5), it('i8', 'Homologação com o negócio', 4)] },
      { id: 'm5', nome: 'Implantação', ativo: true, itens: [it('i9', 'Treinamento', 1), it('i10', 'Virada e acompanhamento', 2)] },
    ],
    acompanhamento: [
      { id: 'a1', nome: 'Apoio a TI no desenvolvimento e dúvidas', dias: 20, dedicacao: 0.3, ativo: true },
      { id: 'a2', nome: 'Acompanhamento dos testes de QA', dias: 10, dedicacao: 0.5, ativo: true },
      { id: 'a3', nome: 'Publicação em produção', dias: 3, dedicacao: 0.5, ativo: true },
      { id: 'a4', nome: 'Piloto', dias: 15, dedicacao: 0.25, ativo: true },
    ],
    blocos: [{ id: 'b1', nome: 'Canais digitais', reap: 'nao' }, { id: 'b2', nome: 'Produtos novos', reap: 'sim' }, { id: 'b3', nome: 'Base e gestão' }],
    projetos: [
      { id: 'p1', nome: 'Portal do cliente', dias: 110, fim: '2027-06-30', cor: '#006729', modulos: {}, bloco: 'b1', produtos: 4, sistema: 'cotador' },
      { id: 'p2', nome: 'Aplicativo de vendas', dias: 80, fim: '2027-04-30', cor: '#00A3A8', modulos: {}, bloco: 'b1', produtos: 2, sistema: 'cotador' },
      { id: 'p3', nome: 'Produto novo A', dias: 60, fim: '2027-08-31', cor: '#65A518', modulos: { m1: { reap: 0.5 }, m2: { reap: 0.5 } }, bloco: 'b2', produtos: 3, sistema: 'core' },
      { id: 'p4', nome: 'Produto novo B', dias: 60, fim: '2027-10-29', cor: '#003960', modulos: { m1: { reap: 0.5 }, m2: { reap: 0.5 } }, bloco: 'b2', produtos: 2, sistema: 'cotador', prazoInicio: '2027-07-01' },
      { id: 'p5', nome: 'Migração de base', dias: 140, fim: '2027-12-17', cor: '#D9822B', modulos: {}, acomp: { a1: { dias: 40 }, a4: { dias: 30, dedicacao: 0.5 } }, bloco: 'b3', produtos: 12, sistema: 'core' },
      { id: 'p7', nome: 'Assinatura digital', dias: 70, fim: '2027-06-15', cor: '#7A5195', modulos: {}, bloco: 'b1', produtos: 1, sistema: 'core' },
      { id: 'p6', nome: 'Relatórios gerenciais', dias: 40, fim: '2027-05-31', cor: '#2E6EA6', modulos: { m5: { ativo: false } }, acomp: { a2: { dias: 5 }, a4: { ativo: false } }, bloco: 'b3', produtos: 6, sistema: 'core' },
    ],
    demandas: [
      { id: 'd1', nome: 'Sustentação', jornada: 'Chamados e ajustes', inicio: '2027-01-01', fim: '2027-12-31', horas: 6, reap: 0 },
    ],
    feriados: [], nomesFeriados: {}, fteAtual: {},
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EXEMPLO;
  else root.EXEMPLO = EXEMPLO;
})(typeof window !== 'undefined' ? window : globalThis);
