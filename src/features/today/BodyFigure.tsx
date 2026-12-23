import { useEffect, useId, useState } from "react";
import { useAnimatesIn } from "../../lib/arrival.ts";
import { cx } from "../../lib/cx.ts";
import { bodyAt } from "./bodyShapes.ts";
import styles from "./BodyFigure.module.css";

interface Props {
  /** The share of the goal eaten: it fills the body (up to full) and gives it its build. */
  share: number;
  label: string;
  className?: string;
}

/** The top of the head and the soles of the feet: what the liquid travels between. */
const TOP = 3;
const BOTTOM = 198;
/** How far the surface rises and dips: a full body lifts by this much more, or a dip shows at the top of the head. */
const WAVE = 3;
/** One wave of the surface, drawn often enough to slide a whole wave sideways without showing an end. */
const SURFACE = `M-68 ${TOP}q17-5 34 0t34 0t34 0t34 0t34 0V${BOTTOM + 8}H-68Z`;
/** How soft the rounding of the body is, and how far the light and the shade reach in from its edges. */
const ROUNDING = { blur: 2.6, x: 2.6, y: 1.8 };

/**
 * A body that fills from the feet up, like a glass, and builds up as it fills. It does both as the screen appears and
 * eases to each new value.
 */
export function BodyFigure({ share, label, className }: Props) {
  const fillsIn = useAnimatesIn();
  const [shown, setShown] = useState(fillsIn ? 0 : share);
  const filled = Math.min(1, Math.max(0, shown));
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `body-${id}`;
  const roundId = `round-${id}`;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(share));
    return () => cancelAnimationFrame(frame);
  }, [share]);

  const outline = bodyAt(shown);
  const body = <path className={styles.part} d={outline} />;
  return (
    <svg className={cx(styles.figure, className)} viewBox="0 0 100 200" role="img" aria-label={label}>
      <defs>
        <clipPath id={clipId}>{body}</clipPath>
        {/* Shade down one side and light down the other, taken from the outline itself, so a flat shape looks round. */}
        <filter id={roundId} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={ROUNDING.blur} result="soft" />
          <feOffset in="soft" dx={-ROUNDING.x} dy={-ROUNDING.y} result="towardsLight" />
          <feComposite in="SourceAlpha" in2="towardsLight" operator="out" result="shadeSide" />
          <feFlood className={styles.shade} />
          <feComposite in2="shadeSide" operator="in" result="shade" />
          <feOffset in="soft" dx={ROUNDING.x} dy={ROUNDING.y} result="awayFromLight" />
          <feComposite in="SourceAlpha" in2="awayFromLight" operator="out" result="lightSide" />
          <feFlood className={styles.light} />
          <feComposite in2="lightSide" operator="in" result="light" />
          <feMerge>
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
          </feMerge>
        </filter>
      </defs>
      <g className={styles.empty}>{body}</g>
      <g clipPath={`url(#${clipId})`}>
        <g className={styles.level} style={{ transform: `translateY(${(1 - filled) * (BOTTOM - TOP + WAVE) - WAVE}px)`, opacity: filled > 0 ? 1 : 0 }}>
          <path className={styles.liquid} d={SURFACE} />
        </g>
      </g>
      <g filter={`url(#${roundId})`}>{body}</g>
    </svg>
  );
}
