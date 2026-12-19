---
task: marp-video-skill-gaps
status: planned
kind: followup
parent_task: remotion-nobeamer
updated: "2026-12-19T11:55:07-03:00"
sources:
  - .agents/skills/marp-video-direction/scripts/decompose.mjs
  - .agents/skills/marp-video-direction/scripts/prepare.mjs
  - .agents/skills/marp-video-direction/scripts/src/index.jsx
---

# Limitações da skill marp-video-direction

## Objetivo

Remover as limitações que exigiram contornos ao dirigir a aula de dispersão.

## Descoberta e contexto

- **SVG embutido maior que no Marp.** O gráfico do slide 3 (`disp.drawio.svg`, com `drop-shadow 90%` no texto alternativo) cresce e invade os cartões. A causa não foi confirmada; a suspeita é que o `90%` se perde quando a imagem vira SVG embutido. Contorno: `transform` com `scale: 0.92`.
- **Catálogo incompleto.** `.math-resolution` com parágrafos ou listas não gera `formula-row`, e células de tabela não são listadas. Contorno: `customTargets` com seletores CSS.
- **SVG usado como `![bg]` não é decomposto** (slides 4 e 7). Só foi possível usar a câmera.
- **Filho visível com o pai oculto.** Um elemento com `reveal` próprio aparece mesmo que o contêiner ainda não tenha sido revelado. Já resolvido entre linha e célula de tabela. A documentação não avisa.

## Dependência

Não bloqueia `remotion-nobeamer`: a receita atual já contorna todas.
