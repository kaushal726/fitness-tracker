import type { ReactNode } from "react";
import { useAnimatesIn } from "../lib/arrival.ts";
import { cx } from "../lib/cx.ts";
import type { Side } from "../lib/side.ts";
import styles from "./Screen.module.css";

/** One tab's page. It slides in from its tab's side when it appears, except the first one when the app starts. */
export function Screen({ from, children }: { from: Side; children: ReactNode }) {
  const animated = useAnimatesIn();
  return <div className={cx(styles.content, animated && `motion-from-${from}`)}>{children}</div>;
}
