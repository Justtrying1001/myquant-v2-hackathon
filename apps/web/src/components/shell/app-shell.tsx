"use client";

import type { ReactNode } from "react";

export const navigation = [
  { label: "Dashboard", path: "/app", icon: "▦" },
  { label: "Discover Quants", path: "/app/quants", icon: "⌕" },
  { label: "Market Overview", path: "/app/markets", icon: "▥" },
  { label: "Copy Trading", path: "/app/copy", icon: "⧉" },
  { label: "Competitions", path: "/app/competitions", icon: "♜" },
  { label: "Packs", path: "/app/packs", icon: "⬡" },
  { label: "My Collection", path: "/app/collection", icon: "▤" },
  { label: "Marketplace", path: "/app/marketplace", icon: "◇" },
] as const;

type Props = {
  children: ReactNode;
  path: string;
  title: string;
  navigate: (path: string) => void;
  landing?: boolean;
};

export function AppShell({
  children,
  path,
  title,
  navigate,
  landing = false,
}: Props) {
  const active = navigation.find(
    (item) => path === item.path || path.startsWith(`${item.path}/`),
  )?.path;
  return (
    <div className={`shell app-shell ${landing ? "landing-shell" : ""}`}>
      <aside className="sidebar app-sidebar">
        <button
          className="logo"
          onClick={() => navigate("/")}
          aria-label="MyQuant home"
        >
          <span>◢◤</span> MYQUANT
        </button>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.path}
              className={active === item.path ? "active" : ""}
              aria-current={active === item.path ? "page" : undefined}
              onClick={() => navigate(item.path)}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <p>
            DISCOVER.
            <br />
            COLLECT.
            <br />
            COMPETE.
            <br />
            <em>COPY.</em>
          </p>
          <small>Simulated assets · no real funds</small>
        </div>
      </aside>
      <div className="mobile-top">
        <button className="logo" onClick={() => navigate("/")}>
          <span>◢◤</span> MYQUANT
        </button>
        <small>DEMO</small>
      </div>
      <main className="app-main">
        {landing ? (
          <header className="landing-nav">
            <button
              className="logo"
              onClick={() => navigate("/")}
              aria-label="MyQuant home"
            >
              <span>◢◤</span> MYQUANT
            </button>
            <nav className="landing-links" aria-label="Landing navigation">
              <a href="#how-it-works">How it works</a>
              <a href="#genesis">Genesis</a>
              <a href="#roadmap">Roadmap</a>
            </nav>
            <button className="button lime" onClick={() => navigate("/app")}>
              Launch App ↗
            </button>
          </header>
        ) : (
          <header className="topbar app-topbar">
            <div className="app-page-context">
              <small>MYQUANT / DEMO</small>
              <strong>{title}</strong>
            </div>
            <div className="app-market-context">
              <span>PHOENIX</span>
              <span>Market data: observed where labeled</span>
            </div>
            <div className="topbar-actions">
              <span className="badge demo">Simulated game assets</span>
              <button onClick={() => navigate("/app/markets")}>
                Market Overview ↗
              </button>
            </div>
          </header>
        )}
        {children}
      </main>
      <nav className="mobile-nav app-mobile-nav" aria-label="Mobile navigation">
        {navigation.map((item) => (
          <button
            key={item.path}
            className={active === item.path ? "active" : ""}
            aria-current={active === item.path ? "page" : undefined}
            onClick={() => navigate(item.path)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
