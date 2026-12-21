# V12.4 — Compartilhar sem fechar nada

- **Removido o fechamento automático** que a V12.3 tentava depois de salvar: em alguns celulares ele fechava também o app de origem.
  Agora a confirmação ("resilient salva") fica na tela até você usar o gesto (ou botão) de voltar do celular, que leva direto ao app anterior
  porque o modo compartilhar não cria entradas no histórico. Há "Desfazer" e "Abrir o app" na confirmação.
- Cancelar a janela de salvar mostra "Nada foi salvo" e a mesma instrução de voltar.
- Cache: `v12.4-sem-fechamento-automatico`.

## V12.3 — Compartilhar sem atrapalhar a leitura (o fechamento automático foi removido na V12.4)

- **Modo compartilhar:** ao receber uma palavra de outro app (Android), o English Advanced Studies mostra só uma confirmação
  ("resilient" salva), sem mostrar o menu nem trocar de tela, e **não cria entradas no histórico**. Assim o gesto de voltar do Android
  leva direto ao app anterior (por exemplo, o TED), em um único passo.
- **Salvar direto (padrão):** a palavra é salva na hora e o app tenta se fechar sozinho depois de ~1 segundo. Se o celular não permitir,
  aparece "Voltar", "Abrir o app" e a instrução de como voltar (gesto, botão ou apps recentes). "Desfazer" está na própria confirmação.
- **Perguntar antes:** em Settings > "Salvar palavras de outros apps" dá para escolher abrir a janela (com significado e frase) antes de salvar.
  Frases compartilhadas sempre abrem a janela.
- Nada de boas-vindas ou avisos aparecem por cima durante o compartilhamento.
- Cache: `v12.3-compartilhar-rapido`.

# V12.2 — Voz do Listening e salvar palavras de qualquer lugar

- **Voz do Listening (Settings > Voz do Listening):** escolha entre sotaque britânico, americano ou automático, escolha uma voz
  específica entre as do aparelho e ajuste a velocidade (lenta, normal, rápida). Vale para o Listening dos exercícios e da prova de nível.
  O botão "Slower" continua existindo. Se o aparelho não tiver o sotaque escolhido, o app usa o outro e avisa.
- **Salvar palavra de qualquer lugar:** selecione uma palavra ou expressão (até 6 palavras) em qualquer texto do app (Reading, transcrição,
  lições, tópicos, seu próprio texto no Writing Lab) e toque em "＋ Vocabulary Bank". A palavra e a frase em que ela aparece já vêm preenchidas.
  O significado é opcional (dá para salvar agora e completar depois em Edit). Palavra repetida não duplica. Há "Desfazer".
- **Colar:** botão "Salvar o que copiei" no Vocabulary Bank e botão "Colar" na janela de salvar.
- **Compartilhar de outros apps (Android, com o app instalado):** Compartilhar > English Advanced Studies abre a janela de salvar com o texto.
  Para isso o app ganhou `share_target` no manifesto e ícones PNG (192 e 512). No iPhone o Safari não oferece essa função: use copiar e "Salvar o que copiei".
- Entradas sem significado aparecem com "Sem significado ainda" e podem virar flashcard.
- O service worker ignora o `?text=` do compartilhamento (funciona offline). Cache: `v12.2-voz-palavras`.
- Novos arquivos: `voice-prefs.js`, `word-capture.js`, `icon-192.png`, `icon-512.png`.
- Correção: ao receber um texto pelo Compartilhar, o app agora abre mesmo a tela do Vocabulary Bank (antes a janela abria sobre a tela inicial).

# V12.1 — Mais questões e exemplos renovados

- **Questões novas:** +10 em cada um dos 10 tópicos de gramática (cada tópico passou de 30 para 40, mantendo a mistura de níveis),
  +5 textos de Reading e +5 áudios de Listening (cada um agora tem 45 perguntas) e o tópico novo **Vocabulary in Context**
  (30 perguntas, de easy a hard) com uma lição própria em Explanations & Examples. O banco passou de 360 para 520 exercícios.
