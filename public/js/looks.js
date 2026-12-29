// Colours, light, table and background. Written by the studio (tools/studio, see docs/STUDIO.md), fine to edit by hand.
// Only what differs from the game's own look is listed; empty = exactly the built-in one.
//   a tone { pick: '#rrggbb', mix, mean, hue, sat, light, contrast, gloss }  see tone.js
//   all    { items: { ingredient: tone }, tools: { tool: tone } }  everywhere in the game
//   <dish> { light, back, table: tone, tones: { piece on the plate: tone }, props: { name: { x, z, turn, size, off } }, things: [{ model, x, z, turn, tip, roll, size, at }] }
export const LOOKS = {
  all: {
    items: {
      basil: { light: 1.33, sat: 1.06 },
      chili: { light: 0.52 },
      shrimp: { light: 0.7, sat: 0.9 },
    },
  },
  somtam: {
    table: { light: 0.62, sat: 1 },
  },
  mango_rice: {
    table: { pick: '#98552a', mix: 0.92, mean: 0.1, light: 1.15 },
  },
  tomyum: {
    table: { pick: '#84501f', mix: 0.92, mean: 0.1, light: 1 },
  },
  kai_jiao: {
    table: { pick: '#7c4a26', mix: 0.92, mean: 0.1, light: 1 },
  },
  padthai: {
    table: { pick: '#8a5230', mix: 0.92, mean: 0.1, light: 1 },
  },
  padthai_river: {
    table: { pick: '#75492f', mix: 0.92, mean: 0.1, light: 1 },
  },
  krapao: {
    table: { pick: '#80502f', mix: 0.92, mean: 0.1, sat: 1.35, light: 1.1 },
  },
  khao_pad: {
    table: { pick: '#854f2c', mix: 0.92, mean: 0.1, sat: 1.35, light: 1.1 },
  },
};
