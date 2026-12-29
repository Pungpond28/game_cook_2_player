// Where things lie on each finished dish, and how the camera looks at it. Written by the studio (tools/studio, see docs/STUDIO.md), fine to edit by hand.
// Only what differs from the game's own placing is listed; an empty dish is exactly the built-in one.
//   view   { turn, pitch, zoom, panX, panY }  turn of the plate and height of the camera in radians, zoom 1 = fitted
//   pieces { name: { x, z, turn, tip, roll, size, off } }  x is to the right, z towards the diner; the height is always found by the game
//   more   [{ model, x, z, turn, tip, roll, size }]  extra models: an item id, or 'shape/part' for a file b_shape.glb
//   bare   true = nothing but the plate, the garnish and `more`
export const LAYOUT = {
  steak: {
    pieces: {
      rosemary: { x: -0.36 },
      fork: { z: -0.6 },
      knife: { x: -1.55, z: -0.21, turn: -0.541 },
      spears1: { x: 1.65, z: 1.01 },
      cherry3: { x: 0.91, z: 0.66 },
      cherry2: { x: 0.97, z: 1.06 },
    },
  },
  somtam: {
    view: { turn: 0, pitch: 1.38 },
  },
  tomyum: {
    view: { turn: 0, pitch: 1.38 },
  },
  krapao: {
    view: { turn: 2.443, zoom: 0.993 },
    pieces: {
      fork: { x: -2.5, z: 0.74, turn: 2.88 },
      spoon: { x: -2.17, z: 1.17, turn: 3.142 },
      prik_nam_pla: { x: 2.46 },
      side_cucumber: { x: -0.13 },
    },
  },
};
// Models brought in through the studio: item id -> { file, at }, the same rows as SCANS in assets.js.
export const IMPORTED = {
};
