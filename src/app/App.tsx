import { useEffect, useState } from "react";
import { onStorageError, useAppState } from "../data/store.ts";
import { reminderPlan } from "../domain/reminders.ts";
import { AddFood } from "../features/add/AddFood.tsx";
import { BodyScreen } from "../features/body/BodyScreen.tsx";
import { HistoryScreen } from "../features/history/HistoryScreen.tsx";
import { InsightsScreen } from "../features/insights/InsightsScreen.tsx";
import { Onboarding } from "../features/onboarding/Onboarding.tsx";
import { WhatsNewPopup } from "../features/releases/WhatsNewPopup.tsx";
import { ProfileScreen } from "../features/profile/ProfileScreen.tsx";
import { TodayScreen } from "../features/today/TodayScreen.tsx";
import { endInstantArrival } from "../lib/arrival.ts";
import { sideOf, type Side } from "../lib/side.ts";
import { gateFor, startSync, useSyncStatus, watchChanges } from "../sync/engine.ts";
import { syncConfigured } from "../sync/config.ts";
import { useLocalOnly } from "../sync/localMode.ts";
import { useSession } from "../sync/session.ts";
import { CoveredContext } from "../lib/covered.ts";
import { loadFoods } from "../nutrition/registry.ts";
import type { Food, MealType } from "../nutrition/types.ts";
import { useToast } from "../ui/Toast";
import { AccountScreen } from "./AccountScreen.tsx";
import { Dock } from "./Dock.tsx";
import { InstallSheet } from "./InstallSheet.tsx";
import { OpenProfileContext } from "./openProfile.ts";
import { saveReminderPlan } from "./reminderPush.ts";
import { NAV_ITEMS, type TabId } from "./navItems.ts";
import { Screen } from "./Screen.tsx";
import { SideNav } from "./SideNav.tsx";
import { UpdatePrompt } from "./UpdatePrompt.tsx";
import { useToday } from "./useToday.ts";
import styles from "./App.module.css";

interface AddRequest {
  meal: MealType | null;
  date: string;
  /** Set when the add page should open on a food, as when one was suggested. */
  food?: Food;
}

const tabPlace = (id: TabId) => NAV_ITEMS.findIndex((item) => item.id === id);

export function App() {
  const { ready, profile, settings } = useAppState();
  const toast = useToast();
  const today = useToday();
  const [tab, setTab] = useState<TabId>("today");
  const [from, setFrom] = useState<Side>("right");
  /** Null means "follow today". */
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [adding, setAdding] = useState<AddRequest | null>(null);
  const date = pickedDate ?? today;

  const session = useSession();
  const syncStatus = useSyncStatus();
  const localOnly = useLocalOnly();
  const gate = gateFor({ configured: syncConfigured(), session, syncStatus, localOnly });
  const userId = session?.user.id;
  const hasProfile = profile !== null;

  // Saving to the signed-in account: watch for changes once the data is loaded, and start whenever someone signs in.
  useEffect(() => {
    if (ready) watchChanges();
  }, [ready]);
  useEffect(() => {
    if (ready && userId) void startSync();
  }, [ready, userId]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hasProfile]);

  // The service worker reads what each reminder is for from this list; a restored backup or a new setting rewrites it.
  useEffect(() => {
    if (ready) saveReminderPlan(reminderPlan(settings.reminders, settings.waterReminders)).catch(() => undefined);
  }, [ready, settings.reminders, settings.waterReminders]);

  useEffect(() => onStorageError(() => toast("Couldn't save on this device. Free up some space and try again.", { tone: "error" })), [toast]);

  /** The first screen has been drawn: from here on animations play as usual, and the food data starts downloading in the background. */
  useEffect(() => {
    if (!ready) return;
    endInstantArrival();
    loadFoods().catch(() => undefined); // the Add sheet asks again, with a retry, if this did not work
  }, [ready]);

  const selectTab = (next: TabId) => {
    if (next !== tab) setFrom(sideOf(tabPlace(tab), tabPlace(next)));
    if (next === "today" && tab === "today") setPickedDate(null);
    setTab(next);
    window.scrollTo(0, 0);
  };
  const selectDate = (day: string) => setPickedDate(day === today ? null : day);
  const openDay = (day: string) => {
    selectDate(day);
    selectTab("today");
  };
  /** Adds go to the day on screen when that is Today's screen, otherwise to today. */
  const openAdd = (meal: MealType | null, food?: Food) => setAdding({ meal, food, date: tab === "today" ? date : today });

  return (
    <>
      {ready && gate !== "open" && <AccountScreen gate={gate} otherAccount={syncStatus.blocked?.kind === "mismatch" ? syncStatus.blocked.ownerEmail : undefined} />}
      {ready && gate === "open" && profile && (
        <>
          <SideNav active={tab} onSelect={selectTab} onAdd={() => openAdd(null)} />
          <main className={styles.main}>
            <CoveredContext.Provider value={adding !== null}>
              <OpenProfileContext.Provider value={() => selectTab("profile")}>
                <Screen key={tab} from={from}>
                  {tab === "today" && <TodayScreen profile={profile} date={date} today={today} onSelectDate={selectDate} onAdd={openAdd} />}
                  {tab === "history" && <HistoryScreen profile={profile} today={today} onOpenDay={openDay} />}
                  {tab === "insights" && <InsightsScreen profile={profile} today={today} onAdd={openAdd} />}
                  {tab === "body" && <BodyScreen profile={profile} today={today} />}
                  {tab === "profile" && <ProfileScreen profile={profile} today={today} />}
                </Screen>
              </OpenProfileContext.Provider>
            </CoveredContext.Provider>
          </main>
          <Dock active={tab} onSelect={selectTab} onAdd={() => openAdd(null)} />
          {adding && <AddFood date={adding.date} initialMeal={adding.meal} initialFood={adding.food} onClose={() => setAdding(null)} />}
          <UpdatePrompt />
        </>
      )}
      {ready && gate === "open" && !profile && <Onboarding />}
      {ready && gate === "open" && <WhatsNewPopup hasProfile={hasProfile} />}
      {ready && gate === "open" && <InstallSheet />}
    </>
  );
}
