import { useState } from "react";
import { Avatar, Icon } from "./Icon";

export function TaskSheet({ task: e, onSave: t, onClose: n, onDelete: r }) {
  let [i, a] = useState(e),
    o = (e) => {
      let t = i.assignees.includes(e)
        ? i.assignees.filter((t) => t !== e)
        : [...i.assignees, e].slice(0, 2);
      a({
        ...i,
        assignees: t,
      });
    },
    s = i.name.trim().length > 0 && i.assignees.length > 0;
  return (
    <div className="sheet-backdrop" role="presentation" onMouseDown={n}>
      <section
        className="task-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-editor-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="sheet-heading">
          <div>
            <p className="eyebrow">
              {e.custom && !r ? "New sequence step" : "Task details"}
            </p>
            <h2 id="task-editor-title">
              {e.custom && !r ? "Create task" : "Edit task"}
            </h2>
          </div>
          <button
            className="sheet-close"
            onClick={n}
            aria-label="Close task editor"
          >
            ×
          </button>
        </div>
        <label className="form-field">
          <span>Task name</span>
          <input
            autoFocus
            value={i.name}
            onChange={(e) =>
              a({
                ...i,
                name: e.target.value,
              })
            }
            placeholder="Describe the costume task"
          />
        </label>
        <fieldset className="assignee-field">
          <legend>
            {"Assigned to "}
            <small>Choose up to two</small>
          </legend>
          <div>
            {["Maya", "Sam", "Alex"].map((e) => {
              let t = i.assignees.includes(e);
              return (
                <button
                  key={e}
                  type="button"
                  className={t ? "selected" : ""}
                  aria-pressed={t}
                  onClick={() => o(e)}
                >
                  <Avatar
                    initials={e === "Maya" ? "MY" : e === "Sam" ? "SK" : "AD"}
                    tone={e === "Maya" ? "plum" : e === "Sam" ? "blue" : "gold"}
                  />
                  {e}
                  {t && <Icon name="check" size={14} />}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="form-grid">
          <label className="form-field">
            <span>Earliest start</span>
            <div className="number-input">
              <input
                type="number"
                min="0"
                max="40"
                value={i.start}
                onChange={(e) =>
                  a({
                    ...i,
                    start: Number(e.target.value),
                  })
                }
              />
              <em>sec</em>
            </div>
          </label>
          <label className="form-field">
            <span>Estimate</span>
            <div className="number-input">
              <input
                type="number"
                min="1"
                max="60"
                value={i.duration}
                onChange={(e) =>
                  a({
                    ...i,
                    duration: Number(e.target.value),
                  })
                }
              />
              <em>sec</em>
            </div>
          </label>
        </div>
        <fieldset className="mode-field">
          <legend>Timing relationship</legend>
          <div>
            <button
              type="button"
              className={i.mode === "sequence" ? "selected" : ""}
              onClick={() =>
                a({
                  ...i,
                  mode: "sequence",
                })
              }
            >
              <Icon name="timeline" size={17} />
              <span>
                <b>In sequence</b>
                <small>After the previous task</small>
              </span>
            </button>
            <button
              type="button"
              className={i.mode === "parallel" ? "selected" : ""}
              onClick={() =>
                a({
                  ...i,
                  mode: "parallel",
                })
              }
            >
              <Icon name="spark" size={17} />
              <span>
                <b>Alongside</b>
                <small>Can happen at the same time</small>
              </span>
            </button>
          </div>
        </fieldset>
        <label className="form-field">
          <span>Preparation instructions</span>
          <textarea
            value={i.instructions}
            onChange={(e) =>
              a({
                ...i,
                instructions: e.target.value,
              })
            }
            placeholder="Add garment, location, or handoff detail"
          />
        </label>
        <div className="sheet-actions">
          {r && (
            <button className="delete-button" onClick={r}>
              Delete
            </button>
          )}
          <button className="cancel-button" onClick={n}>
            Cancel
          </button>
          <button
            className="save-button"
            disabled={!s}
            onClick={() =>
              t({
                ...i,
                name: i.name.trim(),
              })
            }
          >
            {e.custom && !r ? "Add task" : "Save changes"}
          </button>
        </div>
      </section>
    </div>
  );
}
