import type { Targets } from "../../data/types.ts";
import { calorieBalance } from "../../domain/dayReport.ts";
import type { CalorieStatus } from "../../domain/insights.ts";
import { useAnimatesIn } from "../../lib/arrival.ts";
import { cx } from "../../lib/cx.ts";
import { formatNumber } from "../../lib/format.ts";
import type { Side } from "../../lib/side.ts";
import { useSwipe } from "../../lib/useSwipe.ts";
import type { NutritionTotals } from "../../nutrition/types.ts";
import { Card } from "../../ui/Card";
import { CountUp } from "../../ui/CountUp";
import { IconAlert, IconCheck, IconChevronRight, IconShare } from "../../ui/icons";
import { BodyFigure } from "./BodyFigure.tsx";
import styles from "./CalorieHero.module.css";

interface Props {
  totals: NutritionTotals;
  targets: Targets;
  /** How the day stands, as a small tag beside the title. */
  status: CalorieStatus | null;
  /** Given when there are foods that would help: the "over" tag opens them. */
  onSeeIdeas?: () => void;
  /** Shows the share button in the corner; left out when there is nothing to share. */
  onShare?: () => void;
  /** Whether there is a day on that side, and going to it: the card is swiped from day to day. */
  canTurn: (side: Side) => boolean;
  onTurn: (side: Side) => void;
}

const STATUS = {
  over: { text: "Over goal", Icon: IconAlert },
  onTrack: { text: "On track", Icon: IconCheck },
} as const;

const PERCENT = 100;
/** A figure with more characters than this is set smaller on a narrow card. */
const SHORT_AMOUNT = 3;

/** The day's calories: how much is left, a body filling with what has been eaten, and the figures under it. */
export function CalorieHero({ totals, targets, status, onSeeIdeas, onShare, canTurn, onTurn }: Props) {
  const animates = useAnimatesIn();
  const swipe = useSwipe({ canTurn, onTurn });
  const { over, amount } = calorieBalance(totals.calories, targets.calories);
  const share = targets.calories > 0 ? totals.calories / targets.calories : 0;
  return (
    <Card tone="lead" padded={false} className={cx(styles.hero, over && styles.over, animates && "motion-rise", "swipe-area")} role="region" aria-label="Calories" {...swipe}>
      <div className={styles.top}>
        <header className={styles.head}>
          <span className={styles.title}>Calories</span>
          {status && <StatusTag status={status} onOpen={status === "over" ? onSeeIdeas : undefined} />}
          {onShare && (
            <button type="button" className={styles.share} onClick={onShare} aria-label="Share this day" title="Share this day">
              <IconShare aria-hidden />
            </button>
          )}
        </header>

        <div className={cx(styles.stage, "swipe-page")}>
          <p className={styles.left}>
            <span className={cx(styles.leftValue, formatNumber(amount).length > SHORT_AMOUNT && styles.long, "num")}><CountUp value={amount} /></span>
            <span className={styles.leftLabel}>{over ? "kcal over" : "kcal left"}</span>
          </p>
          <BodyFigure className={styles.figure} share={share} label={`${formatNumber(totals.calories)} of ${formatNumber(targets.calories)} calories eaten`} />
        </div>

        {/* The card's white rises into the colour in a wave, lowest where the body stands. */}
        <svg className={styles.wave} viewBox="0 0 362 46" preserveAspectRatio="none" aria-hidden>
          <path d="M0 14C40 2 100 2 148 16c38 12 58 26 104 26s74-28 110-32v36H0Z" />
        </svg>
      </div>

      <dl className={styles.figures}>
        <div className={cx(styles.fact, "swipe-page")}>
          <dt>Eaten</dt>
          <dd className="num"><CountUp value={totals.calories} /></dd>
        </div>
        <div className={cx(styles.fact, "swipe-page")}>
          <dt>Goal</dt>
          <dd className="num">{formatNumber(targets.calories)}</dd>
        </div>
        <div className={cx(styles.fact, "swipe-page")}>
          <dt>Used</dt>
          <dd className="num"><CountUp value={Math.round(share * PERCENT)} />%</dd>
        </div>
      </dl>
    </Card>
  );
}

/** "On track" or "Over goal" beside the title; over, it opens foods that would help when there are some. */
function StatusTag({ status, onOpen }: { status: CalorieStatus; onOpen?: () => void }) {
  const { text, Icon } = STATUS[status];
  const className = cx(styles.status, styles[status]);
  const content = <><Icon aria-hidden /> {text}{onOpen && <IconChevronRight className={styles.statusMore} aria-hidden />}</>;
  return onOpen ? (
    <button type="button" className={className} onClick={onOpen} aria-haspopup="dialog">{content}</button>
  ) : (
    <span className={className} role="status">{content}</span>
  );
}
