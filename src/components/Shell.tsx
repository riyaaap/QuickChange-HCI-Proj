import type React from "react";
import { NAV_ITEMS } from "../data";
import { Avatar, Icon } from "./Icon";

export function TopBar({ onTasks: e }) {
  return (
    <header className="topbar">
      <button
        className="brand"
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: "smooth",
          })
        }
        aria-label="QuickChange home"
      >
        <span className="brand-mark">Q</span>
        <span>
          <b>QuickChange</b>
          <small>Orpheum · tonight</small>
        </span>
      </button>
      <button
        className="profile-button"
        onClick={e}
        aria-label="Open Leah's responsibilities"
      >
        <span>
          <b>Leah</b>
          <small>Coordinator</small>
        </span>
        <Avatar initials="LC" />
      </button>
    </header>
  );
}
export function BottomNav({ screen: e, setScreen: t }) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {NAV_ITEMS.map((n) => (
        <button
          key={n.id}
          className={e === n.id ? "active" : ""}
          onClick={() => t(n.id)}
        >
          <span className="nav-icon">
            <Icon name={n.icon} size={19} />
          </span>
          <span>{n.label}</span>
        </button>
      ))}
    </nav>
  );
}
export type PageIntroProps = {
  eyebrow: string;
  title: string;
  detail?: string;
  action?: React.ReactNode;
};

export function PageIntro({
  eyebrow: e,
  title: t,
  detail: n,
  action: r,
}: PageIntroProps) {
  return (
    <div className="page-intro">
      <div>
        <p className="eyebrow">{e}</p>
        <h1>{t}</h1>
        {n && <p className="subhead">{n}</p>}
      </div>
      {r}
    </div>
  );
}
