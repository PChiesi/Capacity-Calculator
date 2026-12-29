# Histórico de alterações

Tudo o que mudou no Capacity Calculator, versão por versão (do mais recente para o mais antigo).
O mesmo conteúdo aparece na ferramenta em **Manual › Histórico de alterações** (`#/manual/historico`).
Gerado por `node tools/gerar-changelog.js` a partir de `assets/js/manual.js` — edite lá, não aqui.

## v1.12.7 — 29/12/2026 · Texto da tag centralizado

- **Correção:** O texto da tag de reaproveitamento ficava colado na borda de baixo da forma no PowerPoint; agora fica centralizado (na tela também). _(Manual: Passo 3 · Cronograma)_

## v1.12.6 — 29/12/2026 · Tag de reaproveitamento ajustada

- **Correção:** A tag de reaproveitamento ficava por cima do nome do bloco. Agora ela fica numa posição fixa: no começo da linha do tempo, tanto na tela quanto no PowerPoint, e o texto não quebra. _(Manual: Passo 3 · Cronograma)_
- **Correção:** O quadro "Para a diretoria" cabe na tela: a escolha de reaproveitamento mostra o texto inteiro e a tabela não passa da borda. _(Manual: Passo 3 · Cronograma)_

## v1.12.5 — 29/12/2026 · Tag de reaproveitamento nos blocos

- **Novo:** Cada bloco pode ter a tag "Com reaproveitamento" ou "Sem reaproveitamento". Ela aparece no resumo, na linha do tempo e no PowerPoint (na faixa do bloco e na tabela por bloco), para ajudar a justificar os prazos. _(Manual: Passo 3 · Cronograma)_

## v1.12.4 — 29/12/2026 · Linha do tempo em 1 ou 2 slides

- **Novo:** Opção "Linha do tempo no PowerPoint": 1 slide (padrão) ou 2 slides, com os projetos divididos e as linhas maiores. A quebra cai entre blocos sempre que possível, e as duas partes usam a mesma escala de datas. _(Manual: Passo 3 · Cronograma)_

## v1.12.3 — 29/12/2026 · Linha do tempo do PowerPoint mais larga

- **Melhoria:** As colunas de projeto, produtos e sistema ficam do tamanho do maior nome, e a linha do tempo ganha o espaço que sobra. _(Manual: Passo 3 · Cronograma)_
- **Correção:** A legenda mostra todos os itens (prazo, fim de vigência, todos os módulos e as fases depois da entrega), quebrando linha quando precisa. _(Manual: Passo 3 · Cronograma)_

## v1.12.2 — 29/12/2026 · Prazo do time por projeto

- **Novo:** Em "Para a diretoria", cada projeto tem a opção Prazo do time (Sim/Não): quem fica sem prazo não ganha a faixa nem entra na comparação com o planejado. _(Manual: Passo 3 · Cronograma)_
- **Correção:** Com muitos blocos, a lista de blocos saía da tela à direita; agora quebra para a linha de baixo. _(Manual: Passo 3 · Cronograma)_

## v1.12.1 — 29/12/2026 · Linha do tempo do PowerPoint em um slide

- **Melhoria:** No PowerPoint para a diretoria, a linha do tempo cabe sempre em um slide só, qualquer que seja a quantidade de projetos. _(Manual: Passo 3 · Cronograma)_
- **Melhoria:** Os anos aparecem em faixas destacadas e todos os meses aparecem embaixo (com muitos meses, só a inicial). _(Manual: Passo 3 · Cronograma)_
- **Melhoria:** A faixa do prazo do time de projetos ficou mais grossa e a coluna de prazo da linha do tempo saiu. _(Manual: Passo 3 · Cronograma)_

## v1.12 — 29/12/2026 · Cronograma para a diretoria

- **Novo:** Prazo do time de projetos: por padrão 2 meses antes do fim de vigência (ajustável) ou a data de cada projeto. O cronograma compara o tempo planejado com esse prazo, no resumo, nos indicadores e na linha do tempo. _(Manual: Passo 3 · Cronograma)_
- **Novo:** Blocos definidos por você: os projetos aparecem agrupados em linhas na linha do tempo, no resumo e nos slides. _(Manual: Passo 3 · Cronograma)_
- **Novo:** Quantidade de produtos e sistema de cada projeto (só core ou core + cotador), só no cronograma. _(Manual: Passo 3 · Cronograma)_
- **Novo:** PowerPoint completo do cronograma para a diretoria: resumo, linha do tempo por bloco, comparativo com o prazo e pontos de atenção. Também dá para ver e apresentar na tela Apresentação. _(Manual: Apresentação para a liderança)_
- **Correção:** O PowerPoint da apresentação para a liderança tinha uma cor do tema sem valor; agora o arquivo sai com o tema completo. _(Manual: Apresentação para a liderança)_

## v1.11 — 22/12/2026 · Apresentação para a liderança

