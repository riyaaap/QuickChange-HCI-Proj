import { useState } from "react";
import { Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";
import { REHEARSAL_STEPS as se } from "../data";

export function RehearsalScreen({ onRevise: e }) {
  let [t, n] = useState(!1),
    [r, i] = useState([]),
    [a, o] = useState(
      "Boot heel caught on trouser hem. Try boots off while Alex prepares dress.",
    ),
    s = r.reduce((e, t) => e + se[t].actual, 0),
    c = se.find((e) => !r.includes(e.id)),
    l = () => {
      (n(!0), c && i([...r, c.id]));
    },
    u = (e, t, a) => {
      t ? (i(r.filter((t) => t !== e)), r.length === 1 && n(!1)) : a && l();
    };
  return (
    <main className="page">
      <PageIntro
        eyebrow="Rehearsal · Take 03"
        title="Time the change"
        detail="Tap the active task to finish it. Tap any completed task to unselect it."
        action={<span className="version-chip">4:18 PM</span>}
      />
      <section className="timer-panel">
        <div className="timer-ring">
          <span>
            {String(Math.floor(s / 60)).padStart(2, "0")}:
            {String(s % 60).padStart(2, "0")}
          </span>
          <small>
            {r.length === se.length ? "complete" : t ? "running" : "ready"}
          </small>
        </div>
        <div>
          <p className="eyebrow">Entrance window</p>
          <h2>0:40</h2>
          <p className={s > 40 ? "bad-text" : ""}>
            {s > 40 ? `${s - 40} sec over` : `${40 - s} sec remaining`}
          </p>
        </div>
      </section>
      <section className="run-list">
        {se.map((e) => {
          let t = r.includes(e.id),
            n = c?.id === e.id;
          return (
            <button
              key={e.id}
              className={`${t ? "done" : ""} ${n ? "active" : ""}`}
              onClick={() => u(e.id, t, n)}
              aria-pressed={t}
            >
              <span className="run-state">
                {t ? <Icon name="check" size={16} /> : e.id + 1}
              </span>
              <span className="run-name">
                <b>{e.name}</b>
                <small>{e.owner}</small>
              </span>
              <span className="run-time">
                <b>
                  {t
                    ? `0:${String(e.actual).padStart(2, "0")}`
                    : `~0:${String(e.estimate).padStart(2, "0")}`}
                </b>
                {t && e.actual > e.estimate && (
                  <small>+{e.actual - e.estimate}s</small>
                )}
                {t && <em>Tap to undo</em>}
              </span>
            </button>
          );
        })}
      </section>
      {c ? (
        <button className="primary-button timer-action" onClick={l}>
          <Icon name="timer" size={18} />
          {t ? `Finish “${c.name}”` : "Start rehearsal timer"}
        </button>
      ) : (
        <div className="take-complete">
          <Icon name="check" />
          <div>
            <b>Take recorded · 0:{s}</b>
            <p>Boots off took 4 seconds longer than planned.</p>
          </div>
        </div>
      )}
      <label className="note-field">
        <span>
          <Icon name="note" size={17} />
          {" Rehearsal note"}
        </span>
        <textarea value={a} onChange={(e) => o(e.target.value)} />
      </label>
      <button className="secondary-button" onClick={e}>
        <Icon name="spark" size={18} />
        Try suggested parallel plan
      </button>
    </main>
  );
}
