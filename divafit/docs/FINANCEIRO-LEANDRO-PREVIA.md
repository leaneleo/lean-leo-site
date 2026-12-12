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