- **Exemplos renovados:** as 300 questões de gramática que já existiam ganharam novos exemplos (outros contextos, pessoas, lugares e objetos).
  A gramática testada, o nível, a posição da resposta certa e as respostas aceitas no modo Written continuam iguais, então seu
  histórico e seu progresso por questão seguem valendo. Dez questões de frase completa (voz passiva, reported speech e uma de
  pronomes relativos) tiveram também as alternativas reescritas, para acompanhar o novo exemplo.
- Explicações que citavam o exemplo antigo foram atualizadas.
- Cache do app: `v12.1-questions` (o aviso "Atualizar agora" aparece na primeira abertura).

# V12 — Abas unificadas, Reading e Listening, resumo semanal e mais conforto

**Estrutura**
- O menu principal passou de 8 para 5 cartões: **Practice & Progress** (Exercises, Level Test e Statistics),
  **Relevant Topics**, **Vocabulary & Writing** (Vocabulary Bank e Writing Lab), **My English Playlist** e **Settings & Backup**.
  Dentro de cada área grupada há botões de sub-aba. Os endereços antigos (#level, #stats, #vocabulary, #writing) continuam valendo.
- Cabeçalho compacto dentro das áreas (o menu principal ficou como era). **Modo foco** durante exercícios, prova e escrita.

**Reading e Listening**
- Practice Exercises ganhou os tópicos **Reading Comprehension** e **Listening Comprehension** (30 perguntas cada, em 10 textos e 10 áudios).
  Só múltipla escolha. As perguntas do mesmo texto aparecem juntas. Listening usa a voz do aparelho, com "Slower"
  e a transcrição liberada depois de responder. Duas lições novas em Explanations & Examples.
- Level Test: 2 textos e 2 áudios por nível (A2 a C2, sorteados a cada prova), novo tipo **Leitura e escuta** (cerca de 25 perguntas)
  e prova completa com até 65 perguntas.

**Hábitos e conforto**
- **Resumo semanal** em Learning Statistics (tempo, dias ativos, questões e acertos, ponto forte, o que rever) com atalho no menu.
- Meta diária de estudo, tamanho do texto, tela de boas-vindas (só na primeira abertura), comemorações discretas
  (tema concluído, meta do dia, 7/14/30 dias seguidos), lembrete de backup a cada 14 dias e convites nos estados vazios.
- Botões com pelo menos 44 px no celular e nenhuma letra abaixo de 12 px.
- **Desfazer** ao apagar playlist, palavra, texto salvo, rascunho, erro do caderno e flashcard (sem janela de confirmação).
- **Aviso de nova versão** com o botão "Atualizar agora" (o app só troca de versão quando você confirma).

**Correções**
- Vazamento de cores na **Calma**: ícones do menu e cartões de Learning Statistics usavam cores de outro estilo.
  As regras de cor do menu agora valem só para o estilo a que pertencem.

**Arquivos**
- Novos: `app-ux.js`, `weekly-summary.js`, `practice-media.js`. Alterados: `questions.js` (+60 perguntas e `practiceGroups`),
  `level-test-items.js`, `level-test.js`, `service-worker.js` (cache `v12-hub`), `index.html` (menu, CSS e pontos de ligação).
- Backup: inclui o resumo semanal. Backups antigos continuam importando.

## V11.7 — Menu: contraste e estilos

- **Adesivo:** o texto branco nos 8 cartões do menu tinha contraste baixo em 6 deles (de 1,8:1 a 3,0:1; o mínimo recomendado é 4,5:1).
  Agora o texto é escuro (`#0F1235`) nos cartões claros (laranja, verde, amarelo, rosa, azul-claro e mostarda, mínimo 5,98:1)
  e continua branco no azul e no roxo (6,35:1 e 5,19:1). As cores dos cartões não mudaram.
- **Correção:** as cores de *Level Test* e *My English Playlist* (verde e amarelo, com letra branca) apareciam em **todos** os estilos.
  Agora ficam só no Adesivo; Caderno, Estúdio, Metrô, Calma e Foco voltaram ao visual de cada um.
- Só CSS do menu. Nenhuma função, tela ou dado foi alterado. `service-worker.js`: cache `v11.7-menu-contrast`.

## V11.5 — Adesivo: menu branco

- Alteração exclusiva no estilo **Adesivo** do menu principal.
- Todas as fontes dos 8 cartões ficaram brancas.
- Bordas dos 8 cartões ficaram brancas.
- Ícones, contornos e traços dos ícones ficaram brancos.
- Nenhum outro estilo ou funcionalidade foi alterado.

## V11.4 — unified menu design
- Reworked the main menu styling so the eight modules follow the same visual language within each selected app style.
- Removed the previous per-module overrides that caused the four new cards to become darker or visually inconsistent in some themes.
- Preserved the six existing style identities: Adesivo, Caderno anotado, Estúdio, Linha de metrô, Calma and Foco.
- Kept the existing module order and functionality unchanged.
- Updated the service-worker cache version.


## V11 — Vocabulary Bank, Writing Lab & Learning Statistics
- Added Vocabulary Bank with CEFR level, meaning, example, category, related topic, search/filter and flashcard integration.
- Added Writing Lab with prompts, local draft, word/character/paragraph counters and saved version history.
- Added Learning Statistics dashboard with study time, practice performance, topic accuracy and resource/vocabulary/writing/flashcard totals.
- Integrated Error Notebook into Learning Statistics, with search, removal and direct review through Practice Exercises.
- Extended backup/import to preserve topic-resource progress, vocabulary and writing data.
- Existing application sections remain unchanged in structure and behavior.
## Relevant Topics — visual fix
- Restored the existing Revisar flashcards control in the redesigned header so the original initialization remains compatible.


## V8.1 — Relevant Topics visual refresh
- Relevant Topics now uses a lighter, more inviting accordion layout: topics start collapsed and expand only when opened.
- Topic progress remains visible as 0/3–3/3 without repeating the three resource headings in the collapsed state.
- Resources are presented as compact rows with clear actions for watching/reading, opening externally, and marking completion.
- The existing Relevant Topics data, notes, flashcards, resource progress and embedding behavior remain intact.
- The rest of the app structure and functionality are unchanged.
- Service-worker cache version bumped so the visual update is picked up after deployment.
# Changelog

Registro das mudanças do **English Advanced Studies**. Os arquivos principais são `index.html`
(telas, estilos e lógica), `questions.js` (banco de questões), `service-worker.js` (uso offline),
`manifest.webmanifest`, `icon.svg` e a pasta `fonts/`.

## v8
- **Level Test completo:** prova Rápida (Grammar + Vocabulary) e Completa (+ Reading e Listening, Writing opcional
  como autoavaliação), com 60 perguntas de A2 a C2, parada antecipada por habilidade, Save & exit, histórico,
  revisão com explicações e botões *Practise* ligados aos tópicos do Practice Exercises.
- **Estimativa atual combinada:** última prova (70%) + exercícios (30%), com fontes e confiança.
- **Módulo separado:** `level-test.js` (lógica, tela e estilos próprios) e `level-test-items.js` (perguntas).
  Em `index.html` ficaram só o contêiner `#levelTestRoot` e os pontos de ligação (rota, menu, backup).
- **Backup (versão 8):** inclui o histórico e a prova salva; importa backups das versões 5, 6 e 7.
- `service-worker.js`: cache `v8`, novos arquivos no pré-cache.

## v7
- **Estilos do app:** seletor em *Settings & Backup* com 6 aparências (Adesivo, Caderno anotado, Estúdio,
  Linha de metrô, Calma, Foco), cada uma em claro e escuro. Base do CSS com variáveis ("tokens");
  cada estilo em `:root[data-style="..."]`. Fontes de cada estilo em `fonts/`, baixadas só quando usadas.
- **Gramática:** +4 tópicos (Modal Verbs, Reported Speech, Phrasal Verbs, Linking Words), 120 questões novas
  e 4 lições. Total: 10 tópicos × 30 questões (10 easy, 10 medium, 10 hard).
- **`questions.js`:** o banco saiu do `index.html` para um arquivo próprio, uma questão por linha.
- **Cronômetro** nos exercícios (salvo em *Save & exit*, zerado em *Restart*) e **tempo de estudo** dos
  últimos 7 dias no menu principal.
- **Aprendizado adaptativo:** modo *Smart practice*, painel *Where to focus*, revisão espaçada por questão
  e nível sugerido por tópico.
- **Level Test:** nova aba preparada, com estimativa indicativa (A2–C1), níveis CEFR e seções planejadas.
- **Backup (versão 7):** inclui tempo de estudo e histórico por questão; importa backups das versões 5 e 6.
- `service-worker.js`: cache `v7`, `questions.js` no pré-cache.

## v6
- Nome do app: **English Advanced Studies**. Aparência **Adesivo** em todo o app, com fontes locais (`fonts/`).
- Practice Exercises: 30 questões por tópico; dificuldade (Easy/Medium/Hard/Mixed); tipo de resposta
  (Multiple choice ou Written); *Save & exit*, *Restart* e *Exit*; sessão salva dentro do backup.
- Correção: as questões não tinham `id`, o que quebrava *Review mistakes only* e a lista de erros.

## v5 e anteriores
- v5: Practice Exercises (6 tópicos de gramática). v4: backup, sequência diária, tema claro/escuro,
  miniaturas e busca na playlist. v3: menu principal, My English Playlist, Practice Exercises (base).
  v2: barra de progresso, anotações e flashcards.

## V8 — Relevant Topics (direct integration)
- Relevant Topics now uses three independent resource checks per topic (TED, article, news/video).
- Each topic shows 0/3–3/3 progress and is automatically considered studied at 3/3.
- Direct TED/YouTube resources can be opened inside the topic card when an embeddable URL exists; external links remain available.
- The implementation is integrated directly into `index.html` to preserve the existing app architecture and avoid a separate-module dependency.
- Service-worker cache version bumped.

## V11.1 — Visual refresh for new learning areas
- Reordered the main menu: Practice Exercises, Relevant Topics, Level Test, My English Playlist, Writing Lab, Vocabulary Bank, Learning Statistics, Settings & Backup.
- Added distinct icons and colors to all eight menu cards.
- Redesigned Vocabulary Bank as a quick-capture + collection experience.
- Redesigned Writing Lab as a prompt gallery + writing canvas with compact version history.
- Redesigned Learning Statistics as a visual dashboard with a dedicated Error Notebook review area.
- Preserved existing data keys, interactions, navigation, Relevant Topics, Playlist, Practice, Level Test and Settings behavior.

## V11.2 — Menu visual correction
- Corrigidas as quatro novas áreas no menu principal para manter identidade visual em todos os estilos.
- Removidas bordas/ícones pretos indesejados dos novos cartões.
- Caderno e Foco voltam a ter cartões visíveis, sem perder o caráter editorial/minimalista.
- Metrô usa cartões neutros com cor concentrada nos ícones.
- Calma usa tons suaves integrados ao tema.
- Dark mode recebe contrastes próprios para os quatro novos cartões.


## V11.3 — Menu style consistency
- Rebuilt the home-menu styling on top of the app's existing design-token system instead of layering a second global palette.
- Added the four new menu cards to each style without changing the established visual language of Caderno, Foco, Metrô, Calma or Estúdio.
- Removed the black icon/border treatment and avoided cross-style color leakage.
- Preserved the V11.1 menu order and the V9–V11 functionality.
