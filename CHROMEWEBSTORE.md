# Publicação na Chrome Web Store

> Atualizado em 24/12/2026. Textos prontos para copiar no painel do desenvolvedor.

## Por que são duas extensões

A loja só aceita uma extensão que troca a página de nova aba quando ela faz apenas isso. A regra está em "Troubleshooting Chrome Web Store violations", item "Single purpose": uma extensão que substitui uma página do Chrome não pode oferecer nenhuma outra função, e uma nova aba opcional precisa ser uma extensão separada.

| Pacote | Pasta gerada | O que faz | Arquivo para enviar |
|---|---|---|---|
| Dynamic Glass Ilha | `dist/island` | Ilha flutuante em qualquer site | `release/dynamic-glass-ilha-2.0.0.zip` |
| Dynamic Glass Nova Aba | `dist/newtab` | Troca a página de nova aba | `release/dynamic-glass-nova-aba-2.0.0.zip` |

Cada uma funciona sozinha e tem o seu próprio cadastro na loja. Uma não depende da outra nem divulga a outra.

## O que falta fazer à mão

1. Conta de desenvolvedor da Chrome Web Store (taxa única cobrada pelo Google) com verificação em duas etapas.
2. E-mail de contato, que fica público na página da extensão.
3. Endereço público com a política de privacidade. O texto está em `PRIVACIDADE.md`.
4. Enviar as imagens: pelo menos uma captura de 1280x800 por extensão (obrigatória) e o bloco promocional de 440x280 (recomendado). Já estão prontas, tiradas do produto real, em `loja/ilha` e `loja/nova-aba`. Os dois pacotes da versão 2.0.0, prontos para enviar, estão em `loja/pacotes`.
5. Conferir o nome escolhido. Não use "Dynamic Island" no nome nem na descrição: é marca registrada da Apple.

## O que o revisor ainda pode questionar

| Ponto | Por que pode acontecer | Resposta pronta |
|---|---|---|
| Ilha em todas as páginas | A loja diz que barras com muitas funções, desenhadas em todas as páginas, não são recomendadas | A ilha tem uma finalidade só (o que a pessoa tem em andamento), começa recolhida, some em tela cheia e pode ser ocultada por site com um clique |
| Espelho e perguntas à IA na nova aba | A loja quer que a extensão de nova aba faça só isso | Tudo funciona dentro da própria nova aba. Se a loja recusar por esse motivo, retire primeiro o espelho |

---

# 1. Dynamic Glass Ilha

## Página na loja

**Nome:** Dynamic Glass Ilha

**Descrição curta (até 132 caracteres):**
Timer de foco, música e agenda numa ilha que acompanha você em qualquer página.

**Categoria:** Produtividade, "Workflow & Planning"

**Idioma:** Português (Brasil)

**Descrição completa:**

Uma ilha discreta no topo da página mantém à mão o que está em andamento, sem você precisar trocar de aba.

O que ela mostra
• Foco: um timer que continua de uma aba para outra, com pausa, ajuste de 5 em 5 minutos e tempos prontos de 15, 25 e 50 minutos
• Música: o que está tocando em outra aba, com um clique para ir até ela e, nos sites que permitem, tocar, pausar e avançar
• Agenda: os compromissos do dia e um aviso quando o próximo está chegando

Como usar
1. Instale e abra um site, ou recarregue as abas que já estavam abertas
2. Passe o mouse na ilha, no topo da página
3. Escolha Música, Foco ou Agenda

Você no controle
• Oculte a ilha em um site específico com um clique
• Escolha a posição: esquerda, centro ou direita
• Ligue ou desligue cada atividade pelo ícone da extensão
• Apague todos os seus dados quando quiser

Privacidade
Tudo fica no seu navegador. A extensão não tem servidor, não mostra anúncios e não mede o seu uso. Nos sites em que você oculta a ilha, ela também deixa de ler o que está tocando. Não funciona em janelas anônimas.

**Finalidade única (single purpose):**
Manter visível e à mão, em qualquer página, o que a pessoa tem em andamento: o timer de foco, a mídia tocando em outra aba e a agenda do dia.

## Justificativa das permissões

