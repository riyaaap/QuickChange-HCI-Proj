import { useMemo, useState } from "react";
import { Icon } from "./components/Icon";
import { BottomNav, TopBar } from "./components/Shell";
import { INITIAL_TASKS, NAV_ITEMS } from "./data";
import { MapScreen } from "./screens/MapScreen";
import { MyTasksScreen } from "./screens/MyTasksScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { RehearsalScreen } from "./screens/RehearsalScreen";
import { SequenceScreen } from "./screens/SequenceScreen";

function App() {
  const [screen, setScreen] = useState("overview");
  const [bootsAssigned, setBootsAssigned] = useState(false);
  const [helperAssigned, setHelperAssigned] = useState(false);
  const [dressMoved, setDressMoved] = useState(false);
  const [planTasks, setPlanTasks] = useState(INITIAL_TASKS);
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
  // and Alex joins Sam on the fastening step.
  const applySuggestedPlan = () => {
    setBootsAssigned(true);
    setHelperAssigned(true);
    setPlanTasks(
      planTasks.map((task) =>
        task.id === "boots"
          ? { ...task, assignees: ["Maya"] }
          : task.id === "fasten"
            ? { ...task, assignees: ["Alex", "Sam"], duration: 9 }
            : task,
      ),
    );
    goTo("sequence");
  };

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
              bootsAssigned={bootsAssigned}
              setBootsAssigned={setBootsAssigned}
              helperAssigned={helperAssigned}
              setHelperAssigned={setHelperAssigned}
              moved={dressMoved}
              goMap={() => goTo("map")}
              planTasks={planTasks}
              setPlanTasks={setPlanTasks}
            />
          )}
          {screen === "map" && (
            <MapScreen moved={dressMoved} setMoved={setDressMoved} />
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
