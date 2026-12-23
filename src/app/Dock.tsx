import { useId } from "react";
import { cx } from "../lib/cx";
import { AddButton } from "./AddButton";
import { NAV_ITEMS, type TabId } from "./navItems";
import styles from "./Dock.module.css";

/** Profile is opened from the button in each screen's header, which leaves two places either side of Add. */
const DOCK_ITEMS = NAV_ITEMS.filter((item) => item.id !== "profile");
const BEFORE_ADD = DOCK_ITEMS.length / 2;

interface DockProps {
  active: TabId;
  onSelect: (tab: TabId) => void;
  onAdd: () => void;
}

/** Phones: a tinted bar whose top dips in the middle, with Add sitting down in the dip. */
export function Dock({ active, onSelect, onAdd }: DockProps) {
  const fill = `dock-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const places = DOCK_ITEMS.map(({ id, label, icon: Icon }) => (
    <button key={id} type="button" className={styles.tab} aria-current={id === active ? "page" : undefined} onClick={() => onSelect(id)}>
      <span className={styles.face}>
        {/* The current place is only a change of colour behind it, in a soft uneven shape. */}
        <svg className={styles.blob} viewBox="0 0 68 60" preserveAspectRatio="none" aria-hidden>
          <path d="M31 2C44-1 55 6 61 15s9 24 0 34S40 55 28 58 3 54 2 42s5-16 8-25S21 4 31 2Z" />
        </svg>
        <Icon className={styles.icon} aria-hidden />
        {label}
      </span>
    </button>
  ));
  return (
    <nav className={cx(styles.dock, "mobile-only")} aria-label="Main">
      <svg className={styles.wave} viewBox="0 0 390 100" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={styles.from} />
            <stop offset="1" className={styles.to} />
          </linearGradient>
        </defs>
        <path d="M0 34C0 17 14 6 38 6c46 0 80 24 112 33 15 4 30 6 45 6s30-2 45-6c32-9 66-33 112-33 24 0 38 11 38 28v66H0Z" fill={`url(#${fill})`} />
      </svg>
      <div className={styles.row}>
        {places.slice(0, BEFORE_ADD)}
        <span />
        {places.slice(BEFORE_ADD)}
      </div>
      <AddButton onClick={onAdd} />
    </nav>
  );
}
