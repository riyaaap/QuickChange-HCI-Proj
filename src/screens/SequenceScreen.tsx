import { useState } from "react";
import { Avatar, Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";
import { TaskSheet } from "../components/TaskSheet";
import { INITIAL_TASKS, type Task } from "../data";
import { nodeById } from "../lib/backstage";
import type { Plan } from "../lib/planStore";
import {
  CHANGE_WINDOW,
  COMMITMENTS,
  PERFORMER,
  fmt,
  fmtSigned,
  type Schedule,
} from "../lib/schedule";

const PEOPLE = [
  {
    name: "Maya",
    role: "Performer",
    initials: "MY",
    tone: "plum",
    taskClass: "task-maya",
  },
  {
    name: "Sam",
    role: "Dresser",
    initials: "SK",
    tone: "blue",
    taskClass: "task-sam",
  },
  {
    name: "Alex",
    role: "Helper",
    initials: "AD",
    tone: "gold",
    taskClass: "task-helper",
  },
];

type Block = {
  key: string;
  label: string;
  detail: string;
  from: number;
  to: number;
  kind: "busy" | "travel";
};

/** Has this task been changed from the starting plan? */
function isRevised(task: Task) {
  const original = INITIAL_TASKS.find((t) => t.id === task.id);
  if (!original) return !!task.custom;
  return (
    original.duration !== task.duration ||
    original.assignees.join() !== task.assignees.join()
  );
}

export function SequenceScreen({
  plan,
  sched,
  update,
  goMap,
}: {
  plan: Plan;
  sched: Schedule;
  update: (change: (p: Plan) => Partial<Plan>, bump?: boolean) => void;
  goMap: () => void;
}) {
  const [showDetail, setShowDetail] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const station = nodeById(plan.dressStation)?.label ?? plan.dressStation;
  const cols = Math.max(CHANGE_WINDOW, Math.ceil(sched.finish));
  const firstConflict = sched.conflicts[0];

  const newTask = () =>
    setEditing({
      id: `task-${Date.now()}`,
      name: "",
      assignees: ["Alex"],
      duration: 6,
      start: 20,
      mode: "parallel",
      instructions: "",
      custom: true,
    });

  const saveTask = (task: Task) => {
    update((p) => ({
      tasks: p.tasks.some((t) => t.id === task.id)
        ? p.tasks.map((t) => (t.id === task.id ? task : t))
        : [...p.tasks, task],
    }));
    setEditing(null);
  };

  const deleteTask = (id: string) => {
    update((p) => ({ tasks: p.tasks.filter((t) => t.id !== id) }));
    setEditing(null);
  };

  // Suggested fix: move the conflicting step off the busy person. If someone
  // else is already on it they keep it, otherwise Alex (free all window) does.
  const fixWith = (() => {
    if (!firstConflict) return null;
    const t = plan.tasks.find((x) => x.id === firstConflict.taskId);
    const rest = t?.assignees.filter((p) => p !== firstConflict.person) ?? [];
    return rest.length ? rest : ["Alex"];
  })();
  const applyFix = () => {
    if (!firstConflict || !fixWith) return;
    update((p) => ({
      tasks: p.tasks.map((t) =>
        t.id === firstConflict.taskId ? { ...t, assignees: fixWith } : t,
      ),
    }));
  };

  const blocksFor = (person: string): Block[] => {
    const blocks: Block[] = COMMITMENTS.filter((c) => c.person === person).map(
      (c) => ({
        key: c.label,
        label: c.label,
        detail: `until ${fmt(c.to)}`,
        from: c.from,
        to: c.to,
        kind: "busy",
      }),
    );
    if (person === PERFORMER) {
      if (sched.travelIn > 0)
        blocks.push({
          key: "walk-in",
          label: `Walk to ${station}`,
          detail: `${sched.travelIn}s`,
          from: 0,
          to: sched.travelIn,
          kind: "travel",
        });
      if (sched.travelOut > 0)
        blocks.push({
          key: "walk-out",
          label: "Walk to US center",
          detail: `${sched.travelOut}s`,
          from: sched.finish - sched.travelOut,
          to: sched.finish,
          kind: "travel",
        });
    }
    return blocks;
  };

  /** Stack overlapping items into rows so parallel work sits side by side. */
  const layout = (person: string) => {
    const rowsEnd: number[] = [];
    const items = [
      ...blocksFor(person).map((b) => ({ ...b, type: "block" as const })),
      ...sched.tasks
        .filter((t) => t.assignees.includes(person))
        .map((t) => ({
          task: t,
          from: t.start,
          to: t.end,
          type: "task" as const,
        })),
    ].sort((a, b) => a.from - b.from || (a.type === "block" ? -1 : 1));
    return items.map((item) => {
      let row = rowsEnd.findIndex((end) => end <= item.from);
      if (row === -1) {
        row = rowsEnd.length;
        rowsEnd.push(item.to);
      } else rowsEnd[row] = item.to;
      return { ...item, row };
    });
  };

  const span = (from: number, to: number) => ({
    gridColumn: `${Math.min(Math.floor(from), cols - 1) + 1} / span ${Math.max(1, Math.min(Math.round(to - from), cols - Math.floor(from)))}`,
  });

  return (
    <main className="page">
      <PageIntro
        eyebrow="Maya · Change 04"
        title="Coat to red dress"
        detail="Exit SL after scene 4 · Enter US center"
        action={<span className="version-chip">Current · v{plan.version}</span>}
      />
      <div className="status-ribbon" aria-live="polite">
        <div>
          <span>Window</span>
          <b>{fmt(CHANGE_WINDOW)}</b>
        </div>
        <div>
          <span>Planned</span>
          <b className={sched.buffer >= 0 ? "good" : "bad"}>
            {fmt(sched.finish)}
          </b>
        </div>
        <div>
          <span>Buffer</span>
          <b>{fmtSigned(sched.buffer)}</b>
        </div>
      </div>
      <div className="commitment-strip">
        <Icon name="route" size={18} />
        <div>
          <b>Sam before:</b>
          {" Joe prop handoff, 0:00–0:16"}
        </div>
        <span>then</span>
        <div>
          <b>After:</b>
          {" preset Jonah, at 0:42"}
        </div>
      </div>
      <div className="section-heading compact">
        <div>
          <p className="eyebrow">Sequence board</p>
          <h2>Tasks by person</h2>
        </div>
        <button className="add-task-button" onClick={newTask}>
          <span>+</span>
          {" Add task"}
        </button>
      </div>
      <div
        className="timeline-panel"
        role="region"
        aria-label="Sequence timeline, scrolls horizontally"
        tabIndex={0}
        style={{ ["--cols" as string]: cols }}
      >
        <div className="timeline-grid">
          <div className="timeline-head" aria-hidden="true">
            <span className="tick-spacer" />
            {Array.from(
              { length: Math.floor(cols / 10) + 1 },
              (_, k) => k * 10,
            ).map((sec) => (
              <span
                key={sec}
                className={sec >= cols ? "tick-end" : ""}
                style={{
                  gridColumn:
                    sec >= cols
                      ? `${cols + 1} / span 1`
                      : `${sec + 2} / span 9`,
                }}
              >
                {fmt(sec)}
              </span>
            ))}
          </div>
          <section className="lanes">
            {PEOPLE.map((person) => {
              const items = layout(person.name);
              const hasTasks = items.some((i) => i.type === "task");
              const rows = Math.max(1, ...items.map((i) => i.row + 1));
              const minHeight = Math.max(88, 20 + rows * 48);
              return (
                <div key={person.name} className="lane" style={{ minHeight }}>
                  <div className="lane-person">
                    <Avatar initials={person.initials} tone={person.tone} />
                    <span>
                      <b>{person.name}</b>
                      <small>{person.role}</small>
                    </span>
                  </div>
                  <div className="lane-track" style={{ minHeight }}>
                    {items.map((item) => {
                      const pos = {
                        ...span(item.from, item.to),
                        gridRow: item.row + 1,
                      };
                      if (item.type === "block")
                        return (
                          <div
                            key={item.key}
                            className={`busy-block ${item.kind === "travel" ? "travel-block" : ""}`}
                            style={pos}
                          >
                            {item.label + " "}
                            <span>{item.detail}</span>
                          </div>
                        );
                      const t = item.task;
                      const conflict = sched.conflicts.find(
                        (c) => c.person === person.name && c.taskId === t.id,
                      );
                      return (
                        <button
                          key={`${person.name}-${t.id}`}
                          className={`task dynamic-task ${person.taskClass} ${conflict ? "task-conflict" : ""} ${isRevised(t) ? "revised" : ""}`}
                          style={pos}
                          onClick={() =>
                            setEditing(
                              plan.tasks.find((x) => x.id === t.id) ?? null,
                            )
                          }
                          aria-label={`Edit ${t.name}, ${fmt(t.start)} to ${fmt(t.end)}, assigned to ${t.assignees.join(" and ")}${conflict ? `, conflicts with ${conflict.withLabel} by ${conflict.overlap} seconds` : ""}`}
                        >
                          <b>{t.name}</b>
                          <small>
                            {t.assignees.join(" + ")}
                            {conflict ? ` · conflict ${conflict.overlap}s` : ""}
                          </small>
                          <em>
                            {fmt(t.start)}–{fmt(t.end)}
                          </em>
                        </button>
                      );
                    })}
                    {!hasTasks &&
                      !COMMITMENTS.some((c) => c.person === person.name) && (
                        <span className="available-block">
                          Available for the full change window
                        </span>
                      )}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </div>
      <section className="task-manager">
        <div className="task-manager-heading">
          <div>
            <p className="eyebrow">Plan details</p>
            <h3>All tasks</h3>
          </div>
          <span>
            {plan.tasks.length}
            {" steps"}
          </span>
        </div>
        {plan.tasks.map((task, index) => (
          <button
            key={task.id}
            className="task-row"
            onClick={() => setEditing(task)}
          >
            <span className="task-row-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="task-row-main">
              <b>{task.name}</b>
              <small>
                {task.assignees.join(" + ")}
                {" ·"} {task.mode === "parallel" ? "alongside" : "in sequence"}
              </small>
            </span>
            <span className="task-row-time">
              0:{String(task.duration).padStart(2, "0")}
            </span>
            <span className="edit-label">Edit</span>
          </button>
        ))}
        <button className="add-task-row" onClick={newTask}>
          <span>+</span>Add another task
        </button>
      </section>
      <div className="recommendation" aria-live="polite">
        <Icon name="spark" size={20} />
        <div>
          <p className="eyebrow">
            {firstConflict ? "Suggested fix" : "Plan improved"}
          </p>
          <h3>
            {firstConflict && fixWith
              ? fixWith.join() === "Alex"
                ? `Assign Alex to “${firstConflict.taskName}”`
                : `Let ${fixWith.join(" + ")} take “${firstConflict.taskName}”`
              : "No crew conflicts"}
          </h3>
          <p>
            {firstConflict
              ? `${firstConflict.person} is busy with ${firstConflict.withLabel} until ${fmt(firstConflict.until)} (${firstConflict.overlap} sec overlap). Alex is at Station A and available for the full change window.`
              : `Every step fits each person’s commitments. Buffer against Maya’s ${CHANGE_WINDOW}-second window: ${fmtSigned(sched.buffer)}.`}
          </p>
        </div>
        {firstConflict && <button onClick={applyFix}>Assign</button>}
      </div>
      <button className="costume-link" onClick={goMap}>
        <span className="costume-icon">
          <Icon name="shirt" />
        </span>
        <span>
          <small>Costume & location</small>
          <b>
            {"Red dress · "}
            {station}
          </b>
          <em>
            {sched.travel} sec travel
            {" · zipper open, skirt pooled"}
          </em>
        </span>
        <Icon name="chevron" />
      </button>
      <button
        className="detail-toggle"
        onClick={() => setShowDetail(!showDetail)}
      >
        {showDetail ? "Hide" : "Add"}
        {" preparation detail "}
        <span>{showDetail ? "−" : "+"}</span>
      </button>
      {showDetail && (
        <div className="detail-card">
          <Icon name="note" />
          <div>
            <b>Preparation note</b>
            <p>{plan.prepNote}</p>
          </div>
        </div>
      )}
      {editing && (
        <TaskSheet
          task={editing}
          onClose={() => setEditing(null)}
          onSave={saveTask}
          onDelete={
            editing.custom && plan.tasks.some((t) => t.id === editing.id)
              ? () => deleteTask(editing.id)
              : undefined
          }
        />
      )}
    </main>
  );
}
