import { Avatar, Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";

export function MyTasksScreen({
  goTo: e,
  version,
  onReset,
}: {
  goTo: (screen: string) => void;
  version: number;
  onReset: () => void;
}) {
  return (
    <main className="page">
      <PageIntro
        eyebrow="Leah Chen · Coordinator"
        title="My responsibilities"
        detail="Tonight · Midsummer Night’s Dream"
      />
      <section className="my-status">
        <div>
          <span className="live-dot" />
          <p>
            <b>Show in progress</b>
            <small>Act I · Scene 4</small>
          </p>
        </div>
        <span>All systems on</span>
      </section>
      <p className="eyebrow standalone">Now</p>
      <button
        className="responsibility-card current"
        onClick={() => e("sequence")}
      >
        <span className="task-time">7:54</span>
        <div>
          <span className="pill pill-alert">Needs review</span>
          <h3>Coordinate Maya · Change 04</h3>
          <p>Resolve crew overlap before scene ends.</p>
          <div className="owner-row">
            <Avatar initials="MY" tone="plum" />
            <Avatar initials="SK" tone="blue" />
            <Avatar initials="AD" tone="gold" />
            <span>3 people</span>
          </div>
        </div>
        <Icon name="chevron" />
      </button>
      <p className="eyebrow standalone">Later tonight</p>
      <button className="responsibility-card" onClick={() => e("rehearsal")}>
        <span className="task-time">8:12</span>
        <div>
          <span className="pill pill-ready">Ready</span>
          <h3>Time Jonah · Change 05</h3>
          <p>Start cue: blackout after “Forest Road.”</p>
        </div>
        <Icon name="chevron" />
      </button>
      <button className="responsibility-card">
        <span className="task-time">8:40</span>
        <div>
          <h3>Confirm Act II presets</h3>
          <p>Check rack labels at Booth 1 and Station C.</p>
        </div>
        <Icon name="chevron" />
      </button>
      <section className="print-card">
        <Icon name="note" />
        <div>
          <p className="eyebrow">Printed instructions</p>
          <h3>Current plan · Version {version}</h3>
          <p>Printed 6:42 PM by Leah · 3 copies</p>
        </div>
        <span className="version-seal">V{version}</span>
      </section>
      <button className="primary-button" onClick={() => window.print()}>
        <Icon name="note" size={18} />
        Print crew instructions
      </button>
      <button className="text-button reset-button" onClick={onReset}>
        Reset saved plan to the starting version
      </button>
    </main>
  );
}
