# Controle de representatividade das amostras

Referência desta regra: apostila EBOOKAVALIACAOMOD3.pdf, página 68 do PDF, seção
“Critérios para Ajuste da Amostragem”. O curso orienta nova coleta quando o
intervalo de ±20% elimina mais de 60% das amostras. Esta implementação aplica o
critério do curso; não é uma declaração de que toda regra da apostila seja uma
exigência normativa universal.

O saneamento continua em uma única etapa: média inicial, limites de ±20%, exclusão
dos valores fora dos limites e média dos restantes. Valores exatamente nos limites
continuam incluídos. O sistema não troca para Chauvenet e não reduz a tolerância
automaticamente.

O denominador do percentual é a quantidade de amostras válidas antes do saneamento.
Amostras sem valor positivo e IDs duplicados ficam nas pendências existentes e
não podem ser usados para diluir o percentual de exclusão.

| Exclusão | Efeito desta regra |
| --- | --- |
| Menos de 60% | Não bloqueia por excesso de exclusões |
| Exatamente 60% | Não bloqueia por excesso de exclusões |
| Mais de 60% | Exige nova coleta; não adota valor unitário nem conclui automaticamente |

A decisão usa contagens inteiras sem arredondar percentuais. As médias e os
registros de amostras aceitas/excluídas permanecem disponíveis para diagnóstico,
mesmo quando não podem sustentar um valor adotado. Não ultrapassar o limite não
certifica representatividade nem elimina as outras validações do laudo.

Os dois caminhos de análise usam a mesma implementação. Há bloqueios no motor,
na finalização da pesquisa, no salvamento da conclusão, nos cálculos apoiados por
pesquisa de mercado e na validação anterior à emissão oficial. A pesquisa atual é
reavaliada mesmo que já exista valor positivo salvo no banco. O método de
quantificação do custo, sem pesquisa comparativa como base, não recebe essa trava.
As fórmulas próprias dos métodos evolutivo, involutivo e locativo não foram trocadas.

A tela da pesquisa apresenta “Nova coleta necessária” e informa quantidade e
percentual excluídos. O resultado comparativo não disponibiliza sua conclusão
automática nem classifica fundamentação/precisão da base bloqueada. Rascunhos de
laudo não recuperam valores comparativos antigos para contornar o bloqueio.

Nenhum dado antigo é apagado ou atualizado automaticamente. PDFs já preservados
continuam sendo os documentos originalmente emitidos; esta regra afeta novas
conclusões e emissões, sem reescrever o acervo.

## Verificação sem build ou banco

```sh
node tests/representatividade.test.cjs
```

A suíte cobre valores abaixo, exatamente em e acima de 60%, percentuais próximos
ao limite, dados inválidos/duplicados, conclusão com valor pretendido, valores
antigos salvos e bloqueios antes de atualizações no banco. O banco e os serviços
externos são simulados. Nenhuma migração ou deploy é necessário para executar
estes testes.
