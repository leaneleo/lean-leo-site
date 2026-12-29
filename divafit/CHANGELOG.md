## 2026-12-19 · Financeiro · A aba Mês mostra os nomes na ordem de registro das aulas.

## 2026-12-18 · Financeiro como tela inicial, aba Mês e limpeza do Controle

- Login guardado no aparelho por até 30 dias sem uso (localStorage). Sair apaga na hora. Abas do navegador compartilham a mesma sessão.
- A atualização automática (60 s) não redesenha mais a tela se nada mudou, mantém a posição da rolagem e não roda no Financeiro. Era isso que jogava a tela para o topo.
- Enquanto o perfil carrega aparece "Carregando…" em vez da tela anterior.
- Administradores (Leandro e Leonardo) abrem direto no Financeiro. A Elisângela continua na Visão geral.
- Nova aba "Mês" (Leandro e Leonardo): calendário do mês com o nome curto de cada aluno no dia da aula. Toque no dia abre o Registro diário.
- Registro diário do Leonardo vai de segunda a sábado.
- Painel pessoal: saíram os números e a rosca de veículo (combustível, manutenção, IPVA). No Leandro entrou "Investimentos": renda fixa x renda variável (classificação pelo nome do investimento).
- Controle: só aparece o que foi lançado (sem linhas vazias de Smart, C6, Nubank, presets e mensais de meses anteriores). Saíram "Outras entradas" e "A conferir · fora do total pessoal" no Leandro. O Leonardo mantém "Outras entradas" (salário e Casa Vila Sul).
- Cartão de crédito: o lançamento pede só banco (C6 ou Nubank), valor e tipo.
- finance-painel-ui.js foi reformatado (prettier) para ficar legível; sem mudança de comportamento além das acima.

## 2026-12-13 · Vigência do segundo personal

Alunos e valores exibe a data da agenda e usa essa data como sugestão ao reajustar. A dupla conserva tarifa própria.

## 2026-12-13 · Competência corrente e ajustes financeiros

Recorrências limitadas ao mês iniciado, painel da empresa, referências de pagamento, custos na fatura, datas de início, avisos de reajuste e confirmação de cópia.

## 2026-12-13 · Painéis financeiros

Visões mensal e anual, gastos do veículo, composição da renda familiar e contas da casa. Incluídos o DAS no CNPJ e uma única linha de datas por fechamento.

## 2026-12-13 · Fechamento de serviços

O texto para copiar inclui os dias das aulas de serviço com datas confirmadas.

## 2026-12-12 · Dias de treino nos rascunhos

Fechamentos dos dois professores incluem as datas confirmadas em ordem. Incluída conferência das datas importadas e da permuta, sem ativar envio.

## 2026-12-12 · Revisão do histórico mensal

Filtro por competência e detalhamento por dias, com cópias separadas do faturamento.

## 2026-12-12 · Separação dos teclados

Restringidos ao Leonardo os estilos de seleção, legenda de preço e disposição compacta. Conferência do teclado consolidado registrada na documentação.

## 2026-12-12 · Validação do financeiro

Teste de gravação isolada, permissões e concorrência. Calculadora com valores mais legíveis e duas colunas em telas estreitas.

## 2026-12-12 · Aula conjunta

Tarifa de dupla separada do valor individual e atribuída uma só vez ao responsável.

## 2026-12-12 · Tarifas do segundo personal

Valor individual no teclado e referência de permuta separada do faturamento. Histórico preservado.

## 2026-12-12 · Lista ativa do segundo personal

Nomes curtos no teclado, permuta sem faturamento e rascunho da dupla com destinatário único.

## 2026-12-12 · Calculadora do Leonardo

Cadastro individual na carga de teste e exibição de nomes com tarifa pendente na calculadora e em Alunos e valores.

## 2026-12-12 · Segundo controle pessoal e família em prévia

Conferência mensal de aulas, custos independentes por titular e totais da casa separados da empresa.

## 2026-12-12 · Custos da empresa em prévia

Pagamentos da equipe, despesas do cartão, conferência de referências do Excel e separação do CPF.

## 2026-12-12 · Financeiro pessoal em prévia

Controle mensal, indicadores anuais, posição de investimentos, permuta e avanço após registro. Carga privada pendente de homologação. Ver docs/FINANCEIRO-LEANDRO-PREVIA.md.

# Histórico DivaFit

## Texto de aulas individuais

- Quando o fechamento contém apenas aulas individuais da mesma pessoa, usa nome e quantidade: Pessoa teve 5 aulas.
- Fechamentos com composições diferentes continuam discriminando os participantes.

## Alunos e valores

- A tabela usa pessoas confirmadas, com nomes de uso e tarifas de grupo legíveis.
- Códigos antigos e cadastros marcados como inativos deixam de aparecer nessa tabela.
- Valores e lançamentos anteriores são preservados.

## Financeiro: acumulado anual

- Os três cartões principais mostram o faturamento anual até a data atual.
- A pizza usa a soma dos três no mesmo período.
- Os doze cartões inferiores mantêm os totais mensais combinados.
- Registros futuros ficam fora do acumulado até hoje.
- Validação: 14 testes de financeiro passaram; sintaxe e build passaram.

As versões anteriores deste documento permanecem no histórico do Git.
