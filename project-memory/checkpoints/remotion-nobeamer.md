---
task: remotion-nobeamer
status: in_progress
kind: session
branch: remotion
updated: "2026-12-19T12:43:50-03:00"
sources:
  - examples/dispersion.marp.md
  - examples/dispersion-script-duo-revised.md
  - examples/dispersion-script-duo-revised.tts
  - examples/bhaskara.marp.md
  - .agents/skills/marp-video-direction/SKILL.md
  - .agents/skills/marp-video-direction/references/usage.md
  - project-memory/knowledge/video-direction.md
---

# Marp para Remotion com o tema nobeamer

## Objetivo

Validar um fluxo reutilizável de vídeo a partir de decks Marp com a identidade visual do nobeamer, usando a aula em inglês `examples/dispersion.marp.md` como caso completo.

## Estado

- **Narração**: `examples/dispersion-script-duo-revised.tts` sintetizado por inteiro (21:55.7). A pausa antes de "Hello? Still with me?" passou a `<long pause>` a pedido do usuário.
- **Legenda e tempos**: `.srt` corrigido à mão (371 blocos) e `.slides.json` com 31/31 slides. Valem só para o WAV atual.
- **Vídeo**: 38 cenas, 21:57, com sete fotos de abertura. `check` válido e quadros parados conferidos. MP4 1080p exportado em 2026-12-19 para `scratch/nobeamer-video/dispersion/dispersion-lecture-1080p.mp4` com `render_parallel.sh` (quatro processos em paralelo, cerca de 43 min; um único processo levaria bem mais de uma hora).
- **Existem só neste computador** (ignorados pelo Git): `examples/tts_output/` e `scratch/nobeamer-video/dispersion/` (receita, `build_recipe.py`, fotos e `CREDITS.md`).

Decisões e descobertas estão em `project-memory/knowledge/video-direction.md`. As limitações da skill estão em `marp-video-skill-gaps.md`.

## Próxima ação

Receber a avaliação do usuário sobre ritmo, sincronia e slideshow de abertura no Remotion Studio:

```sh
node .agents/skills/marp-video-direction/scripts/video.mjs preview scratch/nobeamer-video/dispersion/dispersion.video.yaml --port 3210
```

Para ajustar, editar `build_recipe.py` e rodá-lo com `uv run`; ele sobrescreve a receita. Gerar novo MP4 só a pedido; antes, remover `render-parts/`, que guarda os trechos da receita anterior, e mover o MP4 existente.