- **Novo:** Nova tela Apresentação (no menu e no passo 5): três slides com os principais números e impactos, para defender a contratação de pessoas. Dá para apresentar em tela cheia, baixar em PowerPoint editável ou salvar em PDF. _(Manual: Apresentação para a liderança)_

## v1.10 — 22/12/2026 · Capacity até o último projeto

- **Correção:** A capacity mensal parava na quantidade de meses escolhida (ex.: dez/2028) mesmo com projeto indo até 2029. Agora o período padrão é "Até o último projeto": vai do primeiro mês até o último mês com trabalho, contando recuperação, acompanhamento e demandas. "Quantidade fixa" continua como opção. _(Manual: Passo 5 · Capacity mensal)_

## v1.9 — 16/12/2026 · Acompanhamento por dias úteis ou data limite

- **Novo:** Cada fase de acompanhamento pode durar um número de dias úteis ou ir até uma data limite; com a data, o app conta os dias úteis desde o fim da fase anterior. Vale no padrão do passo 1 e no botão Acompanhamento de cada projeto. _(Manual: Passo 1 · Módulos e esforço)_
- **Melhoria:** O botão Acompanhamento mostra até quando vai o acompanhamento do projeto e fica amarelo quando uma data limite cai antes do início da fase (a fase sai da conta e os passos 2 e 3 avisam). _(Manual: Passo 2 · Projetos e fim de vigência)_

## v1.8 — 16/12/2026 · Acompanhamento com o tempo de cada projeto

- **Melhoria:** As fases de acompanhamento são criadas uma vez, no passo 1, e cada projeto tem os seus dias e a sua dedicação: botão Acompanhamento no passo 2. Campo vazio usa o padrão do passo 1; dá para ligar ou desligar fases por projeto e voltar ao padrão. _(Manual: Passo 2 · Projetos e fim de vigência)_

## v1.7 — 16/12/2026 · Acompanhamento depois da entrega

- **Novo:** Fases de acompanhamento depois da entrega, configuráveis como os módulos: nome, dias úteis e dedicação (% de uma pessoa). Ex.: apoio a TI e dúvidas, testes de QA, publicação em produção e piloto. Há uma sugestão pronta para começar. _(Manual: Passo 1 · Módulos e esforço)_
- **Novo:** O fim de vigência é a entrega das especificações: as fases de acompanhamento vêm uma depois da outra, a partir do dia útil seguinte, e aparecem listradas na linha do tempo. O resumo mostra até quando vai o acompanhamento. _(Manual: Passo 3 · Cronograma)_
- **Novo:** O acompanhamento entra no esforço (dias × dedicação), na capacity (com linha própria na tabela) e no Excel. Cada projeto pode desligar fases em Módulos, no passo 2. _(Manual: Passo 5 · Capacity mensal)_

## v1.6 — 16/12/2026 · Mínimo de dias por módulo no cronograma

- **Novo:** Cada módulo usa no mínimo os dias informados no passo 1. Se a proporção do projeto der menos (ex.: 18 num módulo de 20), vale o mínimo (20); se der 20 ou mais, vale a conta. O cronograma é refeito pelos módulos e encaixado até o fim de vigência, começando antes quando precisa. Os passos 2 e 3 apontam os projetos que não couberam e mostram o replanejado. _(Manual: Passo 3 · Cronograma)_
- **Melhoria:** Nova opção "Mínimo do módulo" (Usar os dias do módulo, padrão, ou Só a proporção), coluna "Mínimo do módulo" no detalhe e indicador "Módulos no mínimo". _(Manual: Passo 3 · Cronograma)_

## v1.5 — 16/12/2026 · Recuperação de atraso

- **Novo:** Projeto que começaria antes do início do planejamento ganha a recuperação de atraso: o cronograma segue igual e o esforço dos dias atrasados é refeito por pessoas a mais até o fim de vigência (ex.: 50 dias de atraso em 30 dias = 2 pessoas a mais, uma por 30 dias e outra por 20). _(Manual: Passo 5 · Capacity mensal)_
- **Novo:** A linha do tempo mostra a recuperação numa linha separada embaixo do projeto: dias de atraso em cinza e pessoas a mais em vermelho. Quadro "Recuperação de atraso" nos passos 3 e 5 e linha própria na tabela da capacity. _(Manual: Passo 3 · Cronograma)_
- **Melhoria:** Recuperar com pessoas a mais passa a ser o padrão. Apertar os módulos e considerar já feito continuam como opção. _(Manual: Passo 5 · Capacity mensal)_

## v1.4 — 15/12/2026 · Linha do tempo com escala e botões no fim das listas

- **Melhoria:** Linha do tempo com escala à escolha: Caber na tela, Trimestres, Meses (padrão) ou Semanas. Os meses não ficam mais espremidos: a linha rola para o lado, com os nomes dos projetos fixos. _(Manual: Passo 3 · Cronograma)_
- **Melhoria:** Módulos, Projetos e Demandas têm o botão de adicionar também no fim da lista, para não precisar subir a tela a cada item novo. _(Manual: Onde fica cada coisa)_

