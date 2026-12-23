import { IconPlus } from "../ui/icons";
import styles from "./AddButton.module.css";

/** Phones: the one thing done most, in the middle of the bar, whichever tab is open. */
export function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <span className={styles.halo}>
      <button type="button" className={styles.add} onClick={onClick} aria-label="Add food">
        <IconPlus aria-hidden />
      </button>
    </span>
  );
}
