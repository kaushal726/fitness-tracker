import { useRef, useState } from "react";
import { APP_NAME } from "../../app/brand";
import { useInstallPrompt } from "../../app/installPrompt";
import { accentOf, setAccent, useAccent } from "../../app/accent";
import { setTextSize, useTextSize, type TextSize } from "../../app/textSize";
import { setThemeChoice, useThemeChoice, type ThemeChoice } from "../../app/theme";
import { backupFileName, parseBackup } from "../../data/backup.ts";
import { exportBackup, resetAll, restoreBackup, saveSettings, useAppState } from "../../data/store.ts";
import type { Profile } from "../../data/types.ts";
import { bmi } from "../../domain/bmi.ts";
import { computePlan, goalDef } from "../../domain/goals.ts";
import { formatHour, MEAL_ORDER } from "../../domain/meals.ts";
import { formatVolume, waterGoal } from "../../domain/water.ts";
import { downloadBlob } from "../../lib/files.ts";
import { formatNumber } from "../../lib/format.ts";
import { copyText } from "../../lib/share.ts";
import { Avatar } from "../../ui/Avatar";
import { useConfirm } from "../../ui/Confirm";
import { IconBell, IconBook, IconClock, IconColor, IconDownload, IconDrops, IconFlame, IconInfo, IconLink, IconPalette, IconPhone, IconShare, IconText, IconTarget, IconTrash, IconUpload, IconWater } from "../../ui/icons";
import { MadeWithLove } from "../../ui/MadeWithLove";
import { Segmented } from "../../ui/Segmented";
import { SettingsGroup, SettingsRow } from "../../ui/SettingsList";
import { useToast } from "../../ui/Toast";
import { PlanPreview } from "../onboarding/PlanPreview.tsx";
import { useSession } from "../../sync/session.ts";
import { WhatsNewSection } from "../releases/WhatsNewSection.tsx";
import { ShareSheet } from "../share/ShareSheet.tsx";
import { WaterSheet } from "../water/WaterSheet.tsx";
import { RemindersSheet } from "./RemindersSheet.tsx";
import { AccentPicker } from "./AccentPicker.tsx";
import { AccountSection } from "./AccountSection.tsx";
import { AboutSheet } from "./AboutSheet.tsx";
import { CalorieTargetSheet } from "./CalorieTargetSheet.tsx";
import { DailyThought } from "./DailyThought.tsx";
import { EditProfileSheet } from "./EditProfileSheet.tsx";
import { MealTimesSheet } from "./MealTimesSheet.tsx";
import { MyFoodsSheet } from "./MyFoodsSheet.tsx";
import styles from "./profile.module.css";

type OpenSheet = "profile" | "target" | "meals" | "reminders" | "water" | "foods" | "share" | "about" | null;

