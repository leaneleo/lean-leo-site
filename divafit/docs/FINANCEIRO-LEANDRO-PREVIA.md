# Controle pessoal · prévia de 12/12/2026

Somente Etapa 1. Base codex/divafit-gestao-inicial. Sem aplicação no banco ou publicação. Prévia HTML privada usa uma cópia local em memória. O teste de interface usou um DOM simulado, sem validação visual em celular real.

## Carga privada

Em ambiente de homologação autorizado, usar scripts/stage-personal.py com o XLSX original, UUID da permuta verificado no cadastro e caminho JSON fora do repositório. A extração verifica os 12 subtotais de custos e o saldo final. As fórmulas precisam estar recalculadas no Excel. Conferir se o crédito da permuta já saiu das fórmulas dos cinco primeiros meses antes de comparar. O app zera o valor das aulas pelo UUID, sem alterar tarifas, pagamentos, aulas ou histórico. O fechamento de novembro toma precedência sobre lançamentos individuais no painel e usa a grade original na Agenda. O número de marcações difere do total das fórmulas. Dezembro conserva os registros do app.

Aplicar supabase/personal_book.sql em homologação e carregar o JSON pelo parâmetro do comando em scripts/load-personal.py. A tabela só aceita a carga inicial uma vez. Não gravar planilha, JSON, UUID ou conexão no Git. A instalação da função de leitura antecede a versão nova do app. Conferir isolamento de administrador, concorrência de versões e resultados antes de liberar. Para voltar à UI anterior, restaurar a versão anterior do front sem excluir o livro. Mensagens conserva os fechamentos originais e não recalcula cobranças. Conferir antes de usar.

## Critérios

Renda soma aulas e outras entradas da planilha. Os relatórios de vendas online permanecem separados. Custos pessoais excluem itens em conferência. Conferir titularidade e eventual duplicidade de extras com a empresa. Faturas fora da fórmula mensal permanecem destacadas. Investimentos mostram o último saldo por produto, sem somar rendimentos novamente. O carregamento considera somente o saldo mais recente. O valor do cartão exige lançamento mensal. Fixos atravessam a virada de ano e podem ser zerados na competência inicial da mudança. As alterações do controle não atualizam a área Família nesta etapa.

Validação local com node --test tests/finance*.mjs. A falha de copy-summary.test.mjs também ocorre na base original.

## Etapa 2 · empresa

A aba de custos do CNPJ na área Le&LeoFit usa linhas company. A carga inicial separa as referências da equipe do Excel sem contabilizá-las como pagas antes da conferência. A base original não foi modificada. Regenerar a carga inicial com a versão atual do script. O filtro pixCandidates recebe movimentos já normalizados e só sugere candidatos. Não há arquivo de extrato disponível para validar o formato ou identificar o favorecido real. Não enviar pagamentos nem importar automaticamente.

## Etapas 3 e 4 · apuração provisória

O comando stage-personal.py agora recebe, após o caminho de saída, a renda mensal combinada da aposentadoria e pensão em centavos e o arquivo JSON privado de aulas de 2026. Não subir esses insumos para o repositório. O valor do salário mínimo de 2026 vem do Decreto 12.797/2025. Não projetar essa renda para outros anos.

A prévia usa resumos mensais de abas individuais. Apenas registros com identificação compatível, quantidade e tarifa positivas e produto igual ao total entram na apuração. Linhas com dúvidas ficam na tabela de conferência. Históricos de faturamento mensal são preservados e excluídos da soma nos meses cobertos. Não criar tarifas vigentes ou aulas em dias inventados. Vincular os cadastros reais e resolver identidades, duplas e fórmulas antes de migrar. A quantidade de ativos reflete abas com aula conferida no mês.

O painel Família considera os dois controles pessoais, a renda familiar complementar e as despesas classificadas como Casa, além de eventuais despesas diretas da família. Cartão e custos pessoais não entram automaticamente como casa. Rever a classificação e os saldos após completar o controle do segundo titular. Validar em homologação antes de qualquer publicação.

## Correção dos cadastros da calculadora

A carga anterior incluía apenas resumos. Passar também o JSON privado de cadastros como sexto argumento de stage-personal.py, após os resumos. Cada pessoa tem um código estável, nome e vetor rates com start e cents. A carga no banco local de teste insere cadastros e tarifas históricas na mesma transação. Só executar na base de teste inicial, sem duplicar dados existentes. Validar grafias, pessoas da grade de horários, composição das duplas e valores vigentes antes da migração. Não inferir tarifa individual da dupla. A agenda exibe os nomes sem tarifa e impede salvar valor individual indefinido.

