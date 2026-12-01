import { nodeById } from "../lib/backstage";
import type { Plan } from "../lib/planStore";
import { CHANGE_WINDOW, fmt, fmtSigned, type Schedule } from "../lib/schedule";

/** Crew instructions; hidden on screen, shown by the browser print layout. */
export function PrintSheet({ plan, sched }: { plan: Plan; sched: Schedule }) {
  const station = nodeById(plan.dressStation)?.label ?? plan.dressStation;
  const moved = plan.dressStation !== "booth2";
  return (
    <section className="print-sheet" aria-hidden="true">
      <header>
        <p>QuickChange · Crew instructions</p>
        <h1>Maya · Change 04 · Coat to red dress</h1>
        <p>
          <b>Current plan · Version {plan.version}</b> · printed{" "}
          {new Date().toLocaleString()}
        </p>
      </header>
      <dl>
        <dt>Exit / entrance</dt>
        <dd>Exit SL after scene 4 → Enter US center</dd>
        <dt>Red dress location</dt>
        <dd>
          {station}
          {moved ? " (revised)" : ""}
        </dd>
        <dt>Preparation note</dt>
        <dd>{plan.prepNote}</dd>
        <dt>Timing</dt>
        <dd>
          Window {fmt(CHANGE_WINDOW)} · planned {fmt(sched.finish)} · buffer{" "}
          {fmtSigned(sched.buffer)} · travel {sched.travel} sec
        </dd>
      </dl>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Task</th>
            <th>Who</th>
            <th>Time</th>
            <th>Instructions</th>
          </tr>
        </thead>
        <tbody>
          {[...sched.tasks]
            .sort((a, b) => a.start - b.start)
            .map((t, k) => (
              <tr key={t.id}>
                <td>{k + 1}</td>
                <td>{t.name}</td>
                <td>{t.assignees.join(" + ")}</td>
                <td>
                  {fmt(t.start)}–{fmt(t.end)}
                </td>
                <td>{t.instructions}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <p className="print-footer">
        Check the version number before each run · Version {plan.version}
      </p>
    </section>
  );
}
