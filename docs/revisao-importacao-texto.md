# Importação por texto — 23/11/2026

## Prescrição hospitalar

A seção Prescrição lê localmente o texto colado e separa ordens e medicamentos
para revisão. Aceita o formato Nome / Posologia / Via / Aprazamento, nomes
quebrados em várias linhas, diluição, observações, frequências e condições
SOS/ACM. Faixas de correção de insulina com ponto e vírgula continuam dentro
do mesmo item. Quantidades soltas da dispensação não viram doses.

Cada item pode ser corrigido e selecionado antes de acrescentar à prescrição
atual. Duplicatas e alternativas explícitas exigem seleção. Identificação
explícita divergente impede a importação; ausência de identificação não cria
uma identidade. A operação arquiva integralmente o texto original, conserva
as linhas existentes e confirma o salvamento pelo fluxo normal do leito.
Trechos não classificados ficam disponíveis para conferência. As fotos
fornecidas serviram de modelo; nenhuma função de importação de fotos foi
adicionada.

## Prontuário

Foram examinados os registros atuais e históricos disponíveis. A amostra
deduplicada contém 22 originais, totalizando 82.563 caracteres: 2 da UTI,
9 da UTI 2 e 11 da enfermaria. Existem setores com dados preenchidos, mas
sem original arquivado; nesses casos não é possível medir retrospectivamente
o que foi omitido na importação. Comparação literal não comprova perda:
campos estruturados, edições posteriores e abreviações mudam o texto.

As regras locais reconhecem mais variantes de títulos observadas nessa
amostra: medicações habituais, antimicrobianos atuais e prévios, avaliações
de especialidades, metas, peso estimado e laboratórios qualitativos. Solicitação
de parecer permanece uma pendência, medicação habitual permanece conciliação
e plano de alta permanece plano, sem inventar um desfecho.

Na releitura local da amostra, os candidatos sem destino passaram de 52
para 22. O total de candidatos também varia quando um bloco é dividido:
esses números medem reconhecimento de títulos, não acurácia clínica nem uma
porcentagem de preenchimento completo. Os registros dos pacientes não foram
modificados por essa análise.

Agora é possível complementar a leitura local com a IA antes de confirmar
os blocos. As instruções exigem o prontuário completo, sem resumir, mantendo
datas, condições e campos sem destino. Uma verificação adicional compara o
original com os recortes e devolve o texto não coberto para revisão, inclusive
em documentos extensos. A atualização parcial substitui os campos selecionados
e preserva os ausentes; também existe a opção de zerar o leito. Sugestões iguais com datas ou especialidades
diferentes não são descartadas como duplicatas.

Não houve ajuste fino de modelo nem treinamento externo com prontuários.
O aprimoramento foi feito nas regras locais, nas instruções e na conferência
de cobertura. A confirmação humana continua necessária. A chamada de IA real
não foi executada sobre os prontuários durante a validação.

## Colagem de planilha e local do plantão

O cabeçalho usa o local preenchido no login da sessão. A sincronização de
metadados compartilhados não substitui esse texto. O nome é livre e só é
gravado após autenticação bem-sucedida, com atualização ao retornar à página.

O leitor reconhece a assinatura de identificação da planilha clínica legada,
mantendo colunas vazias, células entre aspas, quebras de linha e vínculo de
cada sugestão com o recorte exato do original. Nomes de mãe e prescritor não
substituem a identidade. Notas de especialistas permanecem inteiras, incluindo
suas condutas e menções a exames; o esquema de insulina é um único item da
prescrição. Colunas não mapeadas continuam disponíveis para revisão. Duas
linhas completas de identificação não são combinadas em um paciente.

O histórico de originais permite carregar novamente o texto no importador,
sem aplicar alterações automaticamente nem duplicar a cópia integral.

## Atualização do leito e profilaxias

A importação oferece duas opções: substituir apenas os campos selecionados,
mantendo os ausentes e os históricos datados; ou zerar os dados atuais e
importar os selecionados em uma única operação. A segunda opção valida todos
os campos antes de trocar o estado do leito. Importação vazia, destinos
inválidos e identidades conflitantes não executam a limpeza. A atualização
parcial é o padrão. Listas fornecidas são substituídas uma vez por importação,
sem apagar os itens aplicados no bloco anterior. A confirmação usa a leitura
do banco após o salvamento.

Ordens ativas de omeprazol, pantoprazol e famotidina preenchem LAMG; enoxaparina
e heparina não fracionada preenchem TEV/anticoagulação. Dose e via permanecem
na ordem original, sem gerar uma segunda linha automática da mesma medicação.
Um campo explícito de profilaxia prevalece sobre o reconhecimento pela
prescrição. Menções suspensas ou contraindicadas não ativam a profilaxia.

Tab, Shift+Tab e setas para cima/baixo acompanham o controle focado na área
central, sem deixá-lo atrás do cabeçalho ou dos atalhos. As setas continuam
movendo o cursor dentro de textos com várias linhas. Esse acompanhamento
é exclusivo da navegação por teclado, sem mudar a abertura dos cards por toque.

## Verificação adicional

Na atualização parcial, diferenças de nome, nascimento ou prontuário são
mostradas lado a lado. A opção **Confirmo substituir os dados de identificação
selecionados** libera a atualização sem zerar os demais campos. A confirmação
vale somente para os pares de valores exibidos nesta importação: outro valor,
outro paciente ou novo texto exige nova conferência. Formatação equivalente de
data e pontuação do prontuário não geram divergência. A mesma revisão atende
à aplicação por blocos, por trecho e à aplicação de todos os selecionados.

Compilação de produção dos dois aplicativos, testes sintéticos dos três
formatos de prescrição e testes de cobertura, aliases, identidade, preservação
de linhas anteriores e controles compactos. Nenhum identificador de paciente
ou texto clínico real foi incorporado aos testes ou a este documento.
