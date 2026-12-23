/** The side a new page comes in from, going from one place in a row of tabs to another. */
export type Side = "left" | "right";

export const sideOf = (from: number, to: number): Side => (to > from ? "right" : "left");
