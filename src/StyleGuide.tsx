import { Icon } from "./components/Icon";
import { PageIntro } from "./components/Shell";

/** Technical requirement 1: a "Hello world" page (open /#/hello). */
export function HelloWorld() {
  return (
    <main className="guide-page">
      <h1>Hello World</h1>
      <p>
        QuickChange is running. <a href="#/">Open the app</a> ·{" "}
        <a href="#/styles">Style guide</a>
      </p>
    </main>
  );
}

const COLORS = [
  { name: "Page background", hex: "#F8F8F4", ink: "#182421" },
  { name: "Main text", hex: "#182421", ink: "#F8F8F4" },
  { name: "Green accent", hex: "#225F53", ink: "#FFFFFF" },
  { name: "Conflict text", hex: "#8B403F", ink: "#FFFFFF" },
  { name: "Conflict background", hex: "#F4E4E0", ink: "#8B403F" },
  { name: "Canvas", hex: "#E9ECE7", ink: "#182421" },
  { name: "Focus ring", hex: "#D3A444", ink: "#182421" },
];

const TYPE = [
  { family: "Manrope", use: "Interface text", weights: [400, 600, 700] },
  { family: "DM Mono", use: "Labels and times", weights: [400, 500, 700] },
];

const NAV_ICONS = [
  { name: "home", label: "House · Overview" },
  { name: "timeline", label: "List · Sequence" },
  { name: "map", label: "Map · Map" },
  { name: "timer", label: "Stopwatch · Rehearse" },
];

/** Technical requirement 2: style guide (sidebar → Style guide, or #/styles). */
export function StyleGuide() {
  return (
    <main className="page style-guide">
      <PageIntro
        eyebrow="QuickChange · Hello styles"
        title="Style guide"
        detail="Colors, typefaces, weights, and icons from the hi-fi prototype."
      />

      <h2>Colors</h2>
      <ul className="guide-swatches">
        {COLORS.map((c) => (
          <li key={c.hex} style={{ background: c.hex, color: c.ink }}>
            <b>{c.name}</b>
            <code>{c.hex}</code>
          </li>
        ))}
      </ul>

      <h2>Typefaces</h2>
      {TYPE.map((t) => (
        <section key={t.family} className="guide-type">
          <h3>
            {t.family} <small>· {t.use}</small>
          </h3>
          {t.weights.map((w) => (
            <p
              key={w}
              style={{
                fontFamily: `"${t.family}"`,
                fontWeight: w,
                fontSynthesis: "weight",
              }}
            >
              {w} · Maya · Change 04 · 0:40 window
            </p>
          ))}
        </section>
      ))}

      <h2>Navigation icons</h2>
      <ul className="guide-icons">
        {NAV_ICONS.map((i) => (
          <li key={i.name}>
            <Icon name={i.name} size={28} />
            <span>{i.label}</span>
          </li>
        ))}
      </ul>

      <h2>Conflict / warning widget</h2>
      <section className="alert-panel" role="alert">
        <span className="alert-icon">
          <Icon name="alert" size={20} />
        </span>
        <div>
          <p className="eyebrow">Crew conflict</p>
          <h3>Sam is committed until 0:16</h3>
          <p>#8B403F text on #F4E4E0.</p>
        </div>
      </section>
    </main>
  );
}
