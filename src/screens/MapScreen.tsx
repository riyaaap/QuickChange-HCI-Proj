import { useState } from "react";
import { Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";

export function MapScreen({ moved: e, setMoved: t }) {
  let [n, r] = useState("maya");
  return (
    <main className="page">
      <PageIntro
        eyebrow="Backstage · Scene 4"
        title="Route & stations"
        detail="Trace a person’s path and check every handoff."
        action={<span className="version-chip">Plan v5</span>}
      />
      <div className="segmented" role="group" aria-label="Select person">
        {["maya", "sam", "alex"].map((e) => (
          <button
            key={e}
            className={n === e ? "active" : ""}
            onClick={() => r(e)}
          >
            {e[0].toUpperCase() + e.slice(1)}
          </button>
        ))}
      </div>
      <section className="map-board">
        <div className="map-grid" />
        <div className="stage-block">
          <small>MAIN STAGE</small>
          <span>Scene 4</span>
        </div>
        <div className="map-label exit-label">SL exit</div>
        <div className="map-label entrance-label">US center</div>
        <div className={`map-label station-label ${e ? "moved" : ""}`}>
          <Icon name="pin" size={14} />
          {e ? "Station A" : "Booth 2"}
        </div>
        <svg
          className="route-line"
          viewBox="0 0 340 330"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className={`route-path route-${n} ${e ? "short" : ""}`}
            d={
              e
                ? "M44 208 C80 218 106 245 144 250 S245 238 305 105"
                : "M44 208 C90 220 85 304 150 298 S245 230 305 105"
            }
          />
        </svg>
        <div className={`person-dot person-${n} ${e ? "short" : ""}`}>
          <Icon name="user" size={14} />
        </div>
      </section>
      <div className="route-summary">
        <div>
          <Icon name="route" />
          <span>
            <small>
              {n === "maya"
                ? "Maya’s route"
                : `${n[0].toUpperCase() + n.slice(1)}’s route`}
            </small>
            <b>{e ? "18 m · 0:08 travel" : "29 m · 0:12 travel"}</b>
          </span>
        </div>
        <span className={`impact ${e ? "positive" : ""}`}>
          {e ? "−4 sec" : "+4 sec"}
        </span>
      </div>
      <section className="piece-card">
        <div className="costume-icon large">
          <Icon name="shirt" size={24} />
        </div>
        <div>
          <p className="eyebrow">Selected piece</p>
          <h3>Red dress</h3>
          <p>
            {e
              ? "Station A · beside SL crossover"
              : "Booth 2 · wardrobe corridor"}
          </p>
        </div>
        <span className="pill pill-ready">Look 3</span>
      </section>
      <div className="prep-grid">
        <div>
          <span>01</span>
          <p>
            <b>Unzip fully</b>
            <small>Check hook at waist</small>
          </p>
        </div>
        <div>
          <span>02</span>
          <p>
            <b>Pool skirt</b>
            <small>Hem inside, label front</small>
          </p>
        </div>
      </div>
      <button className="primary-button" onClick={() => t(!e)}>
        <Icon name="pin" size={18} />
        {e ? "Return dress to Booth 2" : "Move dress closer to Station A"}
      </button>
      <p className="button-caption">
        {e
          ? "Travel segment updated from 12 to 8 seconds."
          : "This will shorten Maya’s route and update the sequence."}
      </p>
    </main>
  );
}
