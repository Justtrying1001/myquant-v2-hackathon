"use client";

import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { resolveRoute, tabPath } from "@/lib/routes";
import { demoMetrics, demoSparkline } from "@/lib/demo-metrics";
import {
  baseScore,
  contribution,
  openGenesisPack,
  quants,
  rarityMultiplier,
  validLineup,
  type Card,
  type Quant,
  type Rarity,
} from "@/lib/demo";
import {
  applyDemoAction,
  type Allocation,
  type DemoAction,
} from "@/lib/copy-demo";

type View =
  | "Home"
  | "Dashboard"
  | "Discover"
  | "Packs"
  | "Collection"
  | "Compete"
  | "Phoenix"
  | "Copy"
  | "Marketplace";
const paths: Record<View, string> = {
  Home: "/",
  Dashboard: "/app",
  Discover: "/app/quants",
  Phoenix: "/app/markets",
  Copy: "/app/copy",
  Compete: "/app/competitions",
  Packs: "/app/packs",
  Collection: "/app/collection",
  Marketplace: "/app/marketplace",
};
function competitionRouteTab(tab: string) {
  return (
    (
      {
        "Fantasy Weeklys": "Weekly",
        "Fantasy Championship": "Championship",
        "My Results": "Results",
      } as Record<string, string>
    )[tab] ?? tab
  );
}
function competitionTabFromPath(path: string) {
  const tab = resolveRoute(path)?.tab;
  return (
    (
      {
        Weekly: "Fantasy Weeklys",
        Championship: "Fantasy Championship",
        Results: "My Results",
      } as Record<string, string>
    )[tab ?? ""] ??
    tab ??
    "Overview"
  );
}
function viewFromPath(path: string): View {
  return (resolveRoute(path)?.section as View) ?? "Dashboard";
}
type Saved = { cards: Card[]; lineup: string[]; captain: string | null };
type CopyEvent = {
  id: string;
  quantId: string;
  action: string;
  amount: number;
  at: string;
};
const key = "myquant-hackathon-demo-v1";
const initial: Saved = { cards: [], lineup: [], captain: null };
function Button({
  children,
  onClick,
  ghost = false,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  ghost?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      className={`button ${ghost ? "ghost" : "lime"}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
function Badge({
  children,
  kind = "demo",
}: {
  children: React.ReactNode;
  kind?: "demo" | "live" | "future";
}) {
  return <span className={`badge ${kind}`}>{children}</span>;
}
function portraitStyle(quant: Quant): React.CSSProperties {
  const index = quants.findIndex((entry) => entry.id === quant.id);
  return {
    "--quant-color": quant.color,
    "--portrait-x": `${(index % 5) * 25}%`,
    "--portrait-y": `${Math.floor(index / 5) * 25}%`,
  } as React.CSSProperties;
}
function Art({
  quant,
  rarity,
  small = false,
}: {
  quant: Quant;
  rarity?: Rarity;
  small?: boolean;
}) {
  return (
    <div
      className={`art ${small ? "small" : ""} rarity-${(rarity ?? "Common").toLowerCase()}`}
      style={portraitStyle(quant)}
    >
      <div className="art-image portrait" />
      <div className="art-shade" />
      <div className="art-top">
        <span>◢◤ MYQUANT</span>
        <span>{rarity ?? "DEMO"}</span>
      </div>
      <div className="art-bottom">
        <strong>{quant.name}</strong>
        <span>@{quant.handle} · Phoenix · Perpetuals</span>
        {rarity && (
          <span className="card-meta">
            SEASON 01 · GENESIS <b>#{quants.indexOf(quant) + 1}/025</b>
          </span>
        )}
        {rarity && (
          <span className="card-multiplier">
            ×{rarityMultiplier[rarity].toFixed(2)} FANTASY
          </span>
        )}
      </div>
    </div>
  );
}

export default function Home({ initialPath = "/" }: { initialPath?: string }) {
  const [view, setView] = useState<View>(() => viewFromPath(initialPath));
  const [competitionTab, setCompetitionTab] = useState(() =>
    competitionTabFromPath(initialPath),
  );
  const [weeklyDetail, setWeeklyDetail] = useState(1);
  const [lineupOpen, setLineupOpen] = useState(false);
  const [draftLineup, setDraftLineup] = useState<string[]>([]);
  const [draftCaptain, setDraftCaptain] = useState<string | null>(null);
  const [copyTab, setCopyTab] = useState(() =>
    resolveRoute(initialPath)?.section === "Copy"
      ? (resolveRoute(initialPath)?.tab ?? "Overview")
      : "Overview",
  );
  const [following, setFollowing] = useState<string[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const creatingAllocation = useRef(false);
  const [copyEvents, setCopyEvents] = useState<CopyEvent[]>([]);
  const [copyFilter, setCopyFilter] = useState("All Quants");
  const [manageAmount, setManageAmount] = useState("");
  const [saved, setSaved] = useState<Saved>(initial);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(() => {
    const id = initialPath.split("/")[3];
    return quants.some((q) => q.id === id) ? id : quants[0].id;
  });
  const [search, setSearch] = useState("");
  const [rosterMarket, setRosterMarket] = useState("All markets");
  const [rosterSort, setRosterSort] = useState("ROI high to low");
  const [profileTab, setProfileTab] = useState("Overview");
  const [collectionSearch, setCollectionSearch] = useState("");
  const [collectionRarity, setCollectionRarity] = useState("All rarities");
  const [reveal, setReveal] = useState<Card[] | null>(null);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [copy, setCopy] = useState(false);
  const [copyStep, setCopyStep] = useState(1);
  const [allocation, setAllocation] = useState("250");
  const [market, setMarket] = useState<{
    price: number | null;
    slot: number;
    observedAt: string;
  } | null>(null);
  const [marketError, setMarketError] = useState("");
  const [authority, setAuthority] = useState("");
  const [account, setAccount] = useState<{
    slot: number;
    subaccounts: { index: number; pda: string; markets: string[] }[];
  } | null>(null);
  const [accountError, setAccountError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const sync = () => {
      setView(viewFromPath(window.location.pathname));
      setCopyTab(
        resolveRoute(window.location.pathname)?.section === "Copy"
          ? (resolveRoute(window.location.pathname)?.tab ?? "Overview")
          : "Overview",
      );
      setCompetitionTab(competitionTabFromPath(window.location.pathname));
      const id = window.location.pathname.split("/")[3];
      if (id && quants.some((q) => q.id === id)) setSelected(id);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as Saved;
          if (Array.isArray(parsed.cards) && Array.isArray(parsed.lineup))
            setSaved(parsed);
        }
        const follows = JSON.parse(
          localStorage.getItem("myquant-demo-follows") ?? "[]",
        );
        if (Array.isArray(follows)) setFollowing(follows);
        const copyState = JSON.parse(
          localStorage.getItem("myquant-demo-copy") ?? "{}",
        );
        if (Array.isArray(copyState.allocations))
          setAllocations(copyState.allocations);
        if (Array.isArray(copyState.events)) setCopyEvents(copyState.events);
      } catch {
        /* discard invalid demo state */
      }
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(key, JSON.stringify(saved));
  }, [ready, saved]);
  useEffect(() => {
    if (ready)
      localStorage.setItem("myquant-demo-follows", JSON.stringify(following));
  }, [ready, following]);
  useEffect(() => {
    if (ready)
      localStorage.setItem(
        "myquant-demo-copy",
        JSON.stringify({ allocations, events: copyEvents }),
      );
  }, [ready, allocations, copyEvents]);
  useEffect(() => {
    creatingAllocation.current = false;
  }, [allocations]);
  const quant = quants.find((q) => q.id === selected) ?? quants[0];
  const filtered = quants
    .filter((q) =>
      `${q.name} ${q.handle} ${q.style} ${q.market}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .filter((q) => rosterMarket === "All markets" || q.market === rosterMarket)
    .sort((a, b) =>
      rosterSort === "Name A–Z"
        ? a.name.localeCompare(b.name)
        : rosterSort === "ROI low to high"
          ? a.roi - b.roi
          : b.roi - a.roi,
    );
  const visibleCards = saved.cards.filter((c) => {
    const q = quants.find((x) => x.id === c.quantId);
    return (
      (collectionRarity === "All rarities" || c.rarity === collectionRarity) &&
      `${q?.name} ${q?.handle} ${c.id}`
        .toLowerCase()
        .includes(collectionSearch.toLowerCase())
    );
  });
  const lineup = draftLineup
    .map((id) => saved.cards.find((c) => c.id === id))
    .filter((c): c is Card => Boolean(c));
  const valid = validLineup(saved.lineup, saved.cards, saved.captain);
  const score = saved.lineup.reduce((sum, id) => {
    const card = saved.cards.find((c) => c.id === id);
    return sum + (card ? contribution(card, saved.captain === id) : 0);
  }, 0);
  const draftValid = validLineup(draftLineup, saved.cards, draftCaptain);
  const draftScore = lineup.reduce(
    (sum, c) => sum + contribution(c, draftCaptain === c.id),
    0,
  );
  const standings = [
    { name: "Team Helix", score: 428.42, player: false },
    { name: "Signal House", score: 391.08, player: false },
    ...(draftValid
      ? [{ name: "Your lineup", score: draftScore, player: true }]
      : []),
  ].sort((a, b) => b.score - a.score);
  function navigate(path: string) {
    const route = resolveRoute(path);
    if (!route) return;
    window.history.pushState(null, "", path);
    setView(route.section as View);
    if (route.tab && route.section === "Copy") setCopyTab(route.tab);
    if (route.section === "Compete")
      setCompetitionTab(competitionTabFromPath(path));
    if (route.profileId) setSelected(route.profileId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function go(next: View) {
    navigate(paths[next]);
  }
  function selectCopyTab(tab: string) {
    setCopyTab(tab);
    const path = tabPath("copy", tab);
    if (path) window.history.pushState(null, "", path);
  }
  function selectCompetitionTab(tab: string) {
    setCompetitionTab(tab);
    const path = tabPath("competitions", competitionRouteTab(tab));
    if (path) window.history.pushState(null, "", path);
  }
  function follow(id: string) {
    setFollowing((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  }
  function record(quantId: string, action: string, amount: number) {
    setCopyEvents((old) => [
      {
        id: crypto.randomUUID(),
        quantId,
        action,
        amount,
        at: new Date().toISOString(),
      },
      ...old,
    ]);
  }
  function createAllocation() {
    const amount = Number(allocation);
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      creatingAllocation.current ||
      allocations.some((a) => a.quantId === quant.id && a.amount > 0)
    )
      return;
    creatingAllocation.current = true;
    setAllocations((old) => {
      const current = old.find((a) => a.quantId === quant.id && a.amount > 0);
      if (current) return old;
      return [
        ...old.filter((a) => a.quantId !== quant.id),
        {
          quantId: quant.id,
          amount,
          status: "Active",
          createdAt: new Date().toISOString(),
        },
      ];
    });
    record(quant.id, "Simulation created", amount);
    setCopy(false);
    setCopyTab("My Allocations");
    go("Copy");
  }
  function manageAllocation(quantId: string, action: DemoAction) {
    const amount = Number(manageAmount);
    const current = allocations.find(
      (a) => a.quantId === quantId && a.amount > 0,
    );
    if (!current) return;
    const updated = applyDemoAction(current, action, amount);
    if (!updated) return;
    setAllocations((old) => old.map((a) => (a === current ? updated : a)));
    record(
      quantId,
      action,
      action === "Add" || action === "Withdraw" ? amount : 0,
    );
    setManageAmount("");
  }
  function openPack() {
    const fresh = openGenesisPack(saved.cards);
    setSaved((prev) => ({ ...prev, cards: [...prev.cards, ...fresh] }));
    setRevealedIds([]);
    setReveal(fresh);
  }
  function openLineup() {
    setDraftLineup(saved.lineup);
    setDraftCaptain(saved.captain);
    setLineupOpen(true);
  }
  function saveLineup() {
    if (!draftValid) return;
    setSaved((prev) => ({
      ...prev,
      lineup: draftLineup,
      captain: draftCaptain,
    }));
    setLineupOpen(false);
  }
  function closeLineup() {
    const changed =
      JSON.stringify(draftLineup) !== JSON.stringify(saved.lineup) ||
      draftCaptain !== saved.captain;
    if (changed && !window.confirm("Discard unsaved lineup changes?")) return;
    setLineupOpen(false);
  }
  function clearDraft() {
    if (!window.confirm("Clear all five cards from this draft?")) return;
    setDraftLineup([]);
    setDraftCaptain(null);
  }
  function toggle(c: Card) {
    const has = draftLineup.includes(c.id);
    const duplicate = draftLineup.some(
      (id) => saved.cards.find((x) => x.id === id)?.quantId === c.quantId,
    );
    if (!has && (draftLineup.length === 5 || duplicate)) return;
    const ids = has
      ? draftLineup.filter((id) => id !== c.id)
      : [...draftLineup, c.id];
    setDraftLineup(ids);
    if (!ids.includes(draftCaptain ?? "")) setDraftCaptain(null);
  }
  async function loadMarket() {
    setBusy(true);
    setMarketError("");
    try {
      const r = await fetch("/api/phoenix/market", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw Error(j.error);
      setMarket(j);
    } catch (e) {
      setMarket(null);
      setMarketError(e instanceof Error ? e.message : "Live data unavailable");
    } finally {
      setBusy(false);
    }
  }
  async function inspect() {
    setBusy(true);
    setAccountError("");
    setAccount(null);
    try {
      const r = await fetch("/api/phoenix/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ authority }),
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error);
      setAccount(j);
    } catch (e) {
      setAccountError(e instanceof Error ? e.message : "Account unavailable");
    } finally {
      setBusy(false);
    }
  }
  function profile(id: string) {
    setSelected(id);
    setProfileTab("Overview");
    navigate(`${paths.Discover}/${id}`);
  }
  return (
    <AppShell
      path={
        typeof window === "undefined" ? initialPath : window.location.pathname
      }
      title={
        view === "Phoenix"
          ? "Market Overview"
          : view === "Compete"
            ? "Competitions"
            : view === "Discover"
              ? "Discover Quants"
              : view === "Collection"
                ? "My Collection"
                : view === "Copy"
                  ? "Copy Trading"
                  : view
      }
      navigate={navigate}
      landing={view === "Home"}
    >
      {view === "Marketplace" && (
        <section className="ds-panel" style={{ margin: 24 }}>
          <span className="eyebrow">MARKETPLACE</span>
          <h1>Marketplace is unavailable in this demo</h1>
          <p>
            The marketplace interface is scheduled for a later reconstruction
            phase. No trading or purchase is available.
          </p>
        </section>
      )}
      {view === "Home" && (
        <>
          <section className="hero">
            <div className="hero-copy">
              <h1>
                Discover. Collect.
                <br />
                Compete. <em>Copy.</em>
              </h1>
              <p>
                A new consumer layer for on-chain perps. Explore Quant
                performance, collect their cards, and compete with a team built
                around the traders you follow.
              </p>
              <div className="actions">
                <Button onClick={() => go("Dashboard")}>Launch App ↗</Button>
                <Button ghost onClick={() => go("Discover")}>
                  Explore Quants
                </Button>
                <Button ghost onClick={() => go("Packs")}>
                  Open Demo Pack
                </Button>
              </div>
              <div className="steps">
                <span>01 / DISCOVER</span>
                <span>02 / COLLECT</span>
                <span>03 / COMPETE</span>
                <span>
                  04 / COPY <small>FUTURE</small>
                </span>
              </div>
            </div>
            <div className="hero-art">
              <Art quant={quants[0]} rarity="Rare" />
              <div className="art-caption">
                FEATURED FICTIONAL QUANT <strong>NOVA / MOMENTUM</strong>
              </div>
            </div>
          </section>
          <div className="home-bottom">
            <div>
              <span className="eyebrow">A NEW WAY IN</span>
              <h2>
                From the trading floor
                <br />
                to your starting five.
              </h2>
            </div>
            <p>
              MyQuant is a discovery and engagement layer for decentralized
              perps. This demo uses fictional traders and simulated competition
              results. Phoenix live data, where shown, is separate and
              read-only.
            </p>
          </div>
          <div className="feature-row" id="how-it-works">
            <button onClick={() => go("Discover")}>
              <b>01</b>
              <strong>Find your Quants</strong>
              <span>Explore styles and profiles ↗</span>
            </button>
            <button onClick={() => go("Packs")}>
              <b>02</b>
              <strong>Open the pack</strong>
              <span>Five collectible demo cards ↗</span>
            </button>
            <button onClick={() => go("Compete")}>
              <b>03</b>
              <strong>Make your move</strong>
              <span>Build your five-card lineup ↗</span>
            </button>
            <button onClick={() => go("Copy")}>
              <b>04</b>
              <strong>Copy, eventually</strong>
              <span>Explore the two-step concept ↗</span>
            </button>
          </div>
          <section className="landing-season" id="genesis">
            <span className="eyebrow">
              SEASON 01 · GENESIS · COMMERCIAL REFERENCE SCENARIO
            </span>
            <h2>One protocol. Twenty-five Quants. Six weeks.</h2>
            <p>
              Phoenix is the initial protocol focus. The commercial sold-out
              model describes 175,000 USDC and 5,000 reward packs across Fantasy
              and Quant competitions; neither rewards nor sales are active in
              this demo. Phoenix is not a partner or sponsor of MyQuant.
            </p>
            <div className="actions">
              <Button ghost onClick={() => go("Compete")}>
                Explore competitions ↗
              </Button>
              <Button ghost onClick={() => go("Copy")}>
                Copy Concept Preview ↗
              </Button>
            </div>
          </section>
          <section className="landing-roadmap" id="roadmap">
            <span className="eyebrow">PRODUCT DIRECTION</span>
            <h2>From discovery to participation.</h2>
            <p>
              Only the labeled demo interactions are available today. Future
              stages require data, technical and regulatory validation.
            </p>
            <div className="landing-roadmap-grid">
              <article>
                <span>01 / GENESIS DEMO</span>
                <h3>Discover · Collect · Compete</h3>
                <p>
                  Explore fictional Quant personas, open local demo packs and
                  build a Fantasy lineup. Phoenix market inspection is
                  read-only.
                </p>
              </article>
              <article>
                <span>02 / EXPANSION CONCEPT</span>
                <h3>Copy in two steps</h3>
                <p>
                  Choose a Quant, allocate and confirm. The current preview uses
                  a local simulation; real execution is future work.
                </p>
              </article>
              <article>
                <span>03 / FUTURE ECOSYSTEM</span>
                <h3>More markets and protocols</h3>
                <p>
                  Potential additional perpetuals, prediction markets and social
                  trading surfaces. No integrations or partnerships are claimed
                  here.
                </p>
              </article>
            </div>
          </section>
        </>
      )}
      {view === "Dashboard" && (
        <>
          <section className="dashboard-welcome">
            <div>
              <span className="eyebrow">OVERVIEW / HACKATHON DEMO</span>
              <h1>Dashboard</h1>
              <p>
                Your local collection, Fantasy lineup and Copy concept at a
                glance. Trader metrics below are synthetic samples.
              </p>
            </div>
            <div className="actions">
              <Button onClick={() => go("Discover")}>Discover Quants ↗</Button>
              <Button ghost onClick={() => go("Packs")}>
                Open a demo pack
              </Button>
            </div>
          </section>
          <div className="dashboard-stats">
            <div>
              <small>CARDS IN COLLECTION</small>
              <strong>{saved.cards.length}</strong>
            </div>
            <div>
              <small>UNIQUE QUANTS</small>
              <strong>
                {new Set(saved.cards.map((c) => c.quantId)).size} / 25
              </strong>
            </div>
            <div>
              <small>FANTASY LINEUP</small>
              <strong>{saved.lineup.length} / 5</strong>
            </div>
            <div>
              <small>COPY SIMULATIONS</small>
              <strong>
                {allocations.filter((a) => a.status !== "Stopped").length}
              </strong>
            </div>
          </div>
          <div className="dashboard-intelligence">
            <section className="v2-panel">
              <span className="eyebrow">SYNTHETIC WEEK 1 SCENARIO</span>
              <h2>Top performing Quants</h2>
              <div className="dashboard-top-list">
                {[...quants]
                  .filter((q) => q.active)
                  .sort((a, b) => b.roi - a.roi)
                  .slice(0, 4)
                  .map((q, i) => (
                    <button key={q.id} onClick={() => profile(q.id)}>
                      <span className="rank">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="avatar" style={portraitStyle(q)}>
                        {q.name[0]}
                      </span>
                      <span className="name">
                        <strong>{q.name}</strong>
                        <small>
                          {q.market}-PERP · {q.style}
                        </small>
                      </span>
                      <b>+{(q.roi * 100).toFixed(1)}%</b>
                      <span>↗</span>
                    </button>
                  ))}
              </div>
            </section>
            <section className="v2-panel">
              <span className="eyebrow">SIMULATED SEASON</span>
              <h2>Season progress</h2>
              <p>
                Week 1 is the interactive demo. Future weeks have no results
                yet.
              </p>
              <div className="season-week-grid">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className={i === 0 ? "current" : ""}>
                    W{i + 1}
                    <small>{i === 0 ? "Open demo" : "Upcoming"}</small>
                  </span>
                ))}
              </div>
              <Button ghost onClick={() => go("Compete")}>
                Competition hub ↗
              </Button>
            </section>
          </div>
          <div className="dashboard-grid">
            <section className="v2-panel">
              <span className="eyebrow">OBSERVED · READ-ONLY</span>
              <h2>Phoenix market</h2>
              <p>
                {market
                  ? `SOL-PERP mark $${market.price?.toFixed(2) ?? "N/A"} · ${new Date(market.observedAt).toLocaleString("en-US", { timeZone: "UTC" })} UTC`
                  : marketError ||
                    "Request a current market mark. No fictional fallback."}
              </p>
              <div className="actions">
                <Button ghost onClick={loadMarket} disabled={busy}>
                  Refresh mark
                </Button>
                <Button ghost onClick={() => go("Phoenix")}>
                  Market Overview ↗
                </Button>
              </div>
            </section>
            <section className="v2-panel">
              <span className="eyebrow">SIMULATED FANTASY</span>
              <h2>Your starting five</h2>
              <p>
                {valid
                  ? `${score.toFixed(2)} points · captain selected`
                  : `${saved.lineup.length}/5 cards selected · open a pack to get started`}
              </p>
              <Button onClick={() => go("Compete")}>View competition ↗</Button>
            </section>
            <section className="v2-panel">
              <span className="eyebrow">CONCEPT PREVIEW</span>
              <h2>Copy Trading</h2>
              <p>
                Simulate an allocation to a Quant you own. No wallet, funds or
                trades.
              </p>
              <Button ghost onClick={() => go("Copy")}>
                Explore concept ↗
              </Button>
            </section>
          </div>
        </>
      )}
      {view === "Discover" && (
        <>
          <div className="page-head">
            <div>
              <span className="eyebrow">DISCOVER / 25 FICTIONAL QUANTS</span>
              <h1>
                Find your <em>edge.</em>
              </h1>
              <p>
                Explore trading styles, then collect the Quants that fit your
                lineup.
              </p>
            </div>
            <Badge>All profiles are simulated</Badge>
          </div>
          <div className="discover-layout">
            <div className="roster">
              <label className="field">
                SEARCH THE DEMO ROSTER
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, style or market"
                />
              </label>
              <div className="filter-pair">
                <label>
                  MARKET
                  <select
                    value={rosterMarket}
                    onChange={(e) => setRosterMarket(e.target.value)}
                  >
                    {["All markets", "SOL", "BTC", "ETH"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  SORT
                  <select
                    value={rosterSort}
                    onChange={(e) => setRosterSort(e.target.value)}
                  >
                    {["ROI high to low", "ROI low to high", "Name A–Z"].map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
                  </select>
                </label>
              </div>
              <p className="fine">
                Synthetic sample performance · fixed Week 1 scenario · no real
                trader attribution.
              </p>
              <div className="quant-table-scroll">
                <table className="quant-table">
                  <thead>
                    <tr>
                      <th>Quant</th>
                      <th>ROI</th>
                      <th>P&amp;L</th>
                      <th>Volume</th>
                      <th>Equity</th>
                      <th>Win rate</th>
                      <th>Max DD</th>
                      <th>Trend</th>
                      <th>Cards</th>
                      <th>Profile</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((q) => {
                      const metrics = demoMetrics(q);
                      return (
                        <tr
                          key={q.id}
                          className={selected === q.id ? "selected" : ""}
                        >
                          <td>
                            <span className="quant-identity">
                              <span className="avatar" style={portraitStyle(q)}>
                                {q.name[0]}
                              </span>
                              <span>
                                <strong>{q.name}</strong>
                                <small>
                                  {q.style} · {q.market}-PERP
                                </small>
                              </span>
                            </span>
                          </td>
                          <td
                            className={
                              q.roi >= 0 ? "value-positive" : "value-negative"
                            }
                          >
                            {q.active
                              ? `${q.roi >= 0 ? "+" : ""}${(q.roi * 100).toFixed(1)}%`
                              : "Inactive"}
                          </td>
                          <td
                            className={
                              metrics.pnl >= 0
                                ? "value-positive"
                                : "value-negative"
                            }
                          >
                            {q.active
                              ? `${metrics.pnl >= 0 ? "+" : "−"}$${Math.abs(metrics.pnl).toLocaleString("en-US")}`
                              : "—"}
                          </td>
                          <td>${metrics.volume.toLocaleString("en-US")}</td>
                          <td>${metrics.equity.toLocaleString("en-US")}</td>
                          <td>{metrics.winRate}%</td>
                          <td>{metrics.maxDrawdown}%</td>
                          <td>
                            <svg
                              className="quant-sparkline"
                              viewBox="0 0 132 40"
                              role="img"
                              aria-label={`${q.name} synthetic trend`}
                            >
                              <polyline points={demoSparkline(q)} />
                            </svg>
                          </td>
                          <td>
                            {
                              saved.cards.filter(
                                (card) => card.quantId === q.id,
                              ).length
                            }
                          </td>
                          <td>
                            <button
                              className="quant-profile-link"
                              onClick={() => profile(q.id)}
                            >
                              View profile ↗
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filtered.length === 0 && (
                  <p className="fine">
                    No fictional Quants match these filters.
                  </p>
                )}
              </div>
            </div>
            <section className="profile">
              <Art quant={quant} />
              <div className="profile-copy">
                <Badge>Fictional Quant profile</Badge>
                <h2>{quant.name}</h2>
                <span>@{quant.handle}</span>
                <p>{quant.bio}</p>
                <div
                  className="text-tabs profile-tabs"
                  role="tablist"
                  aria-label="Quant profile sections"
                >
                  {[
                    "Overview",
                    "Performance",
                    "Positions",
                    "Trade History",
                    "Fantasy",
                    "Collectibles",
                  ].map((t) => (
                    <button
                      role="tab"
                      aria-selected={profileTab === t}
                      className={profileTab === t ? "active" : ""}
                      key={t}
                      onClick={() => setProfileTab(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {profileTab === "Overview" && (
                  <>
                    <div className="stats">
                      <div>
                        <small>SIMULATED WEEK 1 ROI</small>
                        <strong>
                          {quant.active
                            ? `${quant.roi >= 0 ? "+" : ""}${(quant.roi * 100).toFixed(1)}%`
                            : "Inactive"}
                        </strong>
                      </div>
                      <div>
                        <small>SAMPLE P&amp;L</small>
                        <strong>
                          {quant.active
                            ? `${demoMetrics(quant).pnl >= 0 ? "+" : "−"}$${Math.abs(demoMetrics(quant).pnl).toLocaleString("en-US")}`
                            : "—"}
                        </strong>
                      </div>
                      <div>
                        <small>SAMPLE EQUITY</small>
                        <strong>
                          ${demoMetrics(quant).equity.toLocaleString("en-US")}
                        </strong>
                      </div>
                      <div>
                        <small>SAMPLE VOLUME</small>
                        <strong>
                          ${demoMetrics(quant).volume.toLocaleString("en-US")}
                        </strong>
                      </div>
                      <div>
                        <small>WIN RATE / MAX DD</small>
                        <strong>
                          {demoMetrics(quant).winRate}% /{" "}
                          {demoMetrics(quant).maxDrawdown}%
                        </strong>
                      </div>
                      <div>
                        <small>CARDS OWNED</small>
                        <strong>
                          {
                            saved.cards.filter((c) => c.quantId === quant.id)
                              .length
                          }
                        </strong>
                      </div>
                    </div>
                    <p className="fine">
                      Fixed fictional sample. P&amp;L equals sample equity ×
                      Week 1 ROI; no real wallet or Phoenix account is linked.
                    </p>
                  </>
                )}
                {profileTab === "Performance" && (
                  <div className="profile-analytic">
                    <span className="eyebrow">SYNTHETIC WEEK 1 SAMPLE</span>
                    <h3>Performance trend</h3>
                    <svg
                      viewBox="0 0 132 40"
                      role="img"
                      aria-label={`${quant.name} synthetic performance trend`}
                    >
                      <polyline points={demoSparkline(quant)} />
                    </svg>
                    <p className="fine">
                      Illustrative trend, not historical trades or reconciled
                      Phoenix ROI.
                    </p>
                  </div>
                )}
                {profileTab === "Positions" && (
                  <div className="profile-analytic">
                    <span className="eyebrow">
                      ILLUSTRATIVE SCENARIO · NO LIVE POSITIONS
                    </span>
                    <h3>Position examples</h3>
                    {quant.active ? (
                      <div className="profile-mini-table">
                        <div>
                          <span>Long · {quant.market}-PERP</span>
                          <strong>
                            {Math.round(
                              demoMetrics(quant).pnl * 0.6,
                            ).toLocaleString("en-US")}{" "}
                            sample P&amp;L
                          </strong>
                        </div>
                        <div>
                          <span>Short · {quant.market}-PERP</span>
                          <strong>
                            {(
                              demoMetrics(quant).pnl -
                              Math.round(demoMetrics(quant).pnl * 0.6)
                            ).toLocaleString("en-US")}{" "}
                            sample P&amp;L
                          </strong>
                        </div>
                      </div>
                    ) : (
                      <p>
                        No sample positions for this inactive fictional Quant.
                      </p>
                    )}
                    <p className="fine">
                      These examples are synthetic and are not Phoenix account
                      positions.
                    </p>
                  </div>
                )}
                {profileTab === "Trade History" && (
                  <div className="profile-analytic">
                    <span className="eyebrow">
                      ILLUSTRATIVE ACTIVITY · NOT ON-CHAIN FILLS
                    </span>
                    <h3>Sample trade sequence</h3>
                    {quant.active ? (
                      <div className="profile-mini-table">
                        <div>
                          <span>01 · Open exposure</span>
                          <strong>{quant.market}-PERP</strong>
                        </div>
                        <div>
                          <span>02 · Adjust risk</span>
                          <strong>{quant.market}-PERP</strong>
                        </div>
                        <div>
                          <span>03 · Close sample</span>
                          <strong>{quant.market}-PERP</strong>
                        </div>
                      </div>
                    ) : (
                      <p>
                        No sample activity for this inactive fictional Quant.
                      </p>
                    )}
                    <p className="fine">
                      No prices, timestamps or transaction hashes are invented.
                    </p>
                  </div>
                )}
                {profileTab === "Fantasy" && (
                  <div className="stats">
                    <div>
                      <small>WEEK 1 BASE SCORE</small>
                      <strong>
                        {quant.active
                          ? baseScore(quant.roi, true).toFixed(2)
                          : "0.00"}
                      </strong>
                    </div>
                    <div>
                      <small>FUTURE WEEKS</small>
                      <strong>N/A</strong>
                    </div>
                  </div>
                )}
                {profileTab === "Collectibles" && (
                  <p className="fine">
                    {saved.cards.filter((c) => c.quantId === quant.id).length}{" "}
                    demo cards owned. Rarity belongs to each card, not to the
                    Quant.{" "}
                    <button
                      className="text-link"
                      onClick={() => go("Collection")}
                    >
                      View collection ↗
                    </button>
                  </p>
                )}
                <div className="actions">
                  <Button ghost onClick={() => follow(quant.id)}>
                    {following.includes(quant.id) ? "Following ✓" : "Follow"}
                  </Button>
                  <Button onClick={() => go("Packs")}>
                    Find in demo packs ↗
                  </Button>
                  <Button
                    ghost
                    disabled={!saved.cards.some((c) => c.quantId === quant.id)}
                    onClick={() => {
                      setCopyStep(1);
                      setCopy(true);
                    }}
                  >
                    {saved.cards.some((c) => c.quantId === quant.id)
                      ? "Copy Quant · Concept Preview"
                      : "Own a card to preview Copy"}
                  </Button>
                </div>
                <p className="fine">
                  Fictional trader and simulated metrics. No real Phoenix
                  account or historical ROI is associated with this persona.
                </p>
              </div>
            </section>
          </div>
        </>
      )}
      {view === "Packs" && (
        <>
          <div className="page-head">
            <div>
              <span className="eyebrow">COLLECT / GENESIS DEMO</span>
              <h1>
                Open the <em>unknown.</em>
              </h1>
              <p>
                Five cards. Six rarities. Your next starting five begins here.
              </p>
            </div>
            <Badge>Demo assets · no monetary value</Badge>
          </div>
          <div className="pack-layout">
            <div className="pack-stage">
              <div className="pack-object">
                <span>◢◤</span>
                <strong>MYQUANT</strong>
                <em>GENESIS</em>
                <small>FIVE CARD DEMO PACK</small>
              </div>
            </div>
            <div className="pack-info">
              <h2>Genesis Pack</h2>
              <p>
                Open a simulated pack and add five cards to your local
                collection. Your first packs prioritize new Quants so you can
                build a valid lineup.
              </p>
              <div className="rarity-table">
                {(
                  [
                    ["Common", "60%"],
                    ["Uncommon", "25%"],
                    ["Rare", "9%"],
                    ["Epic", "4%"],
                    ["Mythic", "1.5%"],
                    ["Legendary", "0.5%"],
                  ] as const
                ).map(([name, chance]) => (
                  <div key={name}>
                    <span className={`rarity-dot ${name.toLowerCase()}`} />
                    <span>{name}</span>
                    <b>{chance}</b>
                  </div>
                ))}
              </div>
              <Button onClick={openPack}>Open free demo pack ✦</Button>
              <p className="fine">
                Probability per card. No purchase, NFT mint, blockchain
                randomness, or financial value. Duplicates are possible after
                the starter flow.
              </p>
            </div>
          </div>
          {reveal && (
            <div
              className="reveal"
              role="dialog"
              aria-modal="true"
              aria-label="Pack results"
            >
              <div className="reveal-head">
                <div>
                  <span className="eyebrow">PACK OPENED</span>
                  <h2>Your new Quants.</h2>
                </div>
                <button
                  onClick={() => setReveal(null)}
                  aria-label="Close pack results"
                >
                  ✕
                </button>
              </div>
              <Badge>Simulated cards · saved locally</Badge>
              <p className="fine">
                Choose a card to reveal it. The five cards were saved before
                this reveal.
              </p>
              <div className="reveal-cards">
                {reveal.map((c) => (
                  <button
                    className="reveal-card-button"
                    key={c.id}
                    onClick={() =>
                      setRevealedIds((old) =>
                        old.includes(c.id) ? old : [...old, c.id],
                      )
                    }
                    aria-label={
                      revealedIds.includes(c.id)
                        ? `${quants.find((q) => q.id === c.quantId)?.name} ${c.rarity}`
                        : "Reveal card"
                    }
                  >
                    {revealedIds.includes(c.id) ? (
                      <>
                        <Art
                          quant={quants.find((q) => q.id === c.quantId)!}
                          rarity={c.rarity}
                          small
                        />
                        <strong>{c.rarity}</strong>
                      </>
                    ) : (
                      <div className="card-back">
                        <span>◢◤ MYQUANT</span>
                        <strong>GENESIS</strong>
                        <small>SEASON 01 · DEMO CARD</small>
                      </div>
                    )}
                  </button>
                ))}
              </div>
              <Button
                ghost
                onClick={() => setRevealedIds(reveal.map((c) => c.id))}
              >
                Reveal all cards
              </Button>
              <Button
                onClick={() => {
                  setReveal(null);
                  go("Collection");
                }}
              >
                View collection ↗
              </Button>
            </div>
          )}
        </>
      )}
      {view === "Collection" && (
        <>
          <div className="page-head">
            <div>
              <span className="eyebrow">COLLECT / YOUR VAULT</span>
              <h1>
                Every card tells
                <br />
                <em>a story.</em>
              </h1>
              <p>Your demo collection stays in this browser.</p>
            </div>
            <div className="collection-count">
              <strong>{saved.cards.length}</strong>
              <span>DEMO CARDS</span>
            </div>
          </div>
          {saved.cards.length === 0 ? (
            <div className="empty">
              <span>✦</span>
              <h2>Your collection starts with a pack.</h2>
              <p>
                Open a free demo Genesis Pack to reveal five fictional Quants.
              </p>
              <Button onClick={() => go("Packs")}>Open a demo pack ↗</Button>
            </div>
          ) : (
            <>
              <p className="fine">
                Demo collection — no blockchain assets or monetary value. Cards
                are stored locally in this browser.
              </p>
              <div className="collection-stats">
                <span>
                  <b>{saved.cards.length}</b> cards
                </span>
                <span>
                  <b>{new Set(saved.cards.map((c) => c.quantId)).size}/25</b>{" "}
                  unique Quants
                </span>
                <span>
                  <b>
                    {saved.cards.length -
                      new Set(saved.cards.map((c) => c.quantId)).size}
                  </b>{" "}
                  duplicates
                </span>
              </div>
              <div className="filter-pair collection-filters">
                <label>
                  SEARCH
                  <input
                    value={collectionSearch}
                    onChange={(e) => setCollectionSearch(e.target.value)}
                    placeholder="Quant, handle or card ID"
                  />
                </label>
                <label>
                  RARITY
                  <select
                    value={collectionRarity}
                    onChange={(e) => setCollectionRarity(e.target.value)}
                  >
                    {[
                      "All rarities",
                      "Common",
                      "Uncommon",
                      "Rare",
                      "Epic",
                      "Mythic",
                      "Legendary",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="collection-grid">
                {visibleCards.map((c) => {
                  const q = quants.find((x) => x.id === c.quantId)!;
                  return (
                    <div key={c.id} className="collection-item">
                      <Art quant={q} rarity={c.rarity} small />
                      <div>
                        <strong>{q.name}</strong>
                        <span>
                          {c.rarity} · Pack {c.pack} · Local ID {c.id.slice(-6)}
                        </span>
                      </div>
                      <button onClick={() => profile(q.id)}>
                        View profile ↗
                      </button>
                    </div>
                  );
                })}
              </div>
              {visibleCards.length === 0 && (
                <p className="fine">No cards match these filters.</p>
              )}
              <div className="actions">
                <Button onClick={() => go("Packs")}>Open another pack</Button>
                <Button ghost onClick={() => go("Compete")}>
                  Build a lineup ↗
                </Button>
              </div>
            </>
          )}
        </>
      )}
      {view === "Compete" && (
        <>
          <div className="page-head">
            <div>
              <span className="eyebrow">SEASON 01 / SIMULATED COMPETITION</span>
              <h1>Competition Hub.</h1>
              <p>
                Six weekly scenarios. Discover the rules, build your starting
                five and inspect the simulated standings.
              </p>
            </div>
            <Badge>Simulated competition</Badge>
          </div>
          <div
            className="text-tabs"
            role="tablist"
            aria-label="Competition sections"
          >
            {[
              "Overview",
              "Fantasy Weeklys",
              "Fantasy Championship",
              "Quant",
              "My Results",
            ].map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={competitionTab === t}
                className={competitionTab === t ? "active" : ""}
                onClick={() => selectCompetitionTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {competitionTab === "Overview" && (
            <>
              <div className="dashboard-stats">
                <div>
                  <small>SIMULATED WEEKLIES</small>
                  <strong>6</strong>
                </div>
                <div>
                  <small>OWNED CARDS</small>
                  <strong>{saved.cards.length}</strong>
                </div>
                <div>
                  <small>YOUR LINEUP</small>
                  <strong>
                    {valid ? "Ready" : `${saved.lineup.length}/5`}
                  </strong>
                </div>
                <div>
                  <small>WEEK 1 SCORE</small>
                  <strong>{valid ? score.toFixed(2) : "—"}</strong>
                </div>
              </div>
              <div className="dashboard-grid">
                <section className="v2-panel">
                  <span className="eyebrow">FANTASY WEEKLY 01 · OPEN DEMO</span>
                  <h2>Five Quants. One captain.</h2>
                  <p>
                    Your lineup is saved locally and scores against a fixed
                    synthetic ROI scenario.
                  </p>
                  <Button
                    onClick={() => selectCompetitionTab("Fantasy Weeklys")}
                  >
                    Build lineup ↗
                  </Button>
                </section>
                <section className="v2-panel">
                  <span className="eyebrow">FANTASY CHAMPIONSHIP</span>
                  <h2>Best three final weeks</h2>
                  <p>
                    Season ranking requires three finalized weekly results. This
                    demo has none finalized.
                  </p>
                  <Button
                    ghost
                    onClick={() => selectCompetitionTab("Fantasy Championship")}
                  >
                    View rules ↗
                  </Button>
                </section>
                <section className="v2-panel">
                  <span className="eyebrow">QUANT COMPETITION</span>
                  <h2>Traders compete separately</h2>
                  <p>
                    Quant season ROI requires reconciled real history. No real
                    ranking is published here.
                  </p>
                  <Button ghost onClick={() => selectCompetitionTab("Quant")}>
                    View status ↗
                  </Button>
                </section>
              </div>
            </>
          )}
          {competitionTab === "Fantasy Weeklys" && (
            <>
              <div className="week-strip">
                {Array.from({ length: 6 }, (_, i) => (
                  <button
                    key={i}
                    className={weeklyDetail === i + 1 ? "active" : ""}
                    onClick={() => setWeeklyDetail(i + 1)}
                  >
                    <strong>W{i + 1}</strong>
                    <small>{i === 0 ? "Open demo" : "Upcoming"}</small>
                  </button>
                ))}
              </div>
              {weeklyDetail > 1 ? (
                <section className="v2-panel">
                  <span className="eyebrow">
                    FANTASY WEEKLY {String(weeklyDetail).padStart(2, "0")}
                  </span>
                  <h2>Upcoming in the demo scenario.</h2>
                  <p>
                    No lineup, score, ranking or ROI is available for this
                    future week.
                  </p>
                </section>
              ) : (
                <div className="v2-panel weekly-intro">
                  <div>
                    <span className="eyebrow">
                      FANTASY WEEKLY 01 · OPEN DEMO
                    </span>
                    <h2>Build your five-card lineup.</h2>
                    <p>
                      Scenario window: 4–9 January 2027, Monday–Saturday UTC.
                      Sunday is review. This is a fixed fictional schedule; no
                      real competition is live.
                    </p>
                  </div>
                  <div>
                    <strong>
                      {valid ? `${score.toFixed(2)} pts` : "Lineup incomplete"}
                    </strong>
                    <small>Simulated scoring preview</small>
                  </div>
                </div>
              )}
            </>
          )}
          {competitionTab === "Fantasy Championship" && (
            <section className="v2-panel">
              <span className="eyebrow">
                SIX WEEKS · BEST THREE FINAL RESULTS
              </span>
              <h2>Fantasy Championship</h2>
              <p>
                At least three valid finalized weekly scores are required. Live,
                future and under-review results do not count. No season rank is
                available in this demo.
              </p>
              <div className="week-strip">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i}>
                    <strong>W{i + 1}</strong>
                    <small>Not finalized</small>
                  </div>
                ))}
              </div>
            </section>
          )}
          {competitionTab === "Quant" && (
            <section className="v2-panel">
              <span className="eyebrow">TRADER COMPETITION · UNDER REVIEW</span>
              <h2>Quant results require reconciled ROI.</h2>
              <p>
                Quant weekly and full-season rankings are distinct from player
                fantasy scores. Historical Phoenix coverage and ROI are under
                review, so no real Quant leaderboard is shown.
              </p>
              <Button ghost onClick={() => go("Phoenix")}>
                Inspect observed Phoenix data ↗
              </Button>
            </section>
          )}
          {competitionTab === "My Results" && (
            <section className="v2-panel">
              <span className="eyebrow">YOUR FANTASY RESULTS</span>
              <h2>
                {valid
                  ? `${score.toFixed(2)} preview points`
                  : "No valid lineup yet"}
              </h2>
              <p>
                Week 1 is an open simulated preview. No result or reward has
                been finalized.
              </p>
              <Button
                ghost
                onClick={() => selectCompetitionTab("Fantasy Weeklys")}
              >
                View Weeklys ↗
              </Button>
            </section>
          )}
          {competitionTab === "Fantasy Weeklys" && weeklyDetail === 1 && (
            <>
              <section className="v2-panel saved-lineup-summary">
                <div>
                  <span className="eyebrow">YOUR SAVED WEEK 1 LINEUP</span>
                  <h2>
                    {valid
                      ? `${score.toFixed(2)} preview points`
                      : `${saved.lineup.length}/5 cards selected`}
                  </h2>
                  <p>
                    {valid
                      ? "Five distinct Quants and one captain saved locally."
                      : "Select five distinct cards and a captain to complete your lineup."}
                  </p>
                </div>
                <Button onClick={openLineup}>
                  {valid ? "Edit lineup" : "Create lineup"} ↗
                </Button>
              </section>
              {lineupOpen && (
                <div className="lineup-modal-backdrop" role="presentation">
                  <div
                    className="lineup-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Lineup Builder"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") closeLineup();
                    }}
                  >
                    <div className="lineup-modal-head">
                      <div>
                        <span className="eyebrow">
                          FANTASY WEEKLY 01 · OPEN DEMO
                        </span>
                        <h2>Lineup Builder</h2>
                        <p>
                          Choose five distinct Quants and one captain. Your
                          changes stay in this draft until saved.
                        </p>
                      </div>
                      <button
                        onClick={closeLineup}
                        aria-label="Close lineup builder"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="compete-layout">
                      <div>
                        <div className="lineup-slots">
                          {Array.from({ length: 5 }, (_, i) => {
                            const c = lineup[i];
                            const q =
                              c && quants.find((x) => x.id === c.quantId);
                            return (
                              <div
                                className={`lineup-slot ${c ? "filled" : ""}`}
                                key={i}
                              >
                                {c && q ? (
                                  <>
                                    <span
                                      className="avatar"
                                      style={portraitStyle(q)}
                                    >
                                      {q.name[0]}
                                    </span>
                                    <div>
                                      <strong>{q.name}</strong>
                                      <small>
                                        {c.rarity} · {(q.roi * 100).toFixed(1)}%
                                        demo ROI
                                      </small>
                                    </div>
                                    <button
                                      className={
                                        draftCaptain === c.id
                                          ? "captain selected"
                                          : "captain"
                                      }
                                      onClick={() => setDraftCaptain(c.id)}
                                      aria-label={`Set ${q.name} as captain`}
                                    >
                                      ★{" "}
                                      <small>
                                        {draftCaptain === c.id
                                          ? "CAPTAIN"
                                          : "MAKE CAPTAIN"}
                                      </small>
                                    </button>
                                    <button
                                      onClick={() => toggle(c)}
                                      aria-label={`Remove ${q.name}`}
                                    >
                                      ✕
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <span className="index">
                                      {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <span>
                                      Choose a card from your collection
                                    </span>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="score-panel">
                          <div>
                            <small>LINEUP SCORE</small>
                            <strong>
                              {draftValid ? draftScore.toFixed(2) : "—"}
                            </strong>
                            <span>
                              {draftValid
                                ? "Calculated from simulated weekly ROI"
                                : `${draftLineup.length}/5 cards · ${draftCaptain ? "captain selected" : "select a captain"}`}
                            </span>
                          </div>
                          <p>
                            ROI only → base × rarity × captain (1.50×)
                            <br />
                            Inactive Quant = 0 · no score cap
                          </p>
                        </div>
                        <div className="breakdown">
                          <h3>Contribution breakdown</h3>
                          {lineup.length ? (
                            lineup.map((c) => {
                              const q = quants.find((x) => x.id === c.quantId)!;
                              return (
                                <div key={c.id}>
                                  <span>
                                    {q.name}
                                    {draftCaptain === c.id ? " ★" : ""}
                                  </span>
                                  <small>
                                    {q.active
                                      ? `${baseScore(q.roi, true).toFixed(2)} base × ${rarityMultiplier[c.rarity].toFixed(2)} rarity × ${draftCaptain === c.id ? "1.50" : "1.00"}`
                                      : "Inactive = 0 base"}
                                  </small>
                                  <b>
                                    {contribution(
                                      c,
                                      draftCaptain === c.id,
                                    ).toFixed(2)}
                                  </b>
                                </div>
                              );
                            })
                          ) : (
                            <p>Add cards to see each contribution.</p>
                          )}
                        </div>
                      </div>
                      <div className="lineup-right">
                        <h2>Your cards</h2>
                        <p>Choose one card per Quant.</p>
                        {saved.cards.length === 0 ? (
                          <Button onClick={() => go("Packs")}>
                            Open demo pack
                          </Button>
                        ) : (
                          <div className="pick-list">
                            {saved.cards.map((c) => {
                              const q = quants.find((x) => x.id === c.quantId)!;
                              const chosen = draftLineup.includes(c.id);
                              const duplicate = draftLineup.some(
                                (id) =>
                                  saved.cards.find((x) => x.id === id)
                                    ?.quantId === c.quantId,
                              );
                              return (
                                <button
                                  key={c.id}
                                  onClick={() => toggle(c)}
                                  disabled={
                                    !chosen &&
                                    (duplicate || draftLineup.length === 5)
                                  }
                                  className={chosen ? "picked" : ""}
                                >
                                  <span
                                    className="avatar"
                                    style={portraitStyle(q)}
                                  >
                                    {q.name[0]}
                                  </span>
                                  <span>
                                    <strong>{q.name}</strong>
                                    <small>
                                      {c.rarity} · {q.style}
                                    </small>
                                  </span>
                                  <b>{chosen ? "✓" : "+"}</b>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="leaderboard">
                          <Badge>Simulated leaderboard preview</Badge>
                          <h3>Weekly standings</h3>
                          {standings.map((row, i) => (
                            <div
                              key={row.name}
                              className={row.player ? "my-rank" : ""}
                            >
                              <span>{String(i + 1).padStart(2, "0")}</span>
                              <strong>{row.name}</strong>
                              <b>{row.score.toFixed(2)}</b>
                            </div>
                          ))}
                          {!draftValid && (
                            <div>
                              <span>—</span>
                              <strong>Your lineup</strong>
                              <b>Incomplete</b>
                            </div>
                          )}
                          <p>
                            Other teams and scores are fictional. Your score is
                            calculated live from the fixed demo scenario.
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="lineup-modal-footer">
                      <span>
                        {draftLineup.length}/5 cards ·{" "}
                        {draftCaptain ? "Captain selected" : "Choose a captain"}
                      </span>
                      <div className="actions">
                        <Button ghost onClick={clearDraft}>
                          Clear draft
                        </Button>
                        <Button ghost onClick={closeLineup}>
                          Cancel
                        </Button>
                        <Button onClick={saveLineup} disabled={!draftValid}>
                          Save lineup
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
      {view === "Copy" && (
        <>
          <div className="page-head">
            <div>
              <span className="eyebrow">COPY TRADING / CONCEPT PREVIEW</span>
              <h1>Copy Trading.</h1>
              <p>
                A local simulation of the future two-step experience. No real
                funds, trades, wallet delegation or expected returns.
              </p>
            </div>
            <Badge kind="future">Concept Preview</Badge>
          </div>
          <div
            className="text-tabs"
            role="tablist"
            aria-label="Copy Trading sections"
          >
            {[
              "Overview",
              "Discover",
              "My Allocations",
              "Positions",
              "Activity",
            ].map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={copyTab === t}
                className={copyTab === t ? "active" : ""}
                onClick={() => selectCopyTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {copyTab !== "Discover" && (
            <label className="inline-filter">
              Quant filter{" "}
              <select
                value={copyFilter}
                onChange={(e) => setCopyFilter(e.target.value)}
              >
                <option>All Quants</option>
                {allocations.map((a) => (
                  <option key={a.quantId} value={a.quantId}>
                    {quants.find((q) => q.id === a.quantId)?.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {copyTab === "Overview" && (
            <>
              <div className="dashboard-stats">
                <div>
                  <small>SIMULATED PORTFOLIO VALUE</small>
                  <strong>
                    $
                    {allocations
                      .filter(
                        (a) =>
                          copyFilter === "All Quants" ||
                          a.quantId === copyFilter,
                      )
                      .reduce((n, a) => n + a.amount, 0)
                      .toLocaleString()}
                  </strong>
                </div>
                <div>
                  <small>NET ALLOCATED</small>
                  <strong>
                    $
                    {allocations
                      .filter(
                        (a) =>
                          copyFilter === "All Quants" ||
                          a.quantId === copyFilter,
                      )
                      .reduce((n, a) => n + a.amount, 0)
                      .toLocaleString()}
                  </strong>
                </div>
                <div>
                  <small>SIMULATED PNL</small>
                  <strong>—</strong>
                </div>
                <div>
                  <small>PORTFOLIO ROI</small>
                  <strong>—</strong>
                </div>
              </div>
              <section className="v2-panel">
                <h2>Your allocations</h2>
                <p>
                  No trades are simulated, so performance is unavailable.
                  Allocation amounts are local demo ledger entries.
                </p>
                {allocations
                  .filter(
                    (a) =>
                      copyFilter === "All Quants" || a.quantId === copyFilter,
                  )
                  .map((a) => (
                    <div className="data-row" key={a.quantId}>
                      <strong>
                        {quants.find((q) => q.id === a.quantId)?.name}
                      </strong>
                      <span>{a.status}</span>
                      <b>${a.amount.toLocaleString()}</b>
                      <button onClick={() => selectCopyTab("My Allocations")}>
                        Manage ↗
                      </button>
                    </div>
                  ))}
                {allocations.length === 0 && (
                  <Button onClick={() => selectCopyTab("Discover")}>
                    Discover Quants to copy ↗
                  </Button>
                )}
              </section>
            </>
          )}
          {copyTab === "Discover" && (
            <>
              <div
                className="text-tabs"
                role="tablist"
                aria-label="Copy discovery filter"
              >
                {["All Quants", "My Cards", "Following"].map((t) => (
                  <button
                    key={t}
                    className={copyFilter === t ? "active" : ""}
                    onClick={() => setCopyFilter(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="copy-discover-grid">
                {quants
                  .filter((q) =>
                    copyFilter === "My Cards"
                      ? saved.cards.some((c) => c.quantId === q.id)
                      : copyFilter === "Following"
                        ? following.includes(q.id)
                        : true,
                  )
                  .map((q) => (
                    <section className="v2-panel" key={q.id}>
                      <div className="copy-quant-heading">
                        <span className="avatar" style={portraitStyle(q)}>
                          {q.name[0]}
                        </span>
                        <div>
                          <h3>{q.name}</h3>
                          <small>{q.style} · Fictional demo Quant</small>
                        </div>
                      </div>
                      <p>
                        Simulated weekly ROI{" "}
                        <b>
                          {q.active
                            ? `${q.roi >= 0 ? "+" : ""}${(q.roi * 100).toFixed(1)}%`
                            : "Inactive"}
                        </b>
                      </p>
                      <p>
                        {saved.cards.filter((c) => c.quantId === q.id).length}{" "}
                        cards owned
                      </p>
                      <div className="actions">
                        <Button ghost onClick={() => follow(q.id)}>
                          {following.includes(q.id) ? "Following" : "Follow"}
                        </Button>
                        <Button ghost onClick={() => profile(q.id)}>
                          Profile
                        </Button>
                        <Button
                          onClick={() => {
                            setSelected(q.id);
                            setCopyStep(1);
                            setCopy(true);
                          }}
                          disabled={
                            !saved.cards.some((c) => c.quantId === q.id)
                          }
                        >
                          Copy Quant
                        </Button>
                      </div>
                    </section>
                  ))}
              </div>
            </>
          )}
          {copyTab === "My Allocations" && (
            <section className="v2-panel">
              <h2>My Allocations</h2>
              <p>
                Local simulation only. Withdrawals cannot exceed the remaining
                allocated amount. Stop does not close positions automatically.
              </p>
              <label className="field">
                AMOUNT FOR ADD / WITHDRAW
                <input
                  type="number"
                  min="0.01"
                  value={manageAmount}
                  onChange={(e) => setManageAmount(e.target.value)}
                  placeholder="Demo amount"
                />
              </label>
              {allocations
                .filter(
                  (a) =>
                    copyFilter === "All Quants" || a.quantId === copyFilter,
                )
                .map((a) => (
                  <div className="allocation-row" key={a.quantId}>
                    <div>
                      <strong>
                        {quants.find((q) => q.id === a.quantId)?.name}
                      </strong>
                      <small>
                        {a.status} · ${a.amount.toLocaleString()} simulated
                      </small>
                    </div>
                    <div className="actions">
                      <Button
                        ghost
                        onClick={() => manageAllocation(a.quantId, "Add")}
                        disabled={a.status === "Stopped"}
                      >
                        Add
                      </Button>
                      <Button
                        ghost
                        onClick={() => manageAllocation(a.quantId, "Withdraw")}
                        disabled={a.amount <= 0}
                      >
                        Withdraw
                      </Button>
                      <Button
                        ghost
                        onClick={() =>
                          manageAllocation(
                            a.quantId,
                            a.status === "Paused" ? "Resume" : "Pause",
                          )
                        }
                        disabled={a.status === "Stopped"}
                      >
                        {a.status === "Paused" ? "Resume" : "Pause"}
                      </Button>
                      <Button
                        ghost
                        onClick={() => manageAllocation(a.quantId, "Stop")}
                        disabled={a.status === "Stopped"}
                      >
                        Stop
                      </Button>
                    </div>
                  </div>
                ))}
              {allocations.length === 0 && (
                <Button onClick={() => selectCopyTab("Discover")}>
                  Discover Quants ↗
                </Button>
              )}
            </section>
          )}
          {copyTab === "Positions" && (
            <section className="v2-panel">
              <h2>Positions</h2>
              <p>
                No positions exist. This concept preview does not execute or
                copy trades.
              </p>
            </section>
          )}
          {copyTab === "Activity" && (
            <section className="v2-panel">
              <h2>Simulation activity</h2>
              {copyEvents
                .filter(
                  (e) =>
                    copyFilter === "All Quants" || e.quantId === copyFilter,
                )
                .map((e) => (
                  <div className="data-row" key={e.id}>
                    <span>
                      {new Date(e.at).toLocaleString("en-US", {
                        timeZone: "UTC",
                      })}{" "}
                      UTC
                    </span>
                    <strong>
                      {quants.find((q) => q.id === e.quantId)?.name}
                    </strong>
                    <span>{e.action}</span>
                    <b>{e.amount ? `$${e.amount.toLocaleString()}` : "—"}</b>
                  </div>
                ))}
              {copyEvents.length === 0 && <p>No simulation activity yet.</p>}
            </section>
          )}
        </>
      )}
      {view === "Phoenix" && (
        <>
          <div className="page-head">
            <div>
              <span className="eyebrow">LIVE DATA / READ-ONLY</span>
              <h1>
                Phoenix, <em>observed.</em>
              </h1>
              <p>
                Current market and account structure, separate from fictional
                Quants.
              </p>
            </div>
            <Badge kind="live">Public snapshots only</Badge>
          </div>
          <div className="phoenix-layout">
            <section className="phoenix-panel">
              <span className="eyebrow">MARKET SNAPSHOT</span>
              <h2>SOL perpetual</h2>
              <p>
                Request a current mark from Phoenix. No historical performance
                is inferred.
              </p>
              <Button onClick={loadMarket} disabled={busy}>
                {busy ? "Loading…" : "Refresh live mark"}
              </Button>
              {market && (
                <div className="market-value">
                  <strong>
                    {market.price === null
                      ? "Unavailable"
                      : `$${market.price.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
                  </strong>
                  <span>
                    Slot {market.slot} · observed{" "}
                    {new Date(market.observedAt).toLocaleTimeString("en-US", {
                      timeZone: "UTC",
                    })}{" "}
                    UTC
                  </span>
                </div>
              )}
              {marketError && (
                <p className="error" role="alert">
                  {marketError}
                </p>
              )}
              <p className="fine">
                Source:{" "}
                <a
                  href="https://docs.phoenix.trade/api/exchange/get-mark-price"
                  target="_blank"
                  rel="noreferrer"
                >
                  Phoenix public API ↗
                </a>
                . Not affiliated with Phoenix.
              </p>
            </section>
            <section className="phoenix-panel">
              <span className="eyebrow">ACCOUNT DISCOVERY</span>
              <h2>Inspect a public authority</h2>
              <p>
                Enter a public Phoenix wallet authority. The snapshot may omit
                closed or historical accounts.
              </p>
              <label className="field">
                PUBLIC AUTHORITY
                <input
                  value={authority}
                  onChange={(e) => setAuthority(e.target.value)}
                  placeholder="Solana public key"
                  spellCheck={false}
                />
              </label>
              <Button onClick={inspect} disabled={busy || !authority}>
                {busy ? "Inspecting…" : "Inspect account"}
              </Button>
              {accountError && (
                <p className="error" role="alert">
                  {accountError}
                </p>
              )}
              {account && (
                <div className="account-results">
                  <p>
                    Observed at slot {account.slot}. Current subaccounts only;
                    discovery is not exhaustive.
                  </p>
                  {account.subaccounts.map((s) => (
                    <div key={s.index}>
                      <strong>
                        {s.index === 0 ? "Cross" : `Isolated ${s.index}`}
                      </strong>
                      <code>{s.pda}</code>
                      <span>
                        {s.markets.length
                          ? s.markets.join(", ")
                          : "No market observed"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <p className="fine">
                Read-only request. No account data is stored by MyQuant. A
                wallet address is not a human identity.
              </p>
            </section>
          </div>
        </>
      )}
      <footer>
        <span>◢◤ MYQUANT</span>
        <p>
          Hackathon concept. Fictional Quant personas and simulated competition.
          No financial products, rewards, or real assets.
        </p>
        <a
          href="https://hackathons.solana.com/hackathons/perps-and-prediction-markets"
          target="_blank"
          rel="noreferrer"
        >
          Solana hackathon ↗
        </a>
      </footer>
      {copy && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setCopy(false)}
        >
          <div
            className="copy-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Copy Quant concept preview"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              onClick={() => setCopy(false)}
              aria-label="Close preview"
            >
              ✕
            </button>
            <Badge kind="future">Concept Preview · not available</Badge>
            <h2>
              Copy {quant.name}.<br />
              <em>In two steps.</em>
            </h2>
            <p>
              This future individual copy trading experience is subject to
              technical and regulatory validation. No funds or trades are
              involved here.
            </p>
            {copyStep === 1 ? (
              <>
                <label className="field">
                  1 / CHOOSE A HYPOTHETICAL ALLOCATION
                  <input
                    value={allocation}
                    onChange={(e) => setAllocation(e.target.value)}
                    type="number"
                    min="1"
                    inputMode="decimal"
                  />
                </label>
                <Button
                  onClick={() => setCopyStep(2)}
                  disabled={
                    !Number.isFinite(Number(allocation)) ||
                    Number(allocation) <= 0
                  }
                >
                  Review concept →
                </Button>
              </>
            ) : (
              <>
                <div className="review">
                  <span>2 / REVIEW CONCEPT</span>
                  <strong>
                    ${Number(allocation).toLocaleString("en-US")}{" "}
                    <small>hypothetical allocation</small>
                  </strong>
                  <p>
                    Future controls could let you add or withdraw available
                    funds, close positions, and stop copying.
                  </p>
                </div>
                <Button ghost onClick={() => setCopyStep(1)}>
                  Change amount
                </Button>
                <Button
                  onClick={createAllocation}
                  disabled={allocations.some(
                    (a) => a.quantId === quant.id && a.amount > 0,
                  )}
                >
                  {allocations.some(
                    (a) => a.quantId === quant.id && a.amount > 0,
                  )
                    ? "Already simulated"
                    : "Create local simulation"}
                </Button>
              </>
            )}
            <p className="fine">
              Concept only. Copy trading is not available in this demo or Season
              1. No wallet connection, delegation, real allocation, or order is
              executed. The local simulation ledger has no monetary value.
            </p>
          </div>
        </div>
      )}
    </AppShell>
  );
}
