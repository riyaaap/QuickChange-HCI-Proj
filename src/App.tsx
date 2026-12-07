import { useEffect, useMemo, useState } from "react";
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
import { HelloWorld, StyleGuide } from "./StyleGuide";

const SCREENS = ["overview", "sequence", "map", "rehearsal", "tasks", "styles"];

/** Screen from the URL hash (#/map, #/styles …) so pages can be linked. */
function useHashScreen() {
  const read = () => window.location.hash.replace(/^#\/?/, "");
  const [hash, setHash] = useState(read);
  useEffect(() => {
    const onHash = () => setHash(read());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return hash;
}

function App() {
  const hash = useHashScreen();
  const screen = SCREENS.includes(hash) ? hash : "overview";
  const { plan, update, reset, status, devices } = usePlan();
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
        : screen === "styles"
          ? "Style guide"
          : NAV_ITEMS.find((item) => item.id === screen)?.label,
    [screen],
  );

  const goTo = (next: string) => {
    window.location.hash = next === "overview" ? "" : `/${next}`;
    if (next === "overview" && window.location.hash === "")
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    window.scrollTo({ top: 0, behavior: "smooth" });
    document
      .getElementById("main-content")
      ?.scrollTo({ top: 0, behavior: "smooth" });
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

  if (hash === "hello") return <HelloWorld />;

  return (
    <>
      <div className="preview-viewport">
        <div className="app-shell">
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <TopBar onTasks={() => goTo("tasks")} />
          <nav className="desktop-rail" aria-label="Sidebar navigation">
            <p>Tonight</p>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                className={screen === item.id ? "active" : ""}
                aria-current={screen === item.id ? "page" : undefined}
                onClick={() => goTo(item.id)}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </button>
            ))}
            <button
              className={screen === "tasks" ? "active" : ""}
              aria-current={screen === "tasks" ? "page" : undefined}
              onClick={() => goTo("tasks")}
            >
              <Icon name="user" size={18} />
              My tasks
            </button>
            <div className="rail-footer">
              <button
                className={screen === "styles" ? "active" : ""}
                aria-current={screen === "styles" ? "page" : undefined}
                onClick={() => goTo("styles")}
              >
                <Icon name="spark" size={18} />
                Style guide
              </button>
              <span
                className={`sync-status ${status}`}
                role="status"
                title={
                  status === "live" && devices > 0
                    ? `${devices} device${devices === 1 ? "" : "s"} connected`
                    : "Plan changes sync live between devices"
                }
              >
                <i aria-hidden="true" />
                {status === "live"
                  ? devices > 0
                    ? `${devices} device${devices === 1 ? "" : "s"} live`
                    : "Live sync on"
                  : status === "connecting"
                    ? "Connecting…"
                    : "Saved on this device"}
              </span>
            </div>
          </nav>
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
            {screen === "styles" && <StyleGuide />}
          </div>
          <BottomNav screen={screen} setScreen={goTo} />
        </div>
      </div>
      <PrintSheet plan={plan} sched={sched} />
    </>
  );
}

export default App;