## Lista confirmada do segundo personal

Usar o arquivo privado de ativos no sexto argumento. O cadastro completo e o rótulo da calculadora são independentes. A permuta aparece no teclado, sem contato de cobrança ou receita. Os valores históricos permanecem separados da lista atual. Usar a versão atualizada de financeiro_fechamentos_nomes.sql antes da preparação dos rascunhos para respeitar recipient_only. A dupla compartilha um destinatário. A tarifa continua pendente de confirmação, sem reaproveitar preço individual. Nenhum envio automático.

## Vigências individuais

Na carga privada de teste, usar o arquivo de valores atualizado como sexto argumento. As novas vigências começam em 12/12/2026, data local da confirmação. A referência de permuta só aparece para consulta. A tarifa financeira continua zerada. O valor individual não se estende à dupla. Não alterar os resumos mensais nem criar tarifas individuais ou coletivas pendentes.

A atualização de valores inclui a tarifa confirmada da dupla no campo group do responsável. A modalidade é separada dos dois cadastros, vinculada a um único contato de fechamento e usada uma vez quando os nomes são unidos com +. A tarifa individual do segundo participante não foi informada. Esta atualização substitui a pendência anterior sobre a tarifa conjunta.

## Validação isolada em 12/12/2026

Carga privada validada em PostgreSQL local descartável, com autenticação simulada, sem acesso à produção. O teste incluiu duas pessoas por aula, repetição da requisição, permuta, destinatário único, atualização de gasto, investimento, permissões e conflito de versão. O banco de teste não substitui a migração do ambiente real. A prévia local em HTML permanece volátil.

Executar node --test tests/finance*.mjs, scripts/test-finance-sql.mjs e scripts/test-finance-v2-sql.mjs com PGlite, e scripts/test-finance-painel-dom.mjs com jsdom. A interface HTML foi testada em Chromium nas larguras 320, 390 e 1366, inclusive após registrar a dupla e avançar o dia. O cabeçalho exclusivo da simulação foi ajustado para não alargar a página. Falta teste físico e validação dos dados pendentes antes da migração.

## Preservação da calculadora consolidada

A aparência compacta do segundo teclado é exclusiva da agenda do Leonardo. Preservar nomes, ordem, modalidades, seleção e disposição do teclado do Leandro. Comparação com b079acb usando os mesmos cadastros privados em ambos os testes confirmou 16 botões principais e 30 na lista expandida, na mesma ordem. A única diferença monetária foi a permuta aprovada. Mantido o avanço de data solicitado depois do registro confirmado. A prévia privada passou a usar uma cópia das regras da calculadora consolidada.

## Conferência diária do histórico de 2026

Usar o arquivo privado de conferência em lugar do JSON inicial de aulas. Mantidos os valores históricos. Quando a quantidade estava ausente ou divergente, considerar somente o caso em que o nome corresponde à aba e as datas marcadas multiplicadas pela tarifa histórica reproduzem o total informado. A quantidade original permanece em originalCount. As cópias integrais com as mesmas marcações, total e preço ficam visíveis em lesson_copy e não participam da soma. Não confundir marcações com comprovantes de recebimento.

A tela do segundo personal apresenta as pendências, recuperações e repetições por competência, com células e dias para conferência. Novos casos de total zerado foram isolados. O filtro é local. Nenhuma alteração na planilha de origem, produção ou calculadora do primeiro personal.

## Fechamentos com dias de treino · 12/12/2026

O texto fornecido pelo Leandro utiliza o campo de detalhes existente, com os dias distintos em ordem após cada resumo de treino. Manter fuso de São Paulo, tratamento por contato e despedida. A equipe do Leonardo usa o mesmo modelo com tratamento pelo nome quando não há personalização. A opção recipient_only mantém o destinatário único inclusive ao combinar dias individuais e em dupla. Nenhum envio ou aprovação automática.

Em teste, carregar a versão atual de financeiro_fechamentos_nomes.sql e a carga privada com o arquivo de conferência. Histórico elegível requer nome confirmado, soma compatível, datas válidas e identificação unívoca. Agenda diária prevalece quando já existe lançamento para a mesma pessoa e dia. O histórico foi testado em base isolada. Conferir fechamentos antigos antes da publicação, pois a função existente devolve à condição de rascunho os fechamentos cujo conteúdo mudar. A amostra privada é estática e não envia dados.

### 13/12/2026 · Fechamento de serviços

Os serviços exibem os dias disponíveis na própria mensagem, sem repetir datas nem inferir dias a partir da quantidade. O fluxo permanece manual.
