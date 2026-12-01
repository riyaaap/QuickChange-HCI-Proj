import { useMemo, useState } from "react";
import { Icon } from "./components/Icon";
import { PrintSheet } from "./components/PrintSheet";
import { BottomNav, TopBar } from "./components/Shell";
import { NAV_ITEMS } from "./data";
import { usePlan } from "./lib/planStore";
import { schedule } from "./lib/schedule";
import { usePersistentState } from "./lib/usePersistentState";
import { MapScreen } from "./screens/MapScreen";
import { MyTasksScreen } from "./screens/MyTasksScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import {
  RehearsalScreen,
  type RehearsalEntry,
} from "./screens/RehearsalScreen";
import { SequenceScreen } from "./screens/SequenceScreen";

function App() {
  const [screen, setScreen] = useState("overview");
  const { plan, update, reset } = usePlan();
  const sched = useMemo(
    () => schedule(plan.tasks, plan.dressStation),
    [plan.tasks, plan.dressStation],
  );
  const [rehearsalNote, setRehearsalNote] = usePersistentState(
    "rehearsalNote",
    "Boot heel caught on trouser hem. Try boots off while Alex prepares dress.",
  );
  const [review, setReview] = usePersistentState<RehearsalEntry[]>(
    "rehearsalReview",
    [],
  );

  const screenLabel = useMemo(
    () =>
      screen === "tasks"
        ? "My tasks"
        : NAV_ITEMS.find((item) => item.id === screen)?.label,
    [screen],
  );

  const goTo = (next: string) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // "Try suggested parallel plan" from rehearsal: Maya starts the boots alone
  // and Alex takes the fastening step off Sam.
  const applySuggestedPlan = () => {
    update((p) => ({
      tasks: p.tasks.map((task) =>
        task.id === "boots"
          ? { ...task, assignees: ["Maya"] }
          : task.id === "fasten"
            ? { ...task, assignees: ["Alex"], duration: 9 }
            : task,
      ),
    }));
    goTo("sequence");
  };

  return (
    <>
      <div className="preview-viewport">
        <div className="app-shell">
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <TopBar onTasks={() => goTo("tasks")} />
          <div className="desktop-rail">
            <p>Tonight</p>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                className={screen === item.id ? "active" : ""}
                onClick={() => goTo(item.id)}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </button>
            ))}
            <button
              className={screen === "tasks" ? "active" : ""}
              onClick={() => goTo("tasks")}
            >
              <Icon name="user" size={18} />
              My tasks
            </button>
          </div>
          <div id="main-content" aria-label={screenLabel}>
            {screen === "overview" && (
              <OverviewScreen goTo={goTo} sched={sched} />
            )}
            {screen === "sequence" && (
              <SequenceScreen
                plan={plan}
                sched={sched}
                update={update}
                goMap={() => goTo("map")}
              />
            )}
            {screen === "map" && (
              <MapScreen plan={plan} sched={sched} update={update} />
            )}
            {screen === "rehearsal" && (
              <RehearsalScreen
                onRevise={applySuggestedPlan}
                note={rehearsalNote}
                setNote={setRehearsalNote}
                review={review}
                setReview={setReview}
              />
            )}
            {screen === "tasks" && (
              <MyTasksScreen
                goTo={goTo}
                version={plan.version}
                onReset={reset}
              />
            )}
          </div>
          <BottomNav screen={screen} setScreen={goTo} />
        </div>
      </div>
      <PrintSheet plan={plan} sched={sched} />
    </>
  );
}

export default App;