## v1.3 — 15/12/2026 · Campos mais fáceis de digitar e colar

- **Correção:** Campos de data aceitam digitar e colar: dd/mm/aaaa com as barras automáticas, e também 15.03.2027, 2027-03-15, 5/3/27 ou 15032027. O calendário continua no ícone ao lado. _(Manual: Onde fica cada coisa)_
- **Correção:** A tela não se redesenha mais no meio da digitação. Tab e clique logo depois de editar levam ao campo ou botão certo. _(Manual: Onde fica cada coisa)_
- **Melhoria:** Números aceitam vírgula e o símbolo %. Valor inválido é recusado com aviso, sem apagar o que estava no campo. _(Manual: Onde fica cada coisa)_

## v1.2 — 15/12/2026 · Revisão do cálculo de FTE

- **Correção:** Projeto que começaria antes do início do planejamento deixava parte do trabalho fora da conta. Agora os módulos são apertados até o fim de vigência e pedem mais pessoas (ou, se preferir, o trabalho de antes conta como já feito). _(Manual: Esforço, reaproveitamento e pessoas)_
- **Correção:** O esforço usa os dias exatos de cada módulo. O "mínimo de 1 dia" do cronograma não cria mais trabalho, e o esforço do projeto fecha nos dias informados. _(Manual: Esforço, reaproveitamento e pessoas)_
- **Novo:** Disponibilidade da equipe (%) para descontar férias, reuniões e afins. _(Manual: Capacity mensal)_
- **Novo:** Indicador de pessoas a mais no pico (arredondado para cima) e aviso do esforço que não aparece no gráfico. _(Manual: Passo 5 · Capacity mensal)_
- **Melhoria:** O cronograma avisa quais projetos começariam antes do início do planejamento. _(Manual: Passo 3 · Cronograma)_

## v1.1 — 15/12/2026 · FTE pelo esforço dos módulos e exemplo fictício

- **Correção:** O FTE passa a sair do esforço de cada módulo (os dias da Tese), e não de horas por dia × período. Módulos com o mesmo período deixam de contar, cada um, como uma pessoa o tempo todo. _(Manual: Esforço, reaproveitamento e pessoas)_
- **Correção:** A capacity mensal distribui as pessoas pelos dias úteis de cada mês (antes, pelos dias corridos e por uma carga fixa de 22 dias). _(Manual: Capacity mensal)_
- **Melhoria:** Passo 4 virou "Esforço e pessoas": dias do módulo, % reaproveitado, esforço em pessoa-dias e pessoas por módulo. Saíram horas por dia dos módulos, dias no mês e ponderação. _(Manual: Passo 4 · Esforço e pessoas)_
- **Melhoria:** Reaproveitamento agora é a parte reaproveitada, em %: 40% reaproveitado = o módulo pede 60% do esforço. _(Manual: Esforço, reaproveitamento e pessoas)_
- **Novo:** O sistema abre vazio e pergunta como começar: do zero, com um exemplo fictício ou importando a planilha. Os dados da planilha original saíram do sistema. _(Manual: Primeiros passos)_

## v1.0 — 15/12/2026 · Primeira versão: a planilha de capacity como sistema guiado

- **Novo:** Passo 1, Módulos: módulos com itens de especificação e dias úteis, peso de cada módulo, ordem e opção de tirar do cálculo. _(Manual: Passo 1 · Módulos e esforço)_
- **Novo:** Passo 2, Projetos: dias úteis, fim de vigência, módulos por projeto e prévia do cronograma na própria linha. _(Manual: Passo 2 · Projetos e fim de vigência)_
- **Novo:** Passo 3, Cronograma: cálculo do fim de vigência para trás, opções de dias úteis/feriados/dias corridos e de módulo com menos de 1 dia, linha do tempo e detalhe por módulo. _(Manual: Passo 3 · Cronograma)_
- **Novo:** Passo 4, Alocação: horas por dia, reaproveitamento, dias úteis, FTE e ponderação por módulo, com demandas do dia a dia. _(Manual: Passo 4 · Esforço e pessoas)_
- **Novo:** Passo 5, Capacity mensal: FTE necessário, atual e adicional por mês, gráfico da equipe ou por projeto e FTE atual ajustável por mês. _(Manual: Passo 5 · Capacity mensal)_
- **Novo:** Feriados editáveis, gerador de feriados de São Paulo e conferência da lista. _(Manual: Feriados)_
- **Novo:** Importação da planilha Capacity Planning (.xlsx). _(Manual: Importar a planilha Capacity Planning)_
- **Novo:** Exportação para Excel com as abas da planilha. _(Manual: Exportar para o Excel)_
- **Novo:** Cronograma conferido contra a planilha recalculada nas quatro combinações de opções, sem nenhuma diferença. _(Manual: Datas do cronograma (de trás para frente))_
- **Novo:** Dados salvos no navegador, backup, tema claro e escuro e versão em arquivo único para usar offline. _(Manual: Onde ficam os dados, backup e uso offline)_
