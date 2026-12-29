/* ==========================================================================
   Manual e histórico de alterações
   Fonte única: a tela Manual (#/manual), a aba Histórico de alterações
   (#/manual/historico) e o CHANGELOG.md (gerado por tools/gerar-changelog.js).

   A cada versão nova:
   1. acrescente a versão no INÍCIO de HISTORICO (data, número, título e itens);
   2. nos itens, "secao" liga ao trecho do Manual que explica a função;
   3. atualize o texto do Manual (SECOES): as seções citadas na última versão
      ganham o selo "Novo nesta versão" e o menu Manual avisa quem ainda não viu;
   4. rode: node tools/gerar-changelog.js  e  python3 tools/build-single.py
   ========================================================================== */
(function () {
  'use strict';

  const GRUPOS = [
    { id: 'inicio', nome: 'Começando' },
    { id: 'passos', nome: 'O passo a passo' },
    { id: 'calculo', nome: 'Como cada número é calculado' },
    { id: 'ferramenta', nome: 'Dados, Excel e ferramenta' },
  ];

  const SECOES = [
    /* ---------------- Começando ---------------- */
    { id: 'o-que-e', grupo: 'inicio', titulo: 'O que é o Capacity Calculator', html: `
      <p>É a planilha <b>Capacity Planning</b> transformada num sistema guiado. Você informa o esforço dos módulos e o fim de vigência dos projetos; o sistema calcula o cronograma de trás para frente, quantas pessoas cada mês pede e quantas faltam.</p>
      <ul>
        <li><b>Módulo</b>: uma parte do trabalho (Levantamento, Construção, Testes…). Cada um tem dias úteis de esforço, que podem vir de vários <b>itens de especificação</b>.</li>
        <li><b>Projeto</b> (a "tese" da planilha): tem um total de dias úteis e um fim de vigência.</li>
        <li><b>FTE</b>: pessoas em tempo integral. FTE 4 = 4 pessoas trabalhando o mês inteiro.</li>
        <li><b>Pessoa-dia</b>: um dia de trabalho de uma pessoa. É a unidade do esforço.</li>
      </ul>
      <p>A correspondência com a planilha: passo 1 e 2 = aba <b>Tese</b>; passo 3 = aba <b>Cronograma</b>; passo 4 = aba <b>Projetos</b>; passo 5 = aba <b>Capacity Mensal</b>; <b>Feriados</b> = abas Calendario e Feriados.</p>` },
    { id: 'onde-fica', grupo: 'inicio', titulo: 'Onde fica cada coisa', html: `
      <ul>
        <li><b>Barra lateral:</b> o <b>passo a passo</b> numerado de 1 a 5; em <b>Apoio</b>, Feriados e Configurações e dados; em <b>Ajuda</b>, este Manual e o Histórico de alterações; no fim, <b>Arquivos</b> (importar planilha, backup) e <b>Tema</b>.</li>
        <li><b>Barra do topo:</b> onde você está, <b>Exportar Excel</b>, <b>Manual</b> e <b>Baixar para usar offline</b>.</li>
        <li><b>Em cada passo:</b> a trilha dos 5 passos no alto (com ✓ no que já está pronto) e, no fim da página, os botões para o passo anterior e o próximo.</li>
        <li>No celular, a barra lateral fica recolhida: toque no ícone de menu no topo.</li>
        <li><b>Digitando nos campos:</b> o valor vale quando você sai do campo (Tab, clique fora) ou aperta Enter. Datas: digite só os números (15032027 vira 15/03/2027) ou cole em qualquer formato comum (15/03/2027, 15.03.2027, 2027-03-15, 5/3/27). O ícone de calendário abre o seletor de datas. Números aceitam vírgula (2,5). Um valor que não é data ou número é recusado com aviso, e o campo volta ao valor anterior.</li>
      </ul>` },
    { id: 'primeiros-passos', grupo: 'inicio', titulo: 'Primeiros passos', html: `
      <ol>
        <li>Na primeira vez, o sistema abre vazio, só com os feriados, e a tela inicial pergunta como começar: <b>do zero</b>, com o <b>exemplo fictício</b> (equipe de 4 pessoas, 5 módulos e 7 projetos inventados) ou <b>importando a sua planilha</b>.</li>
        <li>O exemplo pode ser aberto ou apagado a qualquer momento em <a href="#/configuracoes">Configurações e dados</a>.</li>
        <li>Siga os passos: cadastre os módulos (1), preencha dias úteis e fim de vigência dos projetos (2), escolha as opções do cronograma (3), marque o que é reaproveitado (4) e veja a capacity (5).</li>
      </ol>` },

    /* ---------------- Passo a passo ---------------- */
    { id: 'modulos', grupo: 'passos', titulo: 'Passo 1 · Módulos e esforço', html: `
      <ul>
        <li>Cada linha é um <b>módulo</b>. Dentro dele ficam os <b>itens de especificação</b> com os dias úteis de cada um (ex.: "Construção" soma Configuração e Integrações).</li>
        <li><b>Dias úteis</b> do módulo = soma dos itens. <b>Peso</b> = dias do módulo ÷ total dos módulos considerados. É essa média que distribui os dias de cada projeto.</li>
        <li><b>Considerar</b> desligado tira o módulo do cálculo (de todos os projetos) sem apagá-lo. O peso dos demais é recalculado.</li>
        <li>As setas mudam a <b>ordem</b>: no cronograma, os módulos entram nessa sequência.</li>
        <li><b>+ Item</b> acrescenta um item ao módulo; <b>Novo módulo</b> cria outro. A lixeira exclui.</li>
        <li><b>Acompanhamento depois da entrega</b> (card no fim da tela): o fim de vigência é a entrega das especificações, mas a pessoa ainda acompanha o projeto por um tempo. Cadastre as fases (ex.: apoio a TI e dúvidas, testes de QA, publicação em produção, piloto) com a <b>duração</b>, em <b>dias úteis</b> ou até uma <b>data limite</b> (o app conta os dias úteis até ela), e a <b>dedicação</b>, a parte de uma pessoa que a fase ocupa (30% = 0,3 pessoa). As fases vêm uma depois da outra, a partir do dia útil seguinte ao fim de vigência. <b>Esforço</b> = dias × dedicação. Os dias e a dedicação daqui são o <b>padrão</b>: cada projeto tem o seu tempo no passo 2, no botão <i>Acompanhamento</i>. <i>Usar sugestão</i> cria quatro fases prontas para ajustar.</li>
      </ul>` },
    { id: 'projetos', grupo: 'passos', titulo: 'Passo 2 · Projetos e fim de vigência', html: `
      <ul>
        <li>Para cada projeto: <b>nome</b>, <b>dias úteis</b> (o total do projeto, coluna K da aba Tese) e <b>fim de vigência</b>.</li>
        <li>A coluna <b>Cronograma calculado</b> mostra na hora o início e o fim. Se os dias no cronograma passarem do total, é por causa do mínimo de 1 dia por módulo (veja o passo 3).</li>
        <li><b>Módulos</b> abre a lista de módulos daquele projeto: desmarque os que ele não usa. O peso dos restantes é recalculado só para ele.</li>
        <li>Projeto sem dias úteis ou sem fim de vigência fica fora do cronograma. Na alocação, ele usa as datas digitadas à mão (se houver).</li>
        <li>A cor do projeto é usada nos gráficos. Também dá para duplicar ou excluir.</li>
        <li><b>Acompanhamento</b>: as fases depois da entrega são criadas no passo 1, mas cada projeto tem o seu tempo. No botão <i>Acompanhamento</i> de cada projeto, escolha para cada fase o padrão, <b>dias úteis</b> ou uma <b>data limite</b>, e a <b>dedicação</b>. Dedicação vazia usa o padrão do passo 1 (em cinza). Se a data limite cair antes do início da fase, ela sai da conta e o app avisa. Também dá para desligar ou ligar fases só neste projeto, e <i>Voltar ao padrão</i> limpa os ajustes. O botão fica verde quando o projeto tem tempo próprio.</li>
      </ul>` },
    { id: 'cronograma', grupo: 'passos', titulo: 'Passo 3 · Cronograma', html: `
      <ul>
        <li>Duas opções no alto, que valem para todos os projetos:
          <ul><li><b>Considerar:</b> <i>Dias úteis + feriados</i> (pula fins de semana e feriados da lista; planilha "Sim"), <i>Só dias úteis</i> (pula só sábados e domingos; planilha "Não") ou <i>Dias corridos</i> (todos os dias contam).</li>
          <li><b>Módulo com menos de 1 dia:</b> <i>Conta 1 dia inteiro</i> (todo módulo tem pelo menos 1 dia e o projeto pode começar antes) ou <i>Divide o dia</i> (o módulo divide o dia com o vizinho e o projeto fica com os dias exatos).</li>  <li><b>Mínimo do módulo</b> (padrão: usar): os dias do projeto são divididos pela proporção dos módulos, mas nenhum módulo fica com menos dias que os informados no passo 1. Ex.: o módulo Produtos tem 20 dias; se a proporção der 18, vale 20; se der 20 ou mais, vale a conta. O fim de vigência não muda: o projeto passa a começar antes, e a coluna <b>Dias no cronograma</b> do resumo fica em destaque. Os passos 2 e 3 avisam quais projetos não couberam nos dias informados e mostram o replanejado (ex.: informado 30, replanejado para 40; Levantamento 4 → 6). Em <b>Só a proporção</b>, vale só a conta.</li>
      </ul></li>
        <li>Indicadores: projetos calculados, primeiro início, último fim e módulos com menos de 1 dia.</li>
        <li><b>Linha do tempo</b>: uma linha por projeto, com os módulos coloridos em sequência e ◆ no fim de vigência. Passe o mouse numa barra para ver as datas. Em <b>Escala</b> você escolhe como ver: <b>Caber na tela</b> (tudo de uma vez), <b>Trimestres</b>, <b>Meses</b> ou <b>Semanas</b>. Nas escalas mais abertas a linha do tempo rola para o lado e os nomes dos projetos ficam fixos à esquerda. A escolha fica salva neste navegador.</li>
        <li><b>Resumo por projeto</b> e <b>Módulos de cada projeto</b> (abra um projeto para ver % do módulo, dias exatos, dias úteis, início, fim e a observação).</li>
        <li><b>Imprimir</b> gera uma página limpa (ou PDF). <b>Excel</b> exporta tudo.</li>
        <li><b>Para a diretoria</b> (só no cronograma):
          <ul><li><b>Prazo do time de projetos:</b> por padrão, os <i>2 meses antes do fim de vigência</i> (o número de meses é ajustável). O início do prazo é o mesmo dia, N meses antes, ou o dia útil seguinte. Cada projeto pode ter a sua própria data em <i>Início dado pelo time</i>. Em <i>Prazo do time</i>, desmarque o projeto que não deve ter a faixa de prazo: ele sai da comparação, da linha do tempo e dos slides (fica "sem prazo").</li>
            <li><b>Planejado × prazo:</b> compara os dias úteis do cronograma com os dias úteis da janela do time. <i>Cabe</i> (com a folga) ou <i>N dias a mais</i>, que é quanto o trabalho precisa começar antes do início dado. Aparece no resumo, nos indicadores e como colchete em cima da linha do tempo (azul cabe, vermelho não cabe).</li>
            <li><b>Blocos:</b> crie quantos quiser, dê nome e escolha o bloco de cada projeto. A linha do tempo, o resumo e o PowerPoint agrupam os projetos por bloco, na ordem dos blocos; os sem bloco ficam no fim. Cada bloco pode ter a tag <i>Com reaproveitamento</i> ou <i>Sem reaproveitamento</i>, que aparece no resumo, na linha do tempo e nos slides para ajudar a justificar os prazos.</li>
            <li><b>Produtos e sistema:</b> quantidade de produtos do projeto e se eles usam <i>Só core</i> ou <i>Core + cotador</i>. Só aparecem no cronograma e nos slides.</li>
            <li><b>PowerPoint para a diretoria:</b> resumo com os números e a visão por bloco, linha do tempo por bloco, tabela comparativa e pontos de atenção. A linha do tempo cabe em um slide só (as linhas se ajustam à quantidade de projetos), com os anos em faixa e todos os meses. Em <i>Linha do tempo no PowerPoint</i>, escolha <i>2 slides</i> para dividir os projetos em dois slides mais detalhados (a quebra cai entre blocos sempre que possível). Com muitos projetos, a tabela se divide em mais slides. <i>Ver os slides</i> abre a mesma apresentação na tela Apresentação, para mostrar em tela cheia ou salvar em PDF.</li></ul></li>
      </ul>` },
    { id: 'alocacao', grupo: 'passos', titulo: 'Passo 4 · Esforço e pessoas', html: `
      <ul>
        <li>Uma linha por módulo de cada projeto, com <b>início</b> e <b>fim</b> (do cronograma), <b>dias do módulo</b>, <b>reaproveitado</b>, <b>esforço</b>, <b>dias úteis do período</b> e <b>pessoas</b>.</li>
        <li><b>Reaproveitado</b> (em %) é a parte do módulo que já existe em outro projeto. 40% reaproveitado = o módulo pede 60% do esforço. <b>Aplicar a todos</b> põe o mesmo percentual em todos os módulos do projeto.</li>
        <li>Com as datas do cronograma, cada módulo ocupa <b>1 pessoa</b> enquanto dura (menos, se tiver reaproveitamento), e os módulos de um projeto vêm um depois do outro.</li>
        <li>Quando o projeto não tem cronograma (sem fim de vigência), as datas ficam editáveis. Se o período digitado for mais longo que o esforço, o módulo ocupa menos de 1 pessoa.</li>
        <li><b>Horas de um dia de trabalho</b> (7:45): só serve para as demandas.</li>
        <li><b>Demandas do dia a dia</b> (sustentação etc.): período e horas por dia. 7:45 por dia = 1 pessoa; 2:00 por dia = 0,26 pessoa.</li>
      </ul>` },
    { id: 'capacity', grupo: 'passos', titulo: 'Passo 5 · Capacity mensal', html: `
      <ul>
        <li>Escolha o <b>primeiro mês</b>, o <b>período</b> (<i>Até o último projeto</i>, padrão, vai até o último mês com trabalho; ou <i>Quantidade fixa</i> de meses) e o <b>FTE atual</b> (a equipe de hoje). Para um mês diferente, mude direto na linha <b>FTE atual</b> da tabela (fica destacado); <b>Limpar ajustes por mês</b> desfaz.</li>
        <li><b>Disponibilidade da equipe</b> (%), <b>início do planejamento</b> (vazio = 1º dia do primeiro mês) e o que fazer com <b>projeto que começaria antes</b> dele: <b>recuperar com pessoas a mais</b> (padrão), apertar os módulos ou considerar já feito.</li>
        <li><b>Recuperação de atraso</b> (padrão): o cronograma e o fim de vigência não mudam. Os dias do cronograma que caíam antes do início do planejamento são o <b>atraso</b>; o esforço deles é refeito em paralelo, do início do planejamento até o fim de vigência. <b>Pessoas a mais = esforço atrasado ÷ dias que sobram</b>, arredondado para cima. Exemplo: 50 dias de atraso e 30 dias até o fim de vigência = 50 ÷ 30 = 1,67, ou seja, <b>2 pessoas a mais</b> (uma pelos 30 dias e outra por 20 dias), além da pessoa que segue o cronograma. A linha do tempo mostra, embaixo do projeto, os dias de atraso (cinza) e a recuperação (vermelho); o quadro <b>Recuperação de atraso</b> aparece nos passos 3 e 5, e a capacity soma a recuperação no FTE necessário, com uma linha separada na tabela.</li>
        <li>Indicadores: pessoas a mais no pico, pico de FTE necessário, maior FTE adicional, meses acima da equipe e média.</li>
        <li>Gráfico <b>Equipe atual × adicional</b> (verde-claro = equipe atual, verde = o necessário que a equipe cobre, vermelho = o que falta, linha = FTE necessário) ou <b>Por projeto</b> (quanto cada projeto e demanda pesa em cada mês, com a equipe atual marcada).</li>
        <li>A tabela mês a mês traz FTE necessário, atual e adicional (e, no modo Por projeto, uma linha por projeto).</li>
      </ul>` },
    { id: 'apresentacao', grupo: 'passos', titulo: 'Apresentação para a liderança', html: `
      <ul>
        <li>Menu <b>Apresentação</b> (ou o botão no passo 5): três slides montados com os dados preenchidos, para mostrar à liderança quantas pessoas a mais o planejamento pede e por quê.</li>
        <li><b>Slide 1, a necessidade:</b> pessoas a mais no pico, pico de FTE, meses acima da equipe e o trabalho sem cobertura (pessoa-dias que passam da equipe atual), além de onde vem o esforço: módulos, recuperação de atraso, acompanhamento depois da entrega e demandas.</li>
        <li><b>Slide 2, mês a mês:</b> o FTE necessário contra a equipe atual e quem pesa no mês de pico.</li>
        <li><b>Slide 3, impactos e proposta:</b> atrasos a recuperar, prazos que não cabem, trabalho depois da entrega, o que acontece se nada mudar, o pedido de reforço e os próximos passos.</li>
        <li><b>Apresentar</b> abre em tela cheia (setas ou clique para passar, Esc para sair). <b>PowerPoint</b> baixa um .pptx com formas editáveis. <b>PDF / imprimir</b> sai um slide por página. Nada é inventado: o que não foi preenchido não aparece.</li>
      </ul>` },
    { id: 'feriados', grupo: 'passos', titulo: 'Feriados', html: `
      <ul>
        <li>A lista começa com os feriados nacionais e de São Paulo deste ano e dos dois próximos. Adicione uma data com nome, tire uma data ou <b>Tirar todos</b>.</li>
        <li><b>Gerar feriados de São Paulo</b> soma os feriados nacionais, do estado e da cidade de um intervalo de anos, com Carnaval, Sexta-feira Santa e Corpus Christi calculados pela Páscoa.</li>
        <li>A <b>conferência</b> compara a lista com esse calendário calculado e avisa o que falta ou não bate (ex.: datas móveis copiadas de outro ano). <b>Trocar pela lista calculada</b> corrige os anos com diferença.</li>
        <li>Feriado em sábado ou domingo não muda nada no cálculo (aparece apagado).</li>
      </ul>` },

    /* ---------------- Cálculo ---------------- */
    { id: 'calc-peso', grupo: 'calculo', titulo: 'Peso dos módulos e dias de cada módulo', html: `
      <ul>
        <li><b>Peso do módulo</b> = dias do módulo ÷ soma dos dias dos módulos considerados. Ex.: Construção 15 ÷ 40 = 37,5%.</li>
        <li><b>Dias exatos</b> = dias do projeto × peso. Ex.: Aplicativo de vendas 80 × 37,6% = 30,1.</li>
        <li><b>Dias úteis</b> usam arredondamento acumulado, como a planilha: <i>I</i> = ARRED(dias × soma dos pesos antes do módulo), <i>J</i> = ARRED(dias × soma dos pesos até ele); dias úteis = <i>J − I</i>. Assim a soma fecha no total do projeto.</li>
        <li>Se <i>J − I</i> der menos de 1: em <i>Conta 1 dia inteiro</i> o módulo fica com 1 dia (o projeto ganha dias e começa antes); em <i>Divide o dia</i> ele fica com 0 e divide o dia com o módulo vizinho. A coluna Observação avisa.</li>
      </ul>` },
    { id: 'calc-datas', grupo: 'calculo', titulo: 'Datas do cronograma (de trás para frente)', html: `
      <ul>
        <li><b>Fim (dia útil)</b> = o fim de vigência, ou o dia útil anterior se ele cair em fim de semana ou feriado (DIATRABALHO.INTL(fim + 1; −1)).</li>
        <li><b>Fim do módulo</b> = o fim (dia útil) menos os dias úteis de todos os módulos que vêm depois dele. <b>Início</b> = o fim do módulo menos (dias úteis − 1).</li>
        <li>Módulo com 0 dia (Divide o dia) fica no mesmo dia do módulo seguinte.</li>
        <li><b>Início do projeto</b> = o fim (dia útil) menos (dias no cronograma − 1).</li>
        <li>As datas do cronograma foram conferidas com a planilha recalculada nas quatro combinações de opções, sem nenhuma diferença.</li>
      </ul>` },
    { id: 'calc-fte', grupo: 'calculo', titulo: 'Esforço, reaproveitamento e pessoas', html: `
      <ul>
        <li><b>Esforço</b> do módulo (pessoa-dias) = dias <b>exatos</b> do módulo no projeto × (100% − reaproveitado). Ex.: 10 dias com 40% reaproveitado = 6 pessoa-dias. O "mínimo de 1 dia" do cronograma só arruma a agenda: um módulo de 0,3 dia continua com 0,3 pessoa-dia de trabalho, e o esforço do projeto fecha nos dias informados.</li>
        <li><b>Dias úteis do período</b> = dias de trabalho entre início e fim, contando os dois, pela mesma opção do cronograma (dias úteis, feriados ou corridos).</li>
        <li><b>Pessoas</b> = esforço ÷ dias úteis do período. Ex.: 6 pessoa-dias em 10 dias úteis = 0,6 pessoa.</li>
        <li><b>Demandas</b>: pessoas = horas por dia ÷ horas de um dia de trabalho (7:45), × (100% − reaproveitado).</li>
        <li><b>Premissa do cronograma:</b> cada módulo é feito por 1 pessoa, um depois do outro, terminando no fim de vigência. Por isso um projeto de 120 dias começa cerca de 6 meses antes do fim.</li>
        <li><b>Projeto que começaria antes do início do planejamento</b>: com <i>Recuperar com pessoas a mais</i> (padrão), os módulos seguem as datas do cronograma a partir do início do planejamento; o esforço que caía antes vira a linha <b>Recuperação do atraso</b>, de pessoas = esforço atrasado ÷ dias úteis do início do planejamento até o fim de vigência. Ex.: 50 pessoa-dias atrasados em 30 dias = 1,67 FTE, ou 2 pessoas a mais (uma por 30 dias e outra por 20). Com <i>Apertar os módulos</i>, os módulos ficam na mesma ordem e proporção entre o início do planejamento e o fim de vigência, e cada um pede mais pessoas. Ex.: 20 dias de trabalho em 10 dias úteis = 2 pessoas. Com <i>Considerar já feito</i>, o trabalho de antes sai da conta.</li>
        <li>Por que mudou na versão 1.1: a planilha multiplicava <i>horas por dia × dias do período</i> em cada módulo. Quando os módulos de um projeto tinham o mesmo período (o projeto inteiro), cada um contava como uma pessoa o tempo todo. Um projeto com 14 módulos pedia 12 pessoas. Agora o esforço vem dos dias da Tese e não cresce com o tamanho do período.</li>
      </ul>` },
    { id: 'calc-capacity', grupo: 'calculo', titulo: 'Capacity mensal', html: `
      <ul>
        <li>Cada linha (módulo ou demanda) ocupa as suas <b>pessoas</b> em cada dia útil do período. No mês, ela pesa: pessoas × dias úteis dela dentro do mês ÷ dias úteis do mês.</li>
        <li>Ex.: um módulo de 1 pessoa que dura 10 dos 21 dias úteis de março pesa 0,48 FTE em março.</li>
        <li><b>Disponibilidade da equipe</b> (padrão 100%): o necessário é dividido por ela. Com 80%, 4 pessoas de trabalho pedem 5 pessoas na equipe, porque ninguém fica 100% do tempo nos projetos (férias, reuniões).</li>
        <li><b>Pessoas a mais no pico</b> = o maior FTE adicional arredondado para cima, porque não se contrata meia pessoa.</li>
        <li>Um aviso mostra o esforço que não aparece no gráfico: antes do primeiro mês, depois do último, projeto sem datas ou que termina antes do planejamento.</li>
        <li><b>FTE necessário</b> do mês = soma de todas as linhas (projetos e demandas).</li>
        <li><b>FTE adicional</b> = FTE necessário − FTE atual, nunca menor que zero.</li>
      </ul>` },

    /* ---------------- Ferramenta ---------------- */
    { id: 'importar', grupo: 'ferramenta', titulo: 'Importar a planilha Capacity Planning', html: `
      <ul>
        <li><b>Arquivos › Importar planilha (.xlsx)</b> (ou em Configurações e dados). O arquivo é lido no navegador: nada é enviado para a internet.</li>
        <li>Lê: aba <b>Tese</b> (itens, módulos pelas fórmulas da coluna F e projetos), <b>Cronograma</b> (opções e fins de vigência), <b>Projetos</b> (reaproveitamento, datas digitadas e demandas), <b>Calendario</b> (feriados) e <b>Capacity Mensal</b> (meses e FTE atual).</li>
        <li>Antes de trocar os dados, mostra um resumo e os avisos (ex.: projeto que não tem bloco na aba Projetos).</li>
        <li>Na aba Projetos, cada bloco é ligado ao projeto pelo nome, mesmo que a fórmula do bloco aponte para outra linha da Tese.</li>
        <li>Na planilha, o reaproveitamento multiplica o esforço (0,4 = o módulo pesa 40%). Na importação ele vira a parte reaproveitada (0,4 → 60% reaproveitado). As horas por dia dos módulos não são usadas; as das demandas, sim.</li>
      </ul>` },
    { id: 'excel', grupo: 'ferramenta', titulo: 'Exportar para o Excel', html: `
      <ul>
        <li>Botão <b>Exportar Excel</b> no topo (e nos passos 3, 4 e 5): um .xlsx com as abas <b>Tese</b>, <b>Cronograma</b>, <b>Projetos</b>, <b>Capacity Mensal</b> e <b>Feriados</b>, com os valores calculados, datas no formato brasileiro, cabeçalho congelado e filtro.</li>
        <li>O arquivo é gerado no navegador, sem internet.</li>
      </ul>` },
    { id: 'dados', grupo: 'ferramenta', titulo: 'Onde ficam os dados, backup e uso offline', html: `
      <ul>
        <li>Tudo fica salvo <b>neste navegador, neste computador</b>, a cada alteração. Nada vai para a internet.</li>
        <li><b>Exportar backup</b> baixa um .json com tudo; <b>Importar backup</b> carrega esse arquivo (substitui os dados atuais). Use para levar os dados para outra máquina.</li>
        <li><b>Baixar para usar offline</b> (no topo do site) baixa o sistema inteiro num só arquivo HTML: abre com dois cliques, sem internet. Os dados de cada navegador são separados: leve-os pelo backup.</li>
        <li><b>Carregar o exemplo fictício</b> troca os dados pelo exemplo; <b>Começar do zero</b> limpa tudo, menos os feriados.</li>
      </ul>` },
    { id: 'ajuda', grupo: 'ferramenta', titulo: 'Manual, histórico, tema e impressão', html: `
      <ul>
        <li>Este <b>Manual</b> tem busca. Os assuntos que mudaram na versão atual ganham o selo <b>Novo nesta versão</b>, e o menu Manual mostra um aviso até você abrir.</li>
        <li>O <a href="#/manual/historico">Histórico de alterações</a> lista o que mudou em cada versão, com link para o trecho do Manual. O mesmo conteúdo está no arquivo CHANGELOG.md do repositório.</li>
        <li><b>Tema</b> claro ou escuro no fim da barra lateral. <b>Imprimir</b> (cronograma e capacity) esconde menus e botões.</li>
        <li>Passe o mouse sobre botões e barras dos gráficos para ver as dicas.</li>
      </ul>` },
  ];

  /* ----- Histórico de alterações (mais recente primeiro) -----
     tipo: novo | melhoria | correcao. secao: id da seção do Manual (opcional). */
  const HISTORICO = [
    { versao: '1.12.7', data: '2026-12-29', titulo: 'Texto da tag centralizado', itens: [
      { tipo: 'correcao', secao: 'cronograma', texto: 'O texto da tag de reaproveitamento ficava colado na borda de baixo da forma no PowerPoint; agora fica centralizado (na tela também).' },
    ] },
    { versao: '1.12.6', data: '2026-12-29', titulo: 'Tag de reaproveitamento ajustada', itens: [
      { tipo: 'correcao', secao: 'cronograma', texto: 'A tag de reaproveitamento ficava por cima do nome do bloco. Agora ela fica numa posição fixa: no começo da linha do tempo, tanto na tela quanto no PowerPoint, e o texto não quebra.' },
      { tipo: 'correcao', secao: 'cronograma', texto: 'O quadro "Para a diretoria" cabe na tela: a escolha de reaproveitamento mostra o texto inteiro e a tabela não passa da borda.' },
    ] },
    { versao: '1.12.5', data: '2026-12-29', titulo: 'Tag de reaproveitamento nos blocos', itens: [
      { tipo: 'novo', secao: 'cronograma', texto: 'Cada bloco pode ter a tag "Com reaproveitamento" ou "Sem reaproveitamento". Ela aparece no resumo, na linha do tempo e no PowerPoint (na faixa do bloco e na tabela por bloco), para ajudar a justificar os prazos.' },
    ] },
    { versao: '1.12.4', data: '2026-12-29', titulo: 'Linha do tempo em 1 ou 2 slides', itens: [
      { tipo: 'novo', secao: 'cronograma', texto: 'Opção "Linha do tempo no PowerPoint": 1 slide (padrão) ou 2 slides, com os projetos divididos e as linhas maiores. A quebra cai entre blocos sempre que possível, e as duas partes usam a mesma escala de datas.' },
    ] },
    { versao: '1.12.3', data: '2026-12-29', titulo: 'Linha do tempo do PowerPoint mais larga', itens: [
      { tipo: 'melhoria', secao: 'cronograma', texto: 'As colunas de projeto, produtos e sistema ficam do tamanho do maior nome, e a linha do tempo ganha o espaço que sobra.' },
      { tipo: 'correcao', secao: 'cronograma', texto: 'A legenda mostra todos os itens (prazo, fim de vigência, todos os módulos e as fases depois da entrega), quebrando linha quando precisa.' },
    ] },
    { versao: '1.12.2', data: '2026-12-29', titulo: 'Prazo do time por projeto', itens: [
      { tipo: 'novo', secao: 'cronograma', texto: 'Em "Para a diretoria", cada projeto tem a opção Prazo do time (Sim/Não): quem fica sem prazo não ganha a faixa nem entra na comparação com o planejado.' },
      { tipo: 'correcao', secao: 'cronograma', texto: 'Com muitos blocos, a lista de blocos saía da tela à direita; agora quebra para a linha de baixo.' },
    ] },
    { versao: '1.12.1', data: '2026-12-29', titulo: 'Linha do tempo do PowerPoint em um slide', itens: [
      { tipo: 'melhoria', secao: 'cronograma', texto: 'No PowerPoint para a diretoria, a linha do tempo cabe sempre em um slide só, qualquer que seja a quantidade de projetos.' },
      { tipo: 'melhoria', secao: 'cronograma', texto: 'Os anos aparecem em faixas destacadas e todos os meses aparecem embaixo (com muitos meses, só a inicial).' },
      { tipo: 'melhoria', secao: 'cronograma', texto: 'A faixa do prazo do time de projetos ficou mais grossa e a coluna de prazo da linha do tempo saiu.' },
    ] },
    { versao: '1.12', data: '2026-12-29', titulo: 'Cronograma para a diretoria', itens: [
      { tipo: 'novo', secao: 'cronograma', texto: 'Prazo do time de projetos: por padrão 2 meses antes do fim de vigência (ajustável) ou a data de cada projeto. O cronograma compara o tempo planejado com esse prazo, no resumo, nos indicadores e na linha do tempo.' },
      { tipo: 'novo', secao: 'cronograma', texto: 'Blocos definidos por você: os projetos aparecem agrupados em linhas na linha do tempo, no resumo e nos slides.' },
      { tipo: 'novo', secao: 'cronograma', texto: 'Quantidade de produtos e sistema de cada projeto (só core ou core + cotador), só no cronograma.' },
      { tipo: 'novo', secao: 'apresentacao', texto: 'PowerPoint completo do cronograma para a diretoria: resumo, linha do tempo por bloco, comparativo com o prazo e pontos de atenção. Também dá para ver e apresentar na tela Apresentação.' },
      { tipo: 'correcao', secao: 'apresentacao', texto: 'O PowerPoint da apresentação para a liderança tinha uma cor do tema sem valor; agora o arquivo sai com o tema completo.' },
    ] },
    { versao: '1.11', data: '2026-12-22', titulo: 'Apresentação para a liderança', itens: [
      { tipo: 'novo', secao: 'apresentacao', texto: 'Nova tela Apresentação (no menu e no passo 5): três slides com os principais números e impactos, para defender a contratação de pessoas. Dá para apresentar em tela cheia, baixar em PowerPoint editável ou salvar em PDF.' },
    ] },
    { versao: '1.10', data: '2026-12-22', titulo: 'Capacity até o último projeto', itens: [
      { tipo: 'correcao', secao: 'capacity', texto: 'A capacity mensal parava na quantidade de meses escolhida (ex.: dez/2028) mesmo com projeto indo até 2029. Agora o período padrão é "Até o último projeto": vai do primeiro mês até o último mês com trabalho, contando recuperação, acompanhamento e demandas. "Quantidade fixa" continua como opção.' },
    ] },
    { versao: '1.9', data: '2026-12-16', titulo: 'Acompanhamento por dias úteis ou data limite', itens: [
      { tipo: 'novo', secao: 'modulos', texto: 'Cada fase de acompanhamento pode durar um número de dias úteis ou ir até uma data limite; com a data, o app conta os dias úteis desde o fim da fase anterior. Vale no padrão do passo 1 e no botão Acompanhamento de cada projeto.' },
      { tipo: 'melhoria', secao: 'projetos', texto: 'O botão Acompanhamento mostra até quando vai o acompanhamento do projeto e fica amarelo quando uma data limite cai antes do início da fase (a fase sai da conta e os passos 2 e 3 avisam).' },
    ] },
    { versao: '1.8', data: '2026-12-16', titulo: 'Acompanhamento com o tempo de cada projeto', itens: [
      { tipo: 'melhoria', secao: 'projetos', texto: 'As fases de acompanhamento são criadas uma vez, no passo 1, e cada projeto tem os seus dias e a sua dedicação: botão Acompanhamento no passo 2. Campo vazio usa o padrão do passo 1; dá para ligar ou desligar fases por projeto e voltar ao padrão.' },
    ] },
    { versao: '1.7', data: '2026-12-16', titulo: 'Acompanhamento depois da entrega', itens: [
      { tipo: 'novo', secao: 'modulos', texto: 'Fases de acompanhamento depois da entrega, configuráveis como os módulos: nome, dias úteis e dedicação (% de uma pessoa). Ex.: apoio a TI e dúvidas, testes de QA, publicação em produção e piloto. Há uma sugestão pronta para começar.' },
      { tipo: 'novo', secao: 'cronograma', texto: 'O fim de vigência é a entrega das especificações: as fases de acompanhamento vêm uma depois da outra, a partir do dia útil seguinte, e aparecem listradas na linha do tempo. O resumo mostra até quando vai o acompanhamento.' },
      { tipo: 'novo', secao: 'capacity', texto: 'O acompanhamento entra no esforço (dias × dedicação), na capacity (com linha própria na tabela) e no Excel. Cada projeto pode desligar fases em Módulos, no passo 2.' },
    ] },
    { versao: '1.6', data: '2026-12-16', titulo: 'Mínimo de dias por módulo no cronograma', itens: [
      { tipo: 'novo', secao: 'cronograma', texto: 'Cada módulo usa no mínimo os dias informados no passo 1. Se a proporção do projeto der menos (ex.: 18 num módulo de 20), vale o mínimo (20); se der 20 ou mais, vale a conta. O cronograma é refeito pelos módulos e encaixado até o fim de vigência, começando antes quando precisa. Os passos 2 e 3 apontam os projetos que não couberam e mostram o replanejado.' },
      { tipo: 'melhoria', secao: 'cronograma', texto: 'Nova opção "Mínimo do módulo" (Usar os dias do módulo, padrão, ou Só a proporção), coluna "Mínimo do módulo" no detalhe e indicador "Módulos no mínimo".' },
    ] },
    { versao: '1.5', data: '2026-12-16', titulo: 'Recuperação de atraso', itens: [
      { tipo: 'novo', secao: 'capacity', texto: 'Projeto que começaria antes do início do planejamento ganha a recuperação de atraso: o cronograma segue igual e o esforço dos dias atrasados é refeito por pessoas a mais até o fim de vigência (ex.: 50 dias de atraso em 30 dias = 2 pessoas a mais, uma por 30 dias e outra por 20).' },
      { tipo: 'novo', secao: 'cronograma', texto: 'A linha do tempo mostra a recuperação numa linha separada embaixo do projeto: dias de atraso em cinza e pessoas a mais em vermelho. Quadro "Recuperação de atraso" nos passos 3 e 5 e linha própria na tabela da capacity.' },
      { tipo: 'melhoria', secao: 'capacity', texto: 'Recuperar com pessoas a mais passa a ser o padrão. Apertar os módulos e considerar já feito continuam como opção.' },
    ] },
    { versao: '1.4', data: '2026-12-15', titulo: 'Linha do tempo com escala e botões no fim das listas', itens: [
      { tipo: 'melhoria', secao: 'cronograma', texto: 'Linha do tempo com escala à escolha: Caber na tela, Trimestres, Meses (padrão) ou Semanas. Os meses não ficam mais espremidos: a linha rola para o lado, com os nomes dos projetos fixos.' },
      { tipo: 'melhoria', secao: 'onde-fica', texto: 'Módulos, Projetos e Demandas têm o botão de adicionar também no fim da lista, para não precisar subir a tela a cada item novo.' },
    ] },
    { versao: '1.3', data: '2026-12-15', titulo: 'Campos mais fáceis de digitar e colar', itens: [
      { tipo: 'correcao', secao: 'onde-fica', texto: 'Campos de data aceitam digitar e colar: dd/mm/aaaa com as barras automáticas, e também 15.03.2027, 2027-03-15, 5/3/27 ou 15032027. O calendário continua no ícone ao lado.' },
      { tipo: 'correcao', secao: 'onde-fica', texto: 'A tela não se redesenha mais no meio da digitação. Tab e clique logo depois de editar levam ao campo ou botão certo.' },
      { tipo: 'melhoria', secao: 'onde-fica', texto: 'Números aceitam vírgula e o símbolo %. Valor inválido é recusado com aviso, sem apagar o que estava no campo.' },
    ] },
    { versao: '1.2', data: '2026-12-15', titulo: 'Revisão do cálculo de FTE', itens: [
      { tipo: 'correcao', secao: 'calc-fte', texto: 'Projeto que começaria antes do início do planejamento deixava parte do trabalho fora da conta. Agora os módulos são apertados até o fim de vigência e pedem mais pessoas (ou, se preferir, o trabalho de antes conta como já feito).' },
      { tipo: 'correcao', secao: 'calc-fte', texto: 'O esforço usa os dias exatos de cada módulo. O "mínimo de 1 dia" do cronograma não cria mais trabalho, e o esforço do projeto fecha nos dias informados.' },
      { tipo: 'novo', secao: 'calc-capacity', texto: 'Disponibilidade da equipe (%) para descontar férias, reuniões e afins.' },
      { tipo: 'novo', secao: 'capacity', texto: 'Indicador de pessoas a mais no pico (arredondado para cima) e aviso do esforço que não aparece no gráfico.' },
      { tipo: 'melhoria', secao: 'cronograma', texto: 'O cronograma avisa quais projetos começariam antes do início do planejamento.' },
    ] },
    { versao: '1.1', data: '2026-12-15', titulo: 'FTE pelo esforço dos módulos e exemplo fictício', itens: [
      { tipo: 'correcao', secao: 'calc-fte', texto: 'O FTE passa a sair do esforço de cada módulo (os dias da Tese), e não de horas por dia × período. Módulos com o mesmo período deixam de contar, cada um, como uma pessoa o tempo todo.' },
      { tipo: 'correcao', secao: 'calc-capacity', texto: 'A capacity mensal distribui as pessoas pelos dias úteis de cada mês (antes, pelos dias corridos e por uma carga fixa de 22 dias).' },
      { tipo: 'melhoria', secao: 'alocacao', texto: 'Passo 4 virou "Esforço e pessoas": dias do módulo, % reaproveitado, esforço em pessoa-dias e pessoas por módulo. Saíram horas por dia dos módulos, dias no mês e ponderação.' },
      { tipo: 'melhoria', secao: 'calc-fte', texto: 'Reaproveitamento agora é a parte reaproveitada, em %: 40% reaproveitado = o módulo pede 60% do esforço.' },
      { tipo: 'novo', secao: 'primeiros-passos', texto: 'O sistema abre vazio e pergunta como começar: do zero, com um exemplo fictício ou importando a planilha. Os dados da planilha original saíram do sistema.' },
    ] },
    { versao: '1.0', data: '2026-12-15', titulo: 'Primeira versão: a planilha de capacity como sistema guiado', itens: [
      { tipo: 'novo', secao: 'modulos', texto: 'Passo 1, Módulos: módulos com itens de especificação e dias úteis, peso de cada módulo, ordem e opção de tirar do cálculo.' },
      { tipo: 'novo', secao: 'projetos', texto: 'Passo 2, Projetos: dias úteis, fim de vigência, módulos por projeto e prévia do cronograma na própria linha.' },
      { tipo: 'novo', secao: 'cronograma', texto: 'Passo 3, Cronograma: cálculo do fim de vigência para trás, opções de dias úteis/feriados/dias corridos e de módulo com menos de 1 dia, linha do tempo e detalhe por módulo.' },
      { tipo: 'novo', secao: 'alocacao', texto: 'Passo 4, Alocação: horas por dia, reaproveitamento, dias úteis, FTE e ponderação por módulo, com demandas do dia a dia.' },
      { tipo: 'novo', secao: 'capacity', texto: 'Passo 5, Capacity mensal: FTE necessário, atual e adicional por mês, gráfico da equipe ou por projeto e FTE atual ajustável por mês.' },
      { tipo: 'novo', secao: 'feriados', texto: 'Feriados editáveis, gerador de feriados de São Paulo e conferência da lista.' },
      { tipo: 'novo', secao: 'importar', texto: 'Importação da planilha Capacity Planning (.xlsx).' },
      { tipo: 'novo', secao: 'excel', texto: 'Exportação para Excel com as abas da planilha.' },
      { tipo: 'novo', secao: 'calc-datas', texto: 'Cronograma conferido contra a planilha recalculada nas quatro combinações de opções, sem nenhuma diferença.' },
      { tipo: 'novo', secao: 'dados', texto: 'Dados salvos no navegador, backup, tema claro e escuro e versão em arquivo único para usar offline.' },
    ] },
  ];

  const ATUAL = HISTORICO[0];
  const NOVAS = [...new Set(ATUAL.itens.map(x => x.secao).filter(Boolean))];
  const VISTO_KEY = 'capacity-planning:manual-visto';
  const novId = ATUAL.versao + ' ' + ATUAL.data;
  const viu = () => { try { return localStorage.getItem(VISTO_KEY) === novId; } catch (e) { return true; } };
  const marcarVisto = () => { try { localStorage.setItem(VISTO_KEY, novId); } catch (e) { /* sem armazenamento */ } };
  const TIPO = { novo: ['Novo', 'badge-success'], melhoria: ['Melhoria', 'badge-info'], correcao: ['Correção', 'badge-warning'] };
  const br = iso => iso.split('-').reverse().join('/');
  const titulo = id => (SECOES.find(s => s.id === id) || {}).titulo;

  function render(sub, q) {
    if (typeof UI === 'undefined') return '';
    const { esc, icon } = UI;
    const tabs = `<div class="tabs mb-4"><a class="tab ${sub !== 'historico' ? 'on' : ''}" href="#/manual">${icon('book')}Manual</a><a class="tab ${sub === 'historico' ? 'on' : ''}" href="#/manual/historico">${icon('history')}Histórico de alterações</a></div>`;
    const head = `<div class="ds-page-head"><div><div class="eyebrow">Ajuda · versão ${ATUAL.versao} de ${br(ATUAL.data)}</div><h1>${sub === 'historico' ? 'Histórico de alterações' : 'Manual'}</h1><p>${sub === 'historico' ? 'Tudo o que mudou, versão por versão, do mais recente para o mais antigo.' : 'Como usar cada passo e como cada número é calculado.'}</p></div></div>`;
    if (sub === 'historico') {
      return head + tabs + `<div class="col gap-3">${HISTORICO.map(v => `<div class="card card-pad"><div class="row gap-2 row-wrap"><span class="badge badge-tone" style="--c:var(--green)">v${v.versao}</span><b>${br(v.data)}</b><span class="muted">${esc(v.titulo)}</span></div>
        <ul class="hist">${v.itens.map(x => `<li><span class="badge ${TIPO[x.tipo][1]}">${TIPO[x.tipo][0]}</span><span>${esc(x.texto)}${x.secao ? ` <a href="#/manual?secao=${x.secao}">${esc(titulo(x.secao))}</a>` : ''}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
    }
    const indice = GRUPOS.map(g => `<div class="man-g"><b>${esc(g.nome)}</b>${SECOES.filter(s => s.grupo === g.id).map(s => `<a href="#/manual?secao=${s.id}" data-sec="${s.id}">${esc(s.titulo)}${NOVAS.includes(s.id) ? ' <span class="dot-new"></span>' : ''}</a>`).join('')}</div>`).join('');
    const corpo = GRUPOS.map(g => `<h2 class="sec-t">${esc(g.nome)}</h2>${SECOES.filter(s => s.grupo === g.id).map(s => `<details class="card man-s" id="sec-${s.id}" data-sid="${s.id}" ${q && q.get('secao') === s.id ? 'open' : ''}><summary><b>${esc(s.titulo)}</b>${NOVAS.includes(s.id) ? '<span class="badge badge-success">Novo nesta versão</span>' : ''}${icon('chevronDown', 'chev')}</summary><div class="man-b">${s.html}</div></details>`).join('')}`).join('');
    return head + tabs + `<div class="man-layout"><aside class="card card-pad man-idx"><div class="input-group">${icon('search')}<input class="input" id="man-busca" placeholder="Buscar no manual" aria-label="Buscar no manual"></div>
      <div class="row gap-1 mt-2"><button class="btn btn-sm btn-ghost" id="man-abrir">Abrir tudo</button><button class="btn btn-sm btn-ghost" id="man-fechar">Fechar tudo</button></div>${indice}</aside>
      <div class="man-body">${corpo}<p class="muted mt-3" id="man-vazio" hidden>Nada encontrado.</p></div></div>`;
  }

  function depoisDeDesenhar(sub, q) {
    if (sub === 'historico') return;
    const sec = q && q.get('secao');
    if (sec) { const el = document.getElementById('sec-' + sec); if (el) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 40); }
    const all = () => document.querySelectorAll('.man-s');
    const busca = document.getElementById('man-busca');
    if (!busca) return;
    const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    busca.oninput = () => {
      const t = norm(busca.value.trim());
      let n = 0;
      all().forEach(d => { const hit = !t || norm(d.textContent).includes(t); d.hidden = !hit; if (hit) n++; d.open = !!t && hit; });
      document.querySelectorAll('.man-body .sec-t').forEach(h => { let el = h.nextElementSibling, vis = false; while (el && !el.classList.contains('sec-t')) { if (!el.hidden && el.classList.contains('man-s')) vis = true; el = el.nextElementSibling; } h.hidden = !vis; });
      document.getElementById('man-vazio').hidden = n > 0;
    };
    document.getElementById('man-abrir').onclick = () => all().forEach(d => { d.open = true; });
    document.getElementById('man-fechar').onclick = () => all().forEach(d => { d.open = false; });
    document.querySelectorAll('.man-idx a[data-sec]').forEach(a => a.addEventListener('click', e => {
      const el = document.getElementById('sec-' + a.dataset.sec);
      if (el) { e.preventDefault(); el.open = true; el.scrollIntoView({ block: 'start', behavior: 'smooth' }); history.replaceState(null, '', '#/manual?secao=' + a.dataset.sec); }
    }));
  }

  window.Manual = { GRUPOS, SECOES, HISTORICO, ATUAL, NOVAS, viu, marcarVisto, temNovidade: () => !viu(), render, depoisDeDesenhar };
})();
