// Each level: blocks as [x, width, height] stacked from the ground up by column,
// and lanterns to knock down. x is measured from the right edge of the screen.
const LEVELS = [
  {
    stones: 4,
    towers: [
      { x: 360, floors: [[0, 20, 110], [80, 20, 110], [0, 100, 18]], lantern: 50 },
    ],
  },
  {
    stones: 4,
    towers: [
      { x: 470, floors: [[0, 20, 90], [70, 20, 90], [0, 90, 16]], lantern: 45 },
      { x: 260, floors: [[0, 22, 150], [90, 22, 150], [0, 112, 18], [30, 20, 60], [70, 20, 60], [20, 80, 16]], lantern: 56 },
    ],
  },
  {
    stones: 5,
    towers: [
      { x: 560, floors: [[0, 20, 70], [60, 20, 70], [0, 80, 16]], lantern: 40 },
      { x: 420, floors: [[0, 24, 180], [100, 24, 180], [0, 124, 18], [20, 20, 80], [84, 20, 80], [10, 104, 16]], lantern: 62 },
      { x: 220, floors: [[0, 20, 120], [80, 20, 120], [0, 100, 18], [25, 20, 50], [55, 20, 50], [15, 70, 14]], lantern: 50 },
    ],
  },
];

// Turn a level description into positioned bodies for the current screen size.
function buildLevel(level, width, groundY) {
  const blocks = [];
  const lanterns = [];
  for (const tower of level.towers) {
    const left = width - tower.x;
    let topOfRow = groundY;
    let rowBottom = groundY;
    for (const [dx, w, h] of tower.floors) {
      // A wide piece sits on the tallest piece placed so far; an upright starts a new row.
      const isBeam = w > h;
      const y = isBeam ? topOfRow - h : rowBottom - h;
      if (isBeam) {
        topOfRow = y;
        rowBottom = y;
      } else {
        topOfRow = Math.min(topOfRow, y);
      }
      blocks.push({ x: left + dx, y, w, h, vx: 0, vy: 0, resting: true, broken: false });
    }
    lanterns.push({ x: left + tower.lantern, y: topOfRow - 14, r: 14, vx: 0, vy: 0, resting: true, broken: false });
  }
  return { blocks, lanterns };
}
