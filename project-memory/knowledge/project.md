---
type: Project
title: nobeamer
description: 'A family of two Marp themes sharing one Markdown grammar: nobeamer.css
  (skeuomorphic, for live teaching) and nobeamer-swiss.css (Swiss design, for study
  material read as PDF).'
tags:
- project
resource: ../../
---

# nobeamer

A family of two Marp themes sharing one Markdown grammar: nobeamer.css (skeuomorphic, for live teaching) and nobeamer-swiss.css (Swiss design, for study material read as PDF).

## Decisions

- **Reusable Marp-to-Remotion workflow.** Build a reusable way to turn Marp decks into animated videos while preserving the visual identity of `nobeamer.css`. Keep shared motion behavior independent of slide titles, content, and layout details specific to a deck. Use `examples/bhaskara.marp.md` as an example and validation deck.
- **Video motion is independent of the theme's transitions.** The Remotion video has its own transitions and entrances. It ignores the Marp `transition` directive and the theme's CSS animations, which serve the HTML presentation. The theme still defines content and appearance.

## Sources

- Project description supplied at initialization.