| Permissão | Texto para o painel |
|---|---|
| `storage` | Guarda no navegador as preferências, os sites em que a ilha foi ocultada, o timer e os itens da agenda, e mantém todas as abas mostrando a mesma informação. |
| `alarms` | Encerra o timer de foco na hora certa e atualiza os minutos restantes no ícone, mesmo com a página em segundo plano. |
| Acesso aos sites (`http://*/*` e `https://*/*`) | A ilha precisa aparecer na página em que a pessoa estiver, seja qual for o site. Na página, a extensão só desenha a ilha e verifica se há áudio ou vídeo tocando (título, artista, capa e tempo; se o site não informar, o título da página e o endereço do site) para oferecer o controle nas outras abas. Não lê o texto da página, formulários nem o que é digitado, e nenhum dado da pessoa sai do navegador. Para mostrar a capa, baixa a imagem do endereço informado pelo próprio site. A pessoa pode ocultar a ilha por site, e ali a leitura da mídia também para, ou desligá-la de vez. |

**Código remoto:** Não. Todo o código está no pacote.

## Uso de dados (formulário de privacidade)

O Google exige declarar também o que é tratado só no aparelho. Marque duas categorias:

- **Conteúdo do site** (Website content): a extensão lê o título, o artista e a capa da mídia que está tocando.
- **Histórico da Web** (Web history): quando o site não informa a mídia, ela usa o título da página e o endereço do site, e guarda a lista de sites em que a ilha foi ocultada.

| Dado | Onde fica | Sai do aparelho? | Até quando |
|---|---|---|---|
| Mídia tocando (título, artista, capa, tempo ou, na falta deles, título da página e endereço do site) | Memória da sessão | Não | Até a aba fechar ou o Chrome ser encerrado |
| Timer, agenda e preferências | Armazenamento local da extensão | Não | Até a pessoa apagar ou desinstalar |
| Sites em que a ilha foi ocultada | Armazenamento local da extensão | Não | Até a pessoa reativar, apagar ou desinstalar |

Marque as três certificações: não vender dados, não usar para outra finalidade e não usar para análise de crédito.

## Instruções para o revisor

1. Instale. Uma página de boas-vindas abre.
2. Abra qualquer site, por exemplo https://example.com. A ilha aparece no topo, no centro.
3. Passe o mouse na ilha e clique em Foco. Inicie o timer e abra outro site: a contagem continua lá.
4. Toque um vídeo com som em uma aba e vá para outra aba: a ilha mostra o título e o botão de pausar.
5. Clique no ícone da extensão para ocultar a ilha no site atual, mudar a posição ou apagar os dados.

Não é preciso conta nem senha.

---

# 2. Dynamic Glass Nova Aba

## Página na loja

**Nome:** Dynamic Glass Nova Aba

**Descrição curta (até 132 caracteres):**
Nova aba com visual de vidro: relógio, clima, agenda e atalhos.

**Categoria:** "Functionality & UI"

**Idioma:** Português (Brasil)

**Descrição completa:**

Troca a página de nova aba do Chrome por um painel com visual de vidro e fundos animados.

O que você encontra ao abrir uma aba
• Relógio, saudação e campo de busca, por texto ou voz, que usa o buscador que você já escolheu no Chrome
• Atalhos para os seus sites, na ordem que você quiser
• Clima da cidade que você escolher
• Barra de ferramentas com timer de foco, agenda, calculadora, tradutor e espelho
• Widgets que você liga nos ajustes: planejador com agenda, tarefas e notas, lembretes, sons para concentração, respiração, frase do dia, horóscopo e curiosidade (os dois últimos usam a IA)
• Temas com fundos animados

Recursos de IA, se você quiser
Com a sua própria chave do Google Gemini, você pode fazer perguntas, traduzir textos, pedir um resumo do seu dia no planejador e gerar horóscopo, curiosidade e frase do dia. Nada é enviado sem o seu clique, e sem a chave esses recursos ficam desligados.

Privacidade
Seus dados ficam no navegador. O clima só consulta a internet depois que você escolhe uma cidade ou permite a localização; daí em diante, a previsão se atualiza sozinha. Sem anúncios e sem medir o seu uso. Nos ajustes você pode exportar os seus dados (menos a chave do Gemini) ou apagar tudo.