const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function ProfileScreen({ profile, today }: { profile: Profile; today: string }) {
  const { settings, customFoods } = useAppState();
  const [open, setOpen] = useState<OpenSheet>(null);
  const theme = useThemeChoice();
  const textSize = useTextSize();
  const accent = useAccent();
  const install = useInstallPrompt();
  const session = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const plan = computePlan(profile, settings.customCalories);
  const water = waterGoal(profile, settings.customWaterGoalMl);
  const close = () => setOpen(null);

  const exportData = () => {
    downloadBlob(new Blob([JSON.stringify(exportBackup(), null, 2)], { type: "application/json" }), backupFileName());
    toast("Backup saved");
  };

  const importData = async (file: File | undefined) => {
    if (!file) return;
    const backup = parseBackup(await file.text());
    if (!backup) return toast("That file is not a backup from this app", { tone: "error" });
    const ok = await confirm({ title: "Replace your data?", message: "Everything in the app now is replaced by what is in the backup.", confirmLabel: "Replace" });
    if (!ok) return;
    restoreBackup(backup);
    toast("Backup restored");
  };

  const shareApp = async () => {
    const url = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title: APP_NAME, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    if (await copyText(url).catch(() => false)) toast("App link copied");
    else window.prompt("Copy the app link", url);
  };

  const erase = async () => {
    const ok = await confirm({ title: "Erase all data?", message: session ? "Your goal, your logs and your own foods are deleted from this phone and from your account. This cannot be undone." : "Your goal, your logs and your own foods are deleted from this device. This cannot be undone.", confirmLabel: "Erase everything", danger: true });
    if (ok) resetAll();
  };

  const mealTimes = MEAL_ORDER.map((m) => formatHour(settings.mealStartHours[m])).join(" · ");
  const reminderSummary = [settings.reminders.enabled && "Meals", settings.waterReminders.enabled && "Water"].filter(Boolean).join(" and ") || "Nudges to log meals and drink water";

  return (
    <>
      <div className={styles.layout}>
      <div className={styles.aside}>
        <header className={styles.who}>
          <Avatar name={profile.name} size={60} />
          <div className={styles.whoText}>
            <h1 className={styles.name}>{profile.name || "Your profile"}</h1>
            <p className={styles.meta}>{goalDef(profile.goal).label} · {profile.age} years · {Math.round(profile.weightKg * 10) / 10} kg · BMI {bmi(profile.weightKg, profile.heightCm).toFixed(1)}</p>
          </div>
        </header>
        <PlanPreview plan={plan} requestedWeeks={profile.weeks} />
      </div>

      <div className={styles.main}>
      <SettingsGroup label="Your plan">
        <SettingsRow icon={<IconTarget />} tone="green" title="Goal and body" subtitle="Weight, goal, activity" onClick={() => setOpen("profile")} />
        <SettingsRow icon={<IconFlame />} tone="amber" title="Daily calories" subtitle={plan.custom ? "Set by you" : "Calculated for you"} value={`${formatNumber(plan.targets.calories)} kcal`} onClick={() => setOpen("target")} />
        <SettingsRow icon={<IconClock />} tone="blue" title="Meal times" subtitle={mealTimes} onClick={() => setOpen("meals")} />
        <SettingsRow icon={<IconBell />} tone="amber" title="Reminders" subtitle={reminderSummary} value={settings.reminders.enabled || settings.waterReminders.enabled ? "On" : "Off"} onClick={() => setOpen("reminders")} />
        <SettingsRow icon={<IconWater />} tone="blue" title="Water" subtitle={water.custom ? `Set by you · one glass is ${settings.waterGlassMl} ml` : `From your weight · one glass is ${settings.waterGlassMl} ml`} value={formatVolume(water.ml)} onClick={() => setOpen("water")} />
        <SettingsRow icon={<IconDrops />} tone="blue" title="Show water on Today" subtitle="Adds the water card to the home screen" checked={settings.showWaterOnHome} onClick={() => saveSettings({ showWaterOnHome: !settings.showWaterOnHome })} />
        <SettingsRow icon={<IconBook />} tone="rose" title="My foods" subtitle="Foods you added yourself" value={customFoods.length ? String(customFoods.length) : undefined} onClick={() => setOpen("foods")} />
      </SettingsGroup>

      <WhatsNewSection />

      <AccountSection />

      <SettingsGroup label="Share">
        <SettingsRow icon={<IconLink />} tone="green" title="Share app" subtitle={`Send a link to ${APP_NAME}`} onClick={shareApp} />
        <SettingsRow icon={<IconShare />} tone="blue" title="Share your progress" subtitle="Today as a picture, a month as a report" onClick={() => setOpen("share")} />
      </SettingsGroup>

      <SettingsGroup label="Appearance">
        <div className={styles.themeRow}>
          <div className={styles.themeHead}>
            <span className={styles.themeTile} aria-hidden><IconPalette /></span>
            <span className={styles.themeLabel}>Theme</span>
          </div>
          <Segmented label="Theme" value={theme} onChange={setThemeChoice} options={THEMES} />
        </div>
        <div className={styles.themeRow}>
          <div className={styles.themeHead}>
            <span className={styles.themeTile} aria-hidden><IconColor /></span>
            <span className={styles.themeLabel}>Color</span>
            <span className={styles.themeValue}>{accentOf(accent).label}</span>
          </div>
          <AccentPicker value={accent} onChange={setAccent} />
        </div>
        <div className={styles.themeRow}>
          <div className={styles.themeHead}>
            <span className={styles.themeTile} aria-hidden><IconText /></span>
            <span className={styles.themeLabel}>Text size</span>
          </div>
          <Segmented label="Text size" value={textSize} onChange={setTextSize} options={TEXT_SIZES} />
        </div>
      </SettingsGroup>

      <SettingsGroup label="Your data">
        <SettingsRow icon={<IconDownload />} title="Export backup" subtitle="Save everything as a file" onClick={exportData} />
        <SettingsRow icon={<IconUpload />} title="Import backup" subtitle="Restore from a backup file" onClick={() => fileInput.current?.click()} />
        {install && <SettingsRow icon={<IconPhone />} title="Install app" subtitle="Add it to your home screen" onClick={() => void install()} />}
        <SettingsRow icon={<IconTrash />} title="Erase all data" subtitle="Start over on this device" danger onClick={erase} />
      </SettingsGroup>
      <input ref={fileInput} type="file" accept="application/json,.json" className={styles.hiddenInput} onChange={(e) => { void importData(e.target.files?.[0]); e.target.value = ""; }} />

      <SettingsGroup>
        <SettingsRow icon={<IconInfo />} title={`About ${APP_NAME}`} subtitle="How the numbers work, and your privacy" onClick={() => setOpen("about")} />
      </SettingsGroup>
      </div>
      </div>

      <footer className={styles.footer}>
        <DailyThought today={today} />
        <MadeWithLove />
        <p className={styles.version}>{APP_NAME} · Version {__APP_VERSION__}</p>
      </footer>

      {open === "profile" && <EditProfileSheet profile={profile} onClose={close} />}
      {open === "target" && <CalorieTargetSheet profile={profile} settings={settings} onClose={close} />}
      {open === "meals" && <MealTimesSheet settings={settings} onClose={close} />}
      {open === "water" && <WaterSheet date={today} onClose={close} />}
      {open === "reminders" && <RemindersSheet settings={settings} onClose={close} />}
      {open === "foods" && <MyFoodsSheet onClose={close} />}
      {open === "share" && <ShareSheet profile={profile} today={today} onClose={close} />}
      {open === "about" && <AboutSheet onClose={close} />}
    </>
  );
}
