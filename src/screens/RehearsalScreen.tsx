import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";
import { REHEARSAL_STEPS as se } from "../data";
import { CHANGE_WINDOW, fmt } from "../lib/schedule";

export type RehearsalEntry = {
  id: string;
  name: string;
  recorded: number | null; // seconds measured by the timer
  corrected: number | null; // seconds entered afterwards
};

export function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

export function RehearsalScreen({
  onRevise: e,
  note,
  setNote,
  review,
  setReview,
}) {
  // startedAt: ms timestamp of the run start; marks: ms timestamp each task finished
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [marks, setMarks] = useState<(number | null)[]>(() =>
    se.map(() => null),
  );
  const [corrections, setCorrections] = useState<Record<number, string>>({});
  const running = startedAt !== null && marks.some((m) => m === null);
  const now = useNow(running);
  const elapsed =
    startedAt === null
      ? 0
      : Math.floor(
          ((running ? now : Math.max(...marks.map((m) => m ?? 0))) -
            startedAt) /
            1000,
        );
  const remaining = CHANGE_WINDOW - elapsed;
  const current = se.find((t) => marks[t.id] === null);
  const recorded = (id: number) => {
    const m = marks[id];
    if (m === null || startedAt === null) return null;
    const prev = marks
      .slice(0, id)
      .filter((x): x is number => x !== null)
      .reduce((a, b) => Math.max(a, b), startedAt);
    return Math.max(0, Math.round((m - prev) / 1000));
  };
  const start = () => {
    setStartedAt(Date.now());
    setMarks(se.map(() => null));
    setCorrections({});
  };
  const finish = (id: number) =>
    setMarks((ms) => ms.map((m, k) => (k === id ? Date.now() : m)));
  const undo = (id: number) =>
    setMarks((ms) => ms.map((m, k) => (k === id ? null : m)));
  const saveReview = () =>
    setReview(
      se.map((t) => ({
        id: String(t.id),
        name: t.name,
        recorded: recorded(t.id),
        corrected:
          corrections[t.id] !== undefined && corrections[t.id] !== ""
            ? Number(corrections[t.id])
            : null,
      })),
    );
  const done = startedAt !== null && !current;
  return (
    <main className="page">
      <PageIntro
        eyebrow="Rehearsal · Take 03"
        title="Time the change"
        detail="Start the timer, then tap the active task when it finishes. Tap a completed task to undo it."
        action={<span className="version-chip">4:18 PM</span>}
      />
      <section className="timer-panel" aria-live="polite">
        <div className="timer-ring">
          <span>
            {String(Math.floor(elapsed / 60)).padStart(2, "0")}:
            {String(elapsed % 60).padStart(2, "0")}
          </span>
          <small>{done ? "complete" : running ? "running" : "ready"}</small>
        </div>
        <div>
          <p className="eyebrow">Entrance window</p>
          <h2>{fmt(CHANGE_WINDOW)}</h2>
          <p className={remaining < 0 ? "bad-text" : ""}>
            {elapsed} sec elapsed ·{" "}
            {remaining < 0
              ? `${-remaining} sec over`
              : `${remaining} sec remaining`}
          </p>
        </div>
      </section>
      <section className="run-list">
        {se.map((t) => {
          const isDone = marks[t.id] !== null;
          const isActive = running && current?.id === t.id;
          const rec = recorded(t.id);
          return (
            <button
              key={t.id}
              className={`${isDone ? "done" : ""} ${isActive ? "active" : ""}`}
              onClick={() =>
                isDone ? undo(t.id) : isActive ? finish(t.id) : undefined
              }
              aria-pressed={isDone}
              aria-label={
                isDone
                  ? `${t.name} recorded at ${rec} seconds. Activate to undo.`
                  : isActive
                    ? `Finish ${t.name}`
                    : t.name
              }
            >
              <span className="run-state">
                {isDone ? <Icon name="check" size={16} /> : t.id + 1}
              </span>
              <span className="run-name">
                <b>{t.name}</b>
                <small>{t.owner}</small>
              </span>
              <span className="run-time">
                <b>
                  {isDone
                    ? `0:${String(rec).padStart(2, "0")}`
                    : `~0:${String(t.estimate).padStart(2, "0")}`}
                </b>
                {isDone && rec > t.estimate && (
                  <small>+{rec - t.estimate}s</small>
                )}
                {isDone && <em>Tap to undo</em>}
              </span>
            </button>
          );
        })}
      </section>
      {!running && !done && (
        <button className="primary-button timer-action" onClick={start}>
          <Icon name="timer" size={18} />
          Start {CHANGE_WINDOW}-second rehearsal
        </button>
      )}
      {running && current && (
        <button
          className="primary-button timer-action"
          onClick={() => finish(current.id)}
        >
          <Icon name="timer" size={18} />
          {`Finish “${current.name}”`}
        </button>
      )}
      {done && (
        <div className="take-complete">
          <Icon name="check" />
          <div>
            <b>Take recorded · {fmt(elapsed)}</b>
            <p>
              {remaining < 0
                ? `${-remaining} seconds over the entrance window.`
                : `${remaining} seconds to spare.`}{" "}
              <button
                className="text-button"

                onClick={start}
              >
                Run again
              </button>
            </p>
          </div>
        </div>
      )}
      <section className="task-manager" aria-label="Corrected durations">
        <div className="task-manager-heading">
          <div>
            <p className="eyebrow">Adjust timings</p>
            <h3>Corrected durations</h3>
          </div>
        </div>
        {se.map((t) => (
          <label key={t.id} className="task-row static-row">
            <span className="task-row-number">
              {String(t.id + 1).padStart(2, "0")}
            </span>
            <span className="task-row-main">
              <b>{t.name}</b>
              <small>
                Recorded {recorded(t.id) ?? "—"}s · estimate {t.estimate}s
              </small>
            </span>
            <input
              type="number"
              min="0"
              max="120"
              inputMode="numeric"
              aria-label={`Corrected duration for ${t.name}, seconds`}
              placeholder="sec"
              value={corrections[t.id] ?? ""}
              onChange={(ev) =>
                setCorrections((c) => ({ ...c, [t.id]: ev.target.value }))
              }
              className="duration-input"
            />
          </label>
        ))}
      </section>
      <label className="note-field">
        <span>
          <Icon name="note" size={17} />
          {" Rehearsal note"}
        </span>
        <textarea value={note} onChange={(ev) => setNote(ev.target.value)} />
      </label>
      <button className="secondary-button" onClick={saveReview}>
        <Icon name="check" size={18} />
        Save to rehearsal review
      </button>
      {review.length > 0 && (
        <section className="task-manager" aria-label="Rehearsal review">
          <div className="task-manager-heading">
            <div>
              <p className="eyebrow">Rehearsal review</p>
              <h3>Last saved take</h3>
            </div>
          </div>
          {review.map((r) => (
            <div key={r.id} className="task-row static-row">
              <span className="task-row-number">
                {String(Number(r.id) + 1).padStart(2, "0")}
              </span>
              <span className="task-row-main">
                <b>{r.name}</b>
                <small>
                  Recorded {r.recorded ?? "—"}s
                  {r.corrected !== null ? ` · corrected ${r.corrected}s` : ""}
                </small>
              </span>
              <span className="task-row-time">
                0:{String(r.corrected ?? r.recorded ?? 0).padStart(2, "0")}
              </span>
            </div>
          ))}
          <p className="review-note">
            <b>Note:</b> {note || "—"}
          </p>
        </section>
      )}
      <button className="secondary-button" onClick={e}>
        <Icon name="spark" size={18} />
        Try suggested parallel plan
      </button>
    </main>
  );
}
