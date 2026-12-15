# Capacity Calculator

A planilha **Capacity Planning** transformada num sistema guiado, passo a passo. Você informa o esforço dos módulos e o fim de vigência dos projetos; o sistema monta o cronograma de trás para frente, calcula quantas pessoas cada mês pede e mostra, mês a mês, quantas pessoas faltam.

HTML, CSS e JavaScript puro: sem build, sem servidor e sem login. Os dados ficam no navegador.

**Usar agora:** https://pchiesi.github.io/Capacity-Calculator/

## O passo a passo

| Passo | Tela | Aba da planilha | O que faz |
|---|---|---|---|
| 1 | **Módulos** `#/modulos` | Tese (A:F) | Módulos com seus itens de especificação e dias úteis. O **peso** de cada módulo é a parte dele no total; é a média que distribui os dias dos projetos. Ordem (o cronograma segue essa sequência) e chave **Considerar** para tirar um módulo do cálculo. |
| 2 | **Projetos** `#/projetos` | Tese (J:K) | Projetos com dias úteis e **fim de vigência**, módulos usados por projeto e prévia do cronograma na própria linha. |
| 3 | **Cronograma** `#/cronograma` | Cronograma | Cálculo do fim de vigência para trás, com as opções **Dias úteis + feriados / Só dias úteis / Dias corridos** e **Módulo com menos de 1 dia: Conta 1 dia inteiro / Divide o dia**. Indicadores, linha do tempo (Gantt) e detalhe por módulo. |
| 4 | **Esforço e pessoas** `#/alocacao` | Projetos | **Esforço** de cada módulo de cada projeto em pessoa-dias, **% reaproveitado** e quantas **pessoas** ele ocupa. Demandas do dia a dia (sustentação) em horas por dia. |
| 5 | **Capacity mensal** `#/capacity` | Capacity Mensal | FTE necessário, atual e adicional por mês; gráfico da equipe atual × adicional ou por projeto; FTE atual ajustável mês a mês. |
| — | **Feriados** `#/feriados` | Calendario / Feriados | Lista editável, gerador de feriados de São Paulo (nacionais, estado e cidade, com as datas móveis pela Páscoa) e conferência da lista. |
| — | **Configurações e dados** `#/configuracoes` | — | Importar a planilha (.xlsx), backup (.json), exemplo fictício e começar do zero. |
| — | **Manual** `#/manual` e **Histórico** `#/manual/historico` | — | Manual completo com busca e o histórico de alterações (o mesmo do [CHANGELOG.md](CHANGELOG.md)). |

## Como cada número é calculado

- **Peso do módulo** = dias do módulo ÷ soma dos dias dos módulos considerados.
- **Dias úteis do módulo no projeto**: arredondamento acumulado, como a planilha. `I = ARRED(dias × pesos antes)`, `J = ARRED(dias × pesos até ele)`, dias = `J − I` (ou no mínimo 1 em *Conta 1 dia inteiro*).
- **Datas**: o último módulo termina no fim de vigência (ou no dia útil anterior); cada módulo termina antes dos que vêm depois dele (`DIATRABALHO.INTL`).
- **Esforço** do módulo (pessoa-dias) = dias do módulo no projeto × (1 − reaproveitado).
- **Pessoas** = esforço ÷ dias úteis do período. Com as datas do cronograma, cada módulo ocupa 1 pessoa enquanto dura. Demandas: horas por dia ÷ horas de um dia de trabalho (7:45).
- **Capacity**: no mês, cada linha pesa pessoas × dias úteis dela no mês ÷ dias úteis do mês. **FTE 4 = 4 pessoas.** **Adicional** = máx(0, necessário − atual).

O motor fica em [`assets/js/calc.js`](assets/js/calc.js) e tem testes com casos calculados à mão: `node tests/testar-calculo.js`. As datas do cronograma foram conferidas contra a planilha recalculada nas quatro combinações de opções.

## Dados

- Tudo fica salvo **neste navegador** (localStorage). Nada vai para a internet: até a planilha importada é lida no próprio navegador.
- Na primeira vez, o sistema abre vazio e pergunta como começar: do zero, com um exemplo fictício (equipe de 4 pessoas, 5 módulos, 7 projetos) ou importando a planilha.
- **Exportar Excel** gera um .xlsx com as abas Tese, Cronograma, Projetos, Capacity Mensal e Feriados.
- **Baixar para usar offline** baixa [`dist/capacity-calculator.html`](dist/capacity-calculator.html): o sistema inteiro num só arquivo.

## Estrutura

```
index.html                  página (barra lateral, topo, área das telas)
assets/css/design-system.css  identidade visual (padrão Roadmap, paleta verde)
assets/css/app.css          estilos das telas
assets/js/calc.js           motor de cálculo (navegador e Node)
assets/js/store.js          dados no navegador
assets/js/exemplo.js        exemplo fictício (só entra se a pessoa escolher)
assets/js/app.js            telas e navegação
assets/js/charts.js         Gantt, colunas da capacity e barras (SVG)
assets/js/importar.js       leitura da planilha (.xlsx)
assets/js/exportar.js       Excel com as abas da planilha
assets/js/xlsx-writer.js    gerador de .xlsx sem bibliotecas
assets/js/manual.js         Manual e Histórico (fonte do CHANGELOG.md)
vendor/xlsx.full.min.js     SheetJS, só para ler a planilha importada
tests/                      conferência do cálculo, da importação e teste no navegador
tools/                      arquivo único (build-single.py) e CHANGELOG (gerar-changelog.js)
```

## Nova versão

1. Acrescente a versão no início de `HISTORICO` em `assets/js/manual.js` e atualize o texto do Manual.
2. `node tools/gerar-changelog.js` e `python3 tools/build-single.py`.
3. `node tests/testar-calculo.js`; com um servidor local em `http://localhost:8765`, `node tests/digitacao.js` e `node tests/navegador.js` (e, com a planilha, `node tests/testar-importacao.js caminho/da/planilha.xlsx`).

## Licença

MIT. O leitor de planilhas é o [SheetJS Community Edition](https://sheetjs.com) (Apache 2.0, em `vendor/xlsx.LICENSE`).
