import { useState } from "react";
import { Avatar, Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";
import { TaskSheet } from "../components/TaskSheet";

export function SequenceScreen({
  bootsAssigned: e,
  setBootsAssigned: t,
  helperAssigned: n,
  setHelperAssigned: r,
  moved: i,
  goMap: a,
  planTasks: o,
  setPlanTasks: s,
}) {
  let [c, l] = useState(!1),
    [u, d] = useState(null),
    f = () =>
      d({
        id: `task-${Date.now()}`,
        name: "",
        assignees: ["Alex"],
        duration: 6,
        start: 20,
        mode: "parallel",
        instructions: "",
        custom: !0,
      }),
    p = (e) => {
      (s(
        o.some((t) => t.id === e.id)
          ? o.map((t) => (t.id === e.id ? e : t))
          : [...o, e],
      ),
        e.id === "boots" &&
          t(e.assignees.length === 1 && e.assignees[0] === "Maya"),
        e.id === "fasten" && r(e.assignees.includes("Alex")),
        d(null));
    },
    m = () => {
      let e = !n;
      (r(e),
        s(
          o.map((t) =>
            t.id === "fasten"
              ? {
                  ...t,
                  assignees: e ? ["Alex", "Sam"] : ["Sam"],
                  duration: e ? 9 : 12,
                }
              : t,
          ),
        ));
    },
    h = [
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
    ],
    g = (e) => {
      let t = e === "Sam" ? [16] : [];
      return o
        .filter((t) => t.assignees.includes(e))
        .sort((e, t) => e.start - t.start)
        .map((e) => {
          let n = t.findIndex((t) => t <= e.start);
          return (
            n === -1
              ? ((n = t.length), t.push(e.start + e.duration))
              : (t[n] = e.start + e.duration),
            {
              task: e,
              row: n,
            }
          );
        });
    };
  return (
    <main className="page">
      <PageIntro
        eyebrow="Maya · Change 04"
        title="Coat to red dress"
        detail="Exit SL after scene 4 · Enter US center"
        action={
          <span className="version-chip">
            Current · v{n || i || e ? "5" : "4"}
          </span>
        }
      />
      <div className="status-ribbon">
        <div>
          <span>Window</span>
          <b>0:40</b>
        </div>
        <div>
          <span>Planned</span>
          <b className={n && e ? "good" : "bad"}>{n && e ? "0:38" : "0:48"}</b>
        </div>
        <div>
          <span>Buffer</span>
          <b>{n && e ? "+0:02" : "−0:08"}</b>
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
        <button className="add-task-button" onClick={f}>
          <span>+</span>
          {" Add task"}
        </button>
      </div>
      <div className="timeline-head">
        <span>0:00</span>
        <span>0:10</span>
        <span>0:20</span>
        <span>0:30</span>
        <span>0:40</span>
      </div>
      <section className="lanes">
        {h.map((t) => {
          let r = g(t.name),
            i = Math.max(1, ...r.map(({ row: e }) => e + 1)),
            a = Math.max(88, 18 + i * 48);
          return (
            <div
              key={t.name}
              className="lane"
              style={{
                minHeight: a,
              }}
            >
              <div className="lane-person">
                <Avatar initials={t.initials} tone={t.tone} />
                <span>
                  <b>{t.name}</b>
                  <small>{t.role}</small>
                </span>
              </div>
              <div
                className="lane-track"
                style={{
                  minHeight: a,
                }}
              >
                {t.name === "Sam" && (
                  <div className="busy-block">
                    {"Joe · prop handoff "}
                    <span>until 0:16</span>
                  </div>
                )}
                {r.map(({ task: r, row: i }) => {
                  let a = (Math.min(r.start, 39) / 40) * 100,
                    o = Math.min(
                      Math.max((r.duration / 40) * 100, 20),
                      100 - a,
                    ),
                    s = t.name === "Sam" && r.id === "fasten" && !n;
                  return (
                    <button
                      key={`${t.name}-${r.id}`}
                      className={`task dynamic-task ${t.taskClass} ${s ? "task-conflict" : ""} ${r.id === "boots" && e ? "revised" : ""}`}
                      style={{
                        left: `${a}%`,
                        width: `${o}%`,
                        top: 10 + i * 48,
                      }}
                      onClick={() => d(r)}
                      aria-label={`Edit ${r.name}, assigned to ${r.assignees.join(" and ")}`}
                    >
                      <b>{r.name}</b>
                      <small>
                        {r.assignees.join(" + ")}
                        {s ? " · conflict" : ""}
                      </small>
                      <em>{r.duration}s</em>
                    </button>
                  );
                })}
                {r.length === 0 && t.name !== "Sam" && (
                  <span className="available-block">
                    Available for the full change window
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </section>
      <section className="task-manager">
        <div className="task-manager-heading">
          <div>
            <p className="eyebrow">Plan details</p>
            <h3>All tasks</h3>
          </div>
          <span>
            {o.length}
            {" steps"}
          </span>
        </div>
        {o.map((e, t) => (
          <button key={e.id} className="task-row" onClick={() => d(e)}>
            <span className="task-row-number">
              {String(t + 1).padStart(2, "0")}
            </span>
            <span className="task-row-main">
              <b>{e.name}</b>
              <small>
                {e.assignees.join(" + ")}
                {" ·"} {e.mode === "parallel" ? "alongside" : "in sequence"}
              </small>
            </span>
            <span className="task-row-time">
              0:{String(e.duration).padStart(2, "0")}
            </span>
            <span className="edit-label">Edit</span>
          </button>
        ))}
        <button className="add-task-row" onClick={f}>
          <span>+</span>Add another task
        </button>
      </section>
      <div className="recommendation">
        <Icon name="spark" size={20} />
        <div>
          <p className="eyebrow">{n ? "Plan improved" : "Suggested fix"}</p>
          <h3>
            {n
              ? "Alex covers the fastening overlap"
              : "Assign Alex to “Fasten dress”"}
          </h3>
          <p>
            {n
              ? "The crew conflict is cleared. Estimated time saved: 5 seconds."
              : "Alex is at Station A and available for the full change window."}
          </p>
        </div>
        <button onClick={m}>{n ? "Undo" : "Assign"}</button>
      </div>
      <button className="costume-link" onClick={a}>
        <span className="costume-icon">
          <Icon name="shirt" />
        </span>
        <span>
          <small>Costume & location</small>
          <b>
            {"Red dress · "}
            {i ? "Station A" : "Booth 2"}
          </b>
          <em>
            {i ? "3 sec travel" : "7 sec travel"}
            {" · zipper open, skirt pooled"}
          </em>
        </span>
        <Icon name="chevron" />
      </button>
      <button className="detail-toggle" onClick={() => l(!c)}>
        {c ? "Hide" : "Add"}
        {" preparation detail "}
        <span>{c ? "−" : "+"}</span>
      </button>
      {c && (
        <div className="detail-card">
          <Icon name="note" />
          <div>
            <b>Preparation note</b>
            <p>
              Dress on rolling rack, zipper fully open. Pool skirt clockwise and
              place red character shoes toe-out beneath bench.
            </p>
          </div>
        </div>
      )}
      {u && (
        <TaskSheet
          task={u}
          onClose={() => d(null)}
          onSave={p}
          onDelete={
            u.custom && o.some((e) => e.id === u.id)
              ? () => {
                  (s(o.filter((e) => e.id !== u.id)), d(null));
                }
              : void 0
          }
        />
      )}
    </main>
  );
}
