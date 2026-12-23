import { useEffect, useState } from "react";
import { useAnimatesIn } from "../../lib/arrival.ts";
import { cx } from "../../lib/cx.ts";
import { formatNumber } from "../../lib/format.ts";
import { CountUp } from "../../ui/CountUp";
import { IconCheck } from "../../ui/icons";
import styles from "./MacroTile.module.css";

export interface MacroAlert {
  /** A few words on what is off: "123 g short". */
  text: string;
  /** Given when there are foods that would help: the tile opens them. */
  onOpen?: () => void;
}

interface Props {
  label: string;
  tone: "protein" | "carbs" | "fat" | "fiber";
  /** Grams eaten. */
  value: number;
  /** Grams the day asks for. */
  target: number;
  /** Something about this nutrient worth a look: the tile says so in its own place and can open help. */
  alert?: MacroAlert;
}

/** One nutrient on a tile that fills from the bottom: empty at nothing, full at the goal, and it stays full past it. */
export function MacroTile({ label, tone, value, target, alert }: Props) {
  const animates = useAnimatesIn();
  const share = target > 0 ? Math.min(1, value / target) : 0;
  const reached = target > 0 && value >= target;
  const [filled, setFilled] = useState(animates ? 0 : share);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setFilled(share));
    return () => cancelAnimationFrame(frame);
  }, [share]);

  const content = (
    <>
      <span className={styles.fill} style={{ transform: `translateY(${(1 - filled) * 100}%)`, visibility: filled > 0 ? "visible" : "hidden" }} aria-hidden>
        <svg viewBox="0 0 80 9" preserveAspectRatio="none">
          <path d="M0 5C13 0 27 0 40 5s27 5 40 0v4H0Z" />
        </svg>
      </span>
      <span className={styles.text}>
        <span className={cx(styles.percent, "num")}>
          {reached ? <IconCheck className={cx(styles.check, animates && "motion-pop")} aria-label="Goal reached" /> : `${Math.min(99, Math.floor(share * 100))}%`}
        </span>
        <span className={cx(styles.value, "num")}>
          <CountUp value={value} /> g
        </span>
        <span className={styles.label}>{label}</span>
        <span className={cx(styles.of, "num")}>{alert ? alert.text : `of ${formatNumber(target)} g`}</span>
      </span>
    </>
  );
  return (
    <li className={cx(styles.tile, styles[tone], alert && styles.alert)}>
      {alert?.onOpen ? (
        <button type="button" className={styles.inner} onClick={alert.onOpen} aria-haspopup="dialog" aria-label={`${label}: ${alert.text}. See foods that help`}>{content}</button>
      ) : (
        <span className={styles.inner}>{content}</span>
      )}
    </li>
  );
}
