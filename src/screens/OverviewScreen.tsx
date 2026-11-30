import { Avatar, Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";

export function OverviewScreen({ goTo: e }) {
  return (
    <main className="page">
      <PageIntro
        eyebrow="Thursday · 7:30 PM curtain"
        title="Good evening, Leah"
        detail="Act I is preset. Two changes need your attention."
      />
      <section className="cue-card">
        <div className="cue-top">
          <div>
            <span className="live-dot" />
            Live run
          </div>
          <span>Act I · Scene 4</span>
        </div>
        <div className="cue-body">
          <p>Current cue</p>
          <h2>“The final note of Lanterns”</h2>
          <div className="cue-progress">
            <span />
          </div>
          <div className="cue-meta">
            <span>Change 04 · ~1:20</span>
            <span>Maya starts solo · Station A</span>
          </div>
        </div>
      </section>
      <div className="section-heading">
        <div>
          <p className="eyebrow">Up next</p>
          <h2>Quick changes</h2>
        </div>
        <button className="text-button" onClick={() => e("sequence")}>
          {"See plan "}
          <Icon name="arrow" size={16} />
        </button>
      </div>
      <button className="change-card attention" onClick={() => e("sequence")}>
        <div className="change-number">04</div>
        <div className="change-main">
          <div className="change-title">
            <h3>Maya · Coat to red dress</h3>
            <span className="pill pill-alert">Conflict</span>
          </div>
          <p>Stage left exit → US center entrance</p>
          <div className="time-row">
            <b>0:40</b>
            <span>available</span>
            <span className="overrun">8 sec over</span>
          </div>
        </div>
        <Icon name="chevron" size={18} />
      </button>
      <button className="change-card" onClick={() => e("sequence")}>
        <div className="change-number">05</div>
        <div className="change-main">
          <div className="change-title">
            <h3>Jonah · Tailcoat to vest</h3>
            <span className="pill pill-ready">Ready</span>
          </div>
          <p>Scene 5 · Booth 1 · with Nia</p>
          <div className="time-row">
            <b>1:05</b>
            <span>available</span>
          </div>
        </div>
        <Icon name="chevron" size={18} />
      </button>
      <section className="alert-panel">
        <span className="alert-icon">
          <Icon name="alert" size={20} />
        </span>
        <div>
          <p className="eyebrow">Crew conflict</p>
          <h3>Sam is committed until 0:16</h3>
          <p>Joe’s prop handoff overlaps Maya’s fastening step.</p>
        </div>
        <button onClick={() => e("sequence")}>Resolve</button>
      </section>
      <div className="section-heading compact">
        <div>
          <p className="eyebrow">Company</p>
          <h2>On deck</h2>
        </div>
      </div>
      <div className="people-strip">
        <div>
          <Avatar initials="MY" tone="plum" />
          <span>
            <b>Maya</b>
            <small>Performer</small>
          </span>
        </div>
        <div>
          <Avatar initials="SK" tone="blue" />
          <span>
            <b>Sam</b>
            <small>Dresser</small>
          </span>
        </div>
        <div>
          <Avatar initials="AD" tone="gold" />
          <span>
            <b>Alex</b>
            <small>Helper · free</small>
          </span>
        </div>
      </div>
    </main>
  );
}
