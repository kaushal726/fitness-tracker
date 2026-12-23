/* The body on the calorie card. It starts very thin, fills out into muscle with every tenth of the goal that is eaten,
 * and grows heavy past the goal. Every build is the right half of a person, reflected for the left, and all of them use
 * the same curves so the browser can ease one into another. It is told by its shape alone: no lines are drawn on it. */
import { OVER_TOLERANCE } from "../../domain/dayVerdict.ts";

type Point = readonly [number, number];
/** A curve's two control points and where it ends. */
type Curve = readonly [Point, Point, Point];
/** The share of the goal that makes one step of change. */
const STEP = 0.1;
/** Each step past the goal adds this much of the way from fit to heavy. */
const HEAVINESS_PER_STEP = 0.2;

const WIDTH = 100;
/** The top of the head, where every outline starts and ends. */
const CROWN: Point = [50, 3];

const mirror = ([x, y]: Point): Point => [WIDTH - x, y];
const at = ([x, y]: Point) => `${x} ${y}`;

/** A whole outline from its right half, drawn down from the crown: the left half is its reflection, drawn back up. */
function outline(half: readonly Curve[]): string {
  const right = half.map(([a, b, end]) => `C${at(a)} ${at(b)} ${at(end)}`);
  const left = half
    .map(([a, b], i) => `C${at(mirror(b))} ${at(mirror(a))} ${at(mirror(i === 0 ? CROWN : half[i - 1][2]))}`)
    .reverse();
  return `M${at(CROWN)}${right.join("")}${left.join("")}Z`;
}

/* In order: skull, jaw, neck, slope of the shoulder, shoulder, upper arm, forearm, hand, thumb, wrist, inner forearm,
 * inner upper arm, chest to waist, waist to hip, thigh, knee and calf, ankle, foot, sole, inner ankle, inner calf,
 * inner knee, inner thigh. */
const SLIM: readonly Curve[] = [
  [[55.5, 3], [59, 8], [59, 15]],
  [[59, 22], [55, 27], [53, 29.5]],
  [[53, 32], [53, 34], [53.5, 37]],
  [[56, 41], [62, 41], [67, 43.5]],
  [[71, 46], [72, 50], [71.5, 58]],
  [[72, 68], [73.5, 80], [74.5, 86]],
  [[76, 94], [77, 104], [78, 114]],
  [[80, 119], [81, 126], [78.5, 130]],
  [[75.5, 130], [74, 126], [74.5, 120]],
  [[74.6, 118], [74.8, 116], [74.5, 113]],
  [[73, 104], [72, 94], [71.5, 86]],
  [[70, 76], [67.5, 66], [66, 58]],
  [[64.5, 68], [56, 82], [56.5, 92]],
  [[57, 98], [61, 101], [61, 108]],
  [[60, 122], [56.5, 138], [57, 148]],
  [[59.5, 154], [57.5, 166], [56, 176]],
  [[55.5, 182], [55.5, 186], [56, 189]],
  [[58, 192], [62, 195], [59.5, 197]],
  [[57, 198.5], [54, 198], [53, 196]],
  [[53, 192], [53.2, 189], [53.2, 186]],
  [[52.8, 176], [53, 166], [53.5, 156]],
  [[55, 152], [54, 148], [53.8, 144]],
  [[53.5, 132], [51.5, 118], [50, 110]],
];

const FIT: readonly Curve[] = [
  [[56.5, 3], [60.5, 8], [60.5, 15]],
  [[60.5, 22], [57.5, 27], [55.5, 29.5]],
  [[55.5, 32], [56, 33], [57, 35]],
  [[61, 39], [68, 39], [74, 42]],
  [[83, 43], [87, 51], [85, 62]],
  [[88, 68], [88, 79], [85, 87]],
  [[90, 93], [89, 103], [87.5, 114]],
  [[90, 119], [90, 126], [87, 130]],
  [[84, 131], [82, 127], [82, 121]],
  [[82, 118], [82, 116], [81.5, 113]],
  [[79, 105], [76, 97], [76, 87]],
  [[72, 80], [72, 70], [71, 61]],
  [[74, 70], [63, 80], [62.5, 92]],
  [[62, 98], [66, 101], [67, 108]],
  [[73, 122], [69, 136], [63, 148]],
  [[68, 156], [68, 165], [62, 177]],
  [[60, 182], [59.5, 186], [59.5, 189]],
  [[62, 192], [66, 195], [63, 197]],
  [[60, 198.5], [55, 198], [53.5, 196]],
  [[53.5, 192], [54, 189], [54, 186]],
  [[51, 176], [50.5, 165], [52.5, 155]],
  [[54, 152], [53.5, 148], [52.5, 144]],
  [[50.5, 132], [50.5, 118], [50, 110]],
];

const FAT: readonly Curve[] = [
  [[59, 3], [65, 8], [65, 17]],
  [[66, 26], [63, 31], [59, 32.5]],
  [[60.5, 34], [61.5, 35.5], [63, 37]],
  [[67, 38], [74, 40], [79, 45]],
  [[87, 49], [91, 57], [91, 66]],
  [[94, 74], [96, 82], [95, 90]],
  [[98, 98], [98, 107], [97, 115]],
  [[99.5, 120], [99.5, 126], [97, 130]],
  [[94, 132], [91, 128], [92, 122]],
  [[92, 119], [92, 117], [91.5, 114]],
  [[91, 106], [90, 98], [88, 90]],
  [[85, 84], [81, 77], [78, 69]],
  [[80, 78], [87.5, 90], [87.5, 104]],
  [[87.5, 115], [83, 121], [77, 123]],
  [[82, 133], [75, 142], [70, 148]],
  [[74, 156], [73, 166], [66, 176]],
  [[63, 182], [62, 186], [62, 189]],
  [[65, 192], [70, 195], [66, 197]],
  [[62, 198.5], [56, 198], [54, 196]],
  [[53.5, 192], [54, 189], [54, 186]],
  [[51.5, 176], [51.5, 166], [53, 156]],
  [[54, 152], [53, 148], [52, 144]],
  [[50.5, 138], [50.5, 132], [50, 128]],
];

/** A build part of the way from one to another. */
function between(a: readonly Curve[], b: readonly Curve[], part: number): Curve[] {
  const along = (from: number, to: number) => Math.round((from + (to - from) * part) * 100) / 100;
  return a.map((curve, i) => curve.map(([x, y], j) => [along(x, b[i][j][0]), along(y, b[i][j][1])] as const) as unknown as Curve);
}

/** The body's outline for a share of the goal eaten (1 is all of it). It changes in steps, so each is one you can see. */
export function bodyAt(share: number): string {
  // A hair over, so that 0.7 counts as seven tenths and not as six.
  const step = Math.floor(share / STEP + 1e-6) * STEP;
  const built = Math.min(1, Math.max(0, step));
  const heaviness = share > OVER_TOLERANCE ? Math.min(1, (Math.floor((share - OVER_TOLERANCE) / STEP) + 1) * HEAVINESS_PER_STEP) : 0;
  return outline(heaviness > 0 ? between(FIT, FAT, heaviness) : between(SLIM, FIT, built));
}
