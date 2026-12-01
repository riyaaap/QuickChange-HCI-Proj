import { useMemo, useState } from "react";
import { Icon } from "./components/Icon";
import { BottomNav, TopBar } from "./components/Shell";
import { NAV_ITEMS } from "./data";
import { usePlan } from "./lib/planStore";
import { MapScreen } from "./screens/MapScreen";
import { MyTasksScreen } from "./screens/MyTasksScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { RehearsalScreen } from "./screens/RehearsalScreen";
import { SequenceScreen } from "./screens/SequenceScreen";

function App() {
  const [screen, setScreen] = useState("overview");
  const { plan, update } = usePlan();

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

  const setPlanTasks = (tasks: typeof plan.tasks) => update(() => ({ tasks }));

  return (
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
          {screen === "overview" && <OverviewScreen goTo={goTo} />}
          {screen === "sequence" && (
            <SequenceScreen
              bootsAssigned={
                plan.tasks.find((t) => t.id === "boots")?.assignees.length ===
                  1 &&
                plan.tasks.find((t) => t.id === "boots")?.assignees[0] ===
                  "Maya"
              }
              setBootsAssigned={(value: boolean) =>
                update((p) => ({
                  tasks: p.tasks.map((t) =>
                    t.id === "boots"
                      ? { ...t, assignees: value ? ["Maya"] : ["Maya", "Sam"] }
                      : t,
                  ),
                }))
              }
              helperAssigned={plan.tasks
                .find((t) => t.id === "fasten")
                ?.assignees.includes("Alex")}
              setHelperAssigned={(value: boolean) =>
                update((p) => ({
                  tasks: p.tasks.map((t) =>
                    t.id === "fasten"
                      ? {
                          ...t,
                          assignees: value ? ["Alex", "Sam"] : ["Sam"],
                          duration: value ? 9 : 12,
                        }
                      : t,
                  ),
                }))
              }
              moved={plan.dressStation !== "booth2"}
              goMap={() => goTo("map")}
              planTasks={plan.tasks}
              setPlanTasks={setPlanTasks}
            />
          )}
          {screen === "map" && (
            <MapScreen
              moved={plan.dressStation !== "booth2"}
              setMoved={(value: boolean) =>
                update(() => ({
                  dressStation: value ? "stationA" : "booth2",
                }))
              }
            />
          )}
          {screen === "rehearsal" && (
            <RehearsalScreen onRevise={applySuggestedPlan} />
          )}
          {screen === "tasks" && <MyTasksScreen goTo={goTo} />}
        </div>
        <BottomNav screen={screen} setScreen={goTo} />
      </div>
    </div>
  );
}

export default App;
