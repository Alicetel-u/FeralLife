// Four approved walk cels. Values are measured on their common 370 × 400 canvas.
export const MOKU_STRIDE = 220;
export const MOKU_POSES = Object.freeze([
  { name: 'walk_cycle_a', file: 'moku_walk_01.png', advance: 0, foot: 226 },
  { name: 'walk_cycle_pass_a', file: 'moku_pass_01.png', advance: 33, foot: 193 },
  { name: 'walk_cycle_b', file: 'moku_walk_03.png', advance: 110, foot: 231 },
  { name: 'walk_cycle_pass_b', file: 'moku_pass_02.png', advance: 162, foot: 179 }
]);

// Render-only: use travelled distance, not the animation clock, so a stop or a
// change in simulation speed cannot keep the feet cycling under a stationary cat.
export function sampleMokuWalk(previous, { x, y, xScale=1, yScale=1, artScale, direction, route, active, maxOffset=Infinity }) {
  if (!active || !(artScale > 0)) return null;
  const configured = previous && previous.route === route &&
    previous.direction === direction && previous.artScale === artScale;
  const dx = configured ? (x-previous.x)*xScale : 0;
  const dy = configured ? (y-previous.y)*yScale : 0;
  const delta = Math.hypot(dx,dy)/artScale;
  // A save/load, scene cut or viewport jump must not advance the gait.
  const continuous = configured && delta < MOKU_STRIDE*.84;
  const phase = continuous ? (previous.phase+delta)%MOKU_STRIDE : 0;
  const horizontal = continuous ? (delta > .0001 ?
    Math.max(0, dx*direction)/Math.hypot(dx,dy) : previous.horizontal) : 0;
  let frame = MOKU_POSES[0];
  for (const candidate of MOKU_POSES) if (candidate.advance <= phase) frame=candidate;
  // Keep the supporting shoe stable. Limit the correction in the actual game
  // so large sprites do not visibly jump on a cel change. Never shift sideways
  // on vertical routes.
  const offsetX = -Math.min((phase-frame.advance)*artScale*horizontal,maxOffset)*direction;
  return { x, y, artScale, direction, route, phase, horizontal, pose:frame.name, offsetX };
}
