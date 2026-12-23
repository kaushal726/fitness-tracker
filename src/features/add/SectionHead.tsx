import type { IconType } from "react-icons";
import { cx } from "../../lib/cx.ts";
import styles from "./SectionHead.module.css";

export type HeadTone = "green" | "protein" | "carbs" | "fat" | "fiber";

interface Props {
  Icon: IconType;
  tone: HeadTone;
  title: string;
  /** Why these are here, in a few words. */
  hint: string;
  count: number;
}

/** The heading of one list on the add page. */
export function SectionHead({ Icon, tone, title, hint, count }: Props) {
  return (
    <header className={styles.head}>
      <span className={cx(styles.chip, styles[tone])} aria-hidden><Icon /></span>
      <div className={styles.text}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.hint}>{hint}</p>
      </div>
      <span className={cx(styles.count, "num")}>{count}</span>
    </header>
  );
}
