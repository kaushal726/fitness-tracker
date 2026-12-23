import { useState } from "react";
import type { IconType } from "react-icons";
import type { LastUsed } from "../../data/types.ts";
import { cx } from "../../lib/cx.ts";
import type { Food } from "../../nutrition/types.ts";
import { IconChevronDown, IconFlame, IconHeart, IconLeaf, IconMuscle, IconPlus, IconSparkles, IconStar, IconZap } from "../../ui/icons";
import { SectionHead, type HeadTone } from "./SectionHead.tsx";
import { SuggestionRows } from "./SuggestionRows.tsx";
import type { SectionKind, SuggestionSection as Section } from "./suggestions.ts";
import styles from "./SuggestionSection.module.css";

/** How many rows a section shows before "Show more": the page is long, and the first few are the ones that matter. */
const FIRST_ROWS = 4;
/** Their own record is what they came for: more of it shows at once. */
const FIRST_LIKELY_ROWS = 8;

const KINDS: Record<SectionKind, { Icon: IconType; tone: HeadTone; hint: string }> = {
  likely: { Icon: IconZap, tone: "green", hint: "What you usually have, and what fits the day" },
  pairs: { Icon: IconPlus, tone: "carbs", hint: "To complete the plate" },
  sabzi: { Icon: IconLeaf, tone: "fiber", hint: "The sabzis you eat most" },
  more: { Icon: IconHeart, tone: "fat", hint: "Your favourites and what you eat and drink most" },
  popular: { Icon: IconFlame, tone: "carbs", hint: "What most people eat" },
  protein: { Icon: IconMuscle, tone: "protein", hint: "To close today's protein gap" },
  moreSabzi: { Icon: IconLeaf, tone: "fiber", hint: "Other common ones" },
  light: { Icon: IconStar, tone: "green", hint: "Fewer calories, still filling" },
  change: { Icon: IconSparkles, tone: "protein", hint: "A change, different every day" },
};

interface Props {
  section: Section;
  addedFoodIds: Set<string>;
  onSelect: (food: Food, portion?: LastUsed) => void;
  onQuickAdd: (food: Food, portion: LastUsed) => void;
}

/** One list of suggested foods under a heading that says what it is and why; the rest of a long one is a tap away. */
export function SuggestionSection({ section, addedFoodIds, onSelect, onQuickAdd }: Props) {
  const [open, setOpen] = useState(false);
  const { Icon, tone, hint } = KINDS[section.kind];
  const first = section.kind === "likely" ? FIRST_LIKELY_ROWS : FIRST_ROWS;
  const hidden = Math.max(0, section.items.length - first);
  const items = open ? section.items : section.items.slice(0, first);
  return (
    <section className={styles.section} aria-label={section.title}>
      <SectionHead Icon={Icon} tone={tone} title={section.title} hint={hint} count={section.items.length} />
      <SuggestionRows items={items} addedFoodIds={addedFoodIds} onSelect={onSelect} onQuickAdd={onQuickAdd} />
      {hidden > 0 && (
        <button type="button" className={styles.more} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : `Show ${hidden} more`}
          <IconChevronDown className={cx(styles.chevron, open && styles.up)} aria-hidden />
        </button>
      )}
    </section>
  );
}
