#!/usr/bin/env node
/* Importa uma planilha Capacity Planning e mostra o resumo e os avisos.
   Uso:  node tests/testar-importacao.js caminho/da/planilha.xlsx
   A planilha não fica no repositório: passe o caminho do seu arquivo. */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const arq = process.argv[2];
if (!arq || !fs.existsSync(arq)) { console.log('Informe o caminho da planilha. Nada a conferir.'); process.exit(0); }
const XLSX = require(path.join(root, 'vendor/xlsx.full.min.js'));
const Importar = require(path.join(root, 'assets/js/importar.js'));
const Calc = require(path.join(root, 'assets/js/calc.js'));
const wb = XLSX.read(fs.readFileSync(arq), { cellFormula: true, cellDates: true });
const { state, avisos } = Importar.ler(XLSX, wb);
state.config = Object.assign({ calendario: 'uteis', menorQue1: 'inteiro', cargaDiaria: 7.75, meses: 12, fteAtualPadrao: 0 }, state.config);
const cap = Calc.capacity(state);
const L = Calc.alocacao(state);
console.log(`${state.modulos.length} módulos, ${state.projetos.length} projetos, ${state.demandas.length} demandas, ${state.feriados.length} feriados`);
console.log('pico de pessoas num módulo:', Math.max(0, ...L.map(l => l.pessoas)).toFixed(2));
console.log('FTE necessário por mês:', cap.meses.map(m => `${m.mes} ${m.necessario.toFixed(1)}`).join(' · '));
console.log('avisos:', avisos);
