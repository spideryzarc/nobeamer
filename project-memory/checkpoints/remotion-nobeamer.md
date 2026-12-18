---
task: remotion-nobeamer
status: in_progress
kind: session
branch: remotion
updated: "2026-12-16T12:46:46-03:00"
sources:
  - examples/bhaskara.marp.md
  - .agents/skills/marp-video-direction/scripts/video.mjs
  - .agents/skills/marp-video-direction/references/usage.md
  - .agents/skills/marp-video-direction/scripts/nobeamer-motion.mjs
  - .agents/skills/marp-video-direction/scripts/src/index.jsx
  - .agents/skills/marp-video-direction/SKILL.md
---

# Marp para Remotion com o tema nobeamer

## Objetivo

Ter um fluxo reutilizável de vídeo a partir de decks Marp com a identidade visual do nobeamer. Bhaskara serve para validar o fluxo. Cada roteiro `.marp.mdx` referencia o deck original e indica alvos, movimentos e tempos.

## Estado

- O deck completo de Bhaskara foi conferido no Studio sem áudio. O roteiro integral é transitório e atualmente está ausente de `scratch/`. Os trabalhos presentes em `scratch/nobeamer-video/` são testes.
- A mesma composição foi testada com o deck de demonstração. Os testes cobriram escrita de títulos, revelação linha a linha da matemática, entrada do post-it e entrada independente de ficha e etiqueta.
- A pedido do usuário, a tentativa de padronização pelo `global_workflows` foi desfeita. A skill em inglês voltou à estrutura `SKILL.md`, `scripts/` e `references/` e passou no validador.
- O código da ferramenta e a skill em inglês estão no worktree local da branch `remotion`, com alterações pendentes de commit.

## Decisões

- O Marp e o CSS do tema definem conteúdo e aparência. O Remotion anima o HTML e o SVG de cada alvo. Sem efeito explícito no roteiro, o tipo do elemento define o movimento.
- Post-its laterais deslizam como uma peça, levando texto, textura do papel e sombra. Fichas e blocos de cálculo abrem pela borda superior. As linhas da resolução podem entrar em tempos próprios.
- Fundos laterais simples formam um painel que muda de posição e tamanho durante a transição, enquanto o título entra. Os demais casos usam a transição `sheet`, própria do vídeo. O vídeo não herda transições do Marp nem do tema.
- O agente lê o Marp e escreve o roteiro declarativo em `scratch/nobeamer-video/<trabalho>/`. O script usa o roteiro para validar, abrir a prévia ou exportar. A skill usa o Remotion disponibilizado no `PATH` e encaminha o usuário ao guia caso faltem dependências.
- Os builds, caches e temporários ficam no projeto. A exportação só copia o MP4 para fora quando o usuário indica esse destino explicitamente. Foram testados a exportação explícita e o bloqueio de links simbólicos que desviavam a pasta de trabalho para fora.

## Retomar a prévia

Para retomar Bhaskara, peça à skill para ler `examples/bhaskara.marp.md` e recriar `scratch/nobeamer-video/bhaskara/bhaskara.marp.mdx` sem áudio.

Disponibilize o comando remotion no PATH. O guia da skill explica como o usuário instala as dependências, caso necessário. Na raiz do repositório, execute:

```sh
skill_dir="$PWD/.agents/skills/marp-video-direction"
command -v remotion
node "$skill_dir/scripts/video.mjs" preview scratch/nobeamer-video/bhaskara/bhaskara.marp.mdx
```

Abra `http://localhost:3000/MarpVideo` se o Studio estiver usando a porta padrão. O Studio atualiza a prévia quando o roteiro, o deck ou o tema é salvo. O [guia da skill](../../.agents/skills/marp-video-direction/references/usage.md) descreve a sintaxe e a exportação.
