---
task: remotion-nobeamer
status: blocked
kind: session
branch: remotion
updated: "2026-12-19T09:52:56-03:00"
sources:
  - examples/dispersion.marp.md
  - examples/dispersion-script-duo-revised.md
  - examples/dispersion-script-duo-revised.tts
  - examples/dispersion-script-duo.md
  - examples/dispersion-script-duo.tts
  - examples/bhaskara.marp.md
  - .agents/skills/marp-video-direction/SKILL.md
  - .agents/skills/marp-video-direction/references/usage.md
---

# Marp para Remotion com o tema nobeamer

## Objetivo

Validar um fluxo reutilizável de vídeo a partir de decks Marp com a identidade visual do nobeamer. A etapa atual é produzir e avaliar a narração inglesa de `examples/dispersion.marp.md` (medidas de dispersão para biologia), com duas apresentadoras, antes de dirigir as animações.

## Estado

- O fluxo Marp/Remotion usa receitas `.video.yaml`, inspeção e decomposição dos elementos em IDs semânticos. A skill e a ferramenta estão versionadas na branch `remotion`. A prévia de Bhaskara foi retomada e validada no Studio usando `scratch/nobeamer-video/bhaskara/bhaskara.video.yaml`, com o caminho corrigido para o deck em `examples/`.
- A primeira versão da narração inglesa foi sintetizada integralmente. O WAV local `examples/tts_output/dispersion-script-duo_complete.wav` corresponde somente a `examples/dispersion-script-duo.tts`. A versão inicial ficou excessivamente uniforme na alternância e perdeu explicações intermediárias de cálculos.
- Após comparar roteiro e formatação do TTS com a referência em PT-BR indicada pelo usuário, foi criada a versão revisada em `examples/dispersion-script-duo-revised.md`, com profundidade didática variável por slide, retomada dos cálculos intermediários, interpretação biológica, diálogos mais naturais e exercício de plantas em aberto.
- O arquivo `examples/dispersion-script-duo-revised.tts` foi validado contra o texto da revisão, os estilos e tags da skill `video` e o particionador do CLI, que encontrou 12 partições. A revisão ainda não tem áudio.
- Os WAVs de trabalho ficam em `examples/tts_output/`, ignorado pelo Git. Os roteiros e seus TTS ficam versionados para retomar a revisão.

## Decisões e aprendizados

- A quantidade de falas deve seguir a necessidade didática de cada slide. Nos exemplos calculados, explicar as etapas relevantes, explorar os dados e interpretar o resultado em unidades biológicas. O exercício proposto permanece sem resolução.
- A humanização da narração inglesa usa as marcas atuais de TTS, expressividade em inglês, perguntas reais, pausas, respirações, reações da interlocutora, interrupção e humor nos momentos apropriados. O formato antigo em PT-BR serve como referência de dinâmica, mas as reduções orais e convenções linguísticas brasileiras não se aplicam literalmente ao inglês.
- O tema define conteúdo e aparência. O Remotion anima o HTML e o SVG de cada alvo por receitas declarativas, com transições próprias independentes das animações CSS do Marp. Os builds, caches e arquivos de trabalho ficam no projeto.

## Bloqueio

Em 2026-12-19, a tentativa de sintetizar apenas a primeira partição revisada encontrou inicialmente um erro 503 e depois o limite diário 429 do modelo Gemini. A API informou que a cota gratuita estava esgotada e indicou nova disponibilidade em aproximadamente 19 horas. Nenhuma partição revisada foi gerada.

O CLI compartilhado `/home/einstein/.agents/skills/video/scripts/google_tts.py` tinha um erro de aspas em uma mensagem de exceção. A linha foi corrigida localmente e o CLI passou a funcionar. Essa correção está fora do repositório nobeamer.

## Próxima ação

Quando a cota da API estiver disponível, gerar somente a primeira partição da versão revisada para que o usuário avalie as vozes, o ritmo e a expressividade:

```sh
uv run /home/einstein/.agents/skills/video/scripts/google_tts.py generate -f examples/dispersion-script-duo-revised.tts -o examples/tts_output --first
```

Aguardar a avaliação do usuário antes de sintetizar o restante. Depois de aprovada a narração definitiva, poderá ser usada como referência temporal na direção do vídeo. Para a etapa de Remotion, consultar o guia atualizado da skill `marp-video-direction` e o roteiro de Bhaskara em `scratch/nobeamer-video/bhaskara/`, quando disponível.