Os atalhos para sites do Google são apenas links. Esta extensão não é do Google nem afiliada a ele.

**Finalidade única (single purpose):**
Substituir a página de nova aba por um painel pessoal. Tudo o que ela oferece (relógio, busca, atalhos, clima, agenda, tarefas, timer, calculadora, tradutor, espelho e perguntas à IA) funciona só dentro dessa página.

## Justificativa das permissões

| Permissão | Texto para o painel |
|---|---|
| `storage` | Guarda no navegador o tema, o layout, os atalhos, as tarefas, as notas, a agenda e as demais preferências da nova aba. |
| `search` | Envia o que a pessoa digitou no campo de busca da nova aba ao buscador padrão que ela escolheu no Chrome. |
| `topSites` (opcional) | Pedida só quando a pessoa clica em "Importar sites mais visitados", para somar esses sites aos atalhos dela. É devolvida logo depois da importação. |
| `bookmarks` (opcional) | Pedida só quando a pessoa clica em "Incluir meus favoritos na busca", para sugerir favoritos enquanto ela digita. Pode ser desligada nos ajustes, que devolvem a permissão. |

**Código remoto:** Não. Todo o código, as fontes e os fundos animados estão no pacote.

## Uso de dados (formulário de privacidade)

| Categoria do formulário | Marcar? | Motivo |
|---|---|---|
| Informações de identificação pessoal | Sim | Nome, opcional, usado só na saudação. Fica no aparelho. |
| Informações de autenticação | Sim | Chave do Gemini informada pela pessoa. Fica no aparelho e só é enviada ao próprio Google, para usar a IA. |
| Localização | Sim | Cidade escolhida ou coordenadas arredondadas, enviadas ao serviço de clima Open-Meteo. |
| Histórico da Web | Sim | Sites mais visitados, lidos só quando a pessoa pede a importação, e favoritos, lidos só depois que ela autoriza, para sugerir na busca. Ficam no aparelho. |
| Conteúdo do site | Não | A extensão não lê páginas. |

A câmera do espelho e o microfone só ligam com um clique. A imagem não sai da página nem é gravada.

Serviços externos chamados. A IA, a voz e a busca de cidade só com um clique da pessoa; a previsão do tempo, sozinha, depois que ela escolhe um local:

| Serviço | Quando | O que recebe |
|---|---|---|
| `geocoding-api.open-meteo.com` | Ao procurar uma cidade | O nome digitado |
| `api.open-meteo.com` | Ao abrir uma nova aba, no máximo a cada 30 minutos, depois que a pessoa escolhe uma cidade ou permite a localização, até ela remover o local | Coordenadas |
| `generativelanguage.googleapis.com` | Ao clicar em um recurso de IA, com a própria chave | A pergunta e as últimas mensagens da mesma conversa, o texto a traduzir, o signo (no horóscopo) ou, no planejador, as tarefas, os títulos dos eventos do dia e a quantidade de tarefas concluídas. A chave vai no cabeçalho |
| Reconhecimento de fala do Chrome | Ao clicar no microfone da busca, do tradutor ou do planejador | O áudio, que pode ser processado pelo Google |

Marque as três certificações: não vender dados, não usar para outra finalidade e não usar para análise de crédito.

## Instruções para o revisor

1. Instale e abra uma nova aba. Conclua as boas-vindas.
2. Digite algo na busca e aperte Enter: o resultado abre no buscador padrão do Chrome.
3. Passe o mouse na barra do topo para usar a calculadora, a agenda, o espelho e o timer.
4. O clima pede uma cidade antes de consultar a internet.
5. Os recursos de IA exigem uma chave do Gemini da própria pessoa e são opcionais.

Não é preciso conta nem senha.

---

## Histórico de versões

| Versão | Data | Mudança | Situação |
|---|---|---|---|
| 2.0.0 | 24/12/2026 | Separação em duas extensões, permissões mínimas, todo o conteúdo dentro do pacote, ferramentas da ilha funcionando | Pronta para envio, ainda não enviada |
| 1.1.0 | 22/10/2026 | Versão única com nova aba e ilha | Não enviar: junta duas finalidades |
