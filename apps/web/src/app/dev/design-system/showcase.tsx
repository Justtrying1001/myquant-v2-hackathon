"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import {
  Avatar,
  Breadcrumb,
  Button,
  ChartContainer,
  DetailPanel,
  Drawer,
  DropdownMenu,
  EmptyState,
  ErrorState,
  FinancialDataTable,
  FinancialLineChart,
  IconButton,
  Input,
  LoadingState,
  MetricCard,
  Modal,
  MultiSelectFilter,
  Pagination,
  PeriodSelector,
  SearchInput,
  SectionHeader,
  Select,
  Skeleton,
  Sparkline,
  StatusBadge,
  Tabs,
  ToastNotification,
  Tooltip,
} from "@/components/ui";

const colors = [
  "bg",
  "sidebar",
  "surface",
  "elevated",
  "border",
  "accent",
  "text",
  "muted",
  "positive",
  "negative",
];
const rows = [
  {
    quant: "Orion (fictional)",
    market: "SOL-PERP",
    pnl: "+$1,284",
    roi: "+12.4%",
  },
  { quant: "Vega (fictional)", market: "BTC-PERP", pnl: "−$320", roi: "−3.2%" },
  {
    quant: "Atlas (fictional)",
    market: "ETH-PERP",
    pnl: "+$840",
    roi: "+8.1%",
  },
];

export default function Showcase() {
  const router = useRouter();
  const [tab, setTab] = useState("Overview");
  const [period, setPeriod] = useState("1W");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState<keyof (typeof rows)[0]>("quant");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [overlay, setOverlay] = useState<"modal" | "drawer" | null>(null);
  const [toast, setToast] = useState("");
  const sorted = [...rows]
    .filter((row) => row.quant.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) =>
      sortDirection === "asc"
        ? a[sortKey].localeCompare(b[sortKey])
        : b[sortKey].localeCompare(a[sortKey]),
    );
  return (
    <AppShell
      path="/dev/design-system"
      title="Design System"
      navigate={(path) => router.push(path)}
    >
      <div
        className="showcase-page"
        style={{
          padding: "var(--content-gutter)",
          maxWidth: "var(--content-max)",
          margin: "auto",
          display: "grid",
          gap: 24,
        }}
      >
        <Breadcrumb items={[{ label: "Dev" }, { label: "Design System" }]} />
        <div>
          <span className="eyebrow">INTERNAL / R01</span>
          <h1>MyQuant Design System</h1>
          <p>
            Component states and interactions. All financial figures below are
            synthetic samples.
          </p>
        </div>
        <section>
          <SectionHeader title="Color palette" />
          <div className="ds-grid">
            {colors.map((color) => (
              <div key={color} className="ds-panel">
                <div
                  style={{
                    height: 45,
                    borderRadius: 5,
                    background: `var(--color-${color})`,
                    border: "1px solid var(--color-border)",
                  }}
                />
                <small>
                  {color} / var(--color-{color})
                </small>
              </div>
            ))}
          </div>
        </section>
        <section>
          <SectionHeader title="Typography and spacing" />
          <div className="ds-grid two">
            <div className="ds-panel">
              <h2 style={{ fontFamily: "var(--font-heading)" }}>
                Space Grotesk / Heading
              </h2>
              <p>Inter / Interface text</p>
              <p style={{ fontFamily: "var(--font-numeric)" }}>
                IBM Plex Mono / 1,284.72
              </p>
            </div>
            <div className="ds-panel">
              {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                <div
                  key={n}
                  style={{
                    display: "flex",
                    gap: 12,
                    marginBottom: 5,
                    alignItems: "center",
                  }}
                >
                  <small style={{ width: 25 }}>{n}</small>
                  <span
                    style={{
                      display: "block",
                      height: 7,
                      width: `var(--space-${n})`,
                      background: "var(--color-accent)",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
        <section>
          <SectionHeader title="Buttons and badges" />
          <div
            className="ds-panel"
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <Button onClick={() => setToast("Primary action completed")}>
              Primary
            </Button>
            <Button
              variant="secondary"
              onClick={() => setToast("Secondary action completed")}
            >
              Secondary
            </Button>
            <Button
              variant="ghost"
              onClick={() => setToast("Ghost action completed")}
            >
              Ghost
            </Button>
            <IconButton
              label="Show notification"
              onClick={() => setToast("Icon action completed")}
            >
              ✦
            </IconButton>
            <Button disabled>Disabled</Button>
            <Button loading>Loading</Button>
            <StatusBadge tone="positive">Positive</StatusBadge>
            <StatusBadge tone="negative">Negative</StatusBadge>
            <StatusBadge tone="accent">Demo</StatusBadge>
            <Tooltip content="Additional context">ⓘ Tooltip</Tooltip>
            <DropdownMenu
              label="Actions"
              items={["Inspect", "Follow", "Dismiss"]}
              onSelect={(item) => setToast(`${item} selected`)}
            />
          </div>
        </section>
        <section>
          <SectionHeader title="Inputs and filters" />
          <div className="ds-grid">
            <Input label="Allocation sample" placeholder="Enter a value" />
            <Input
              label="Error state"
              error="Example validation error"
              defaultValue="Invalid"
            />
            <Select
              label="Market"
              options={["All markets", "SOL", "BTC", "ETH"]}
            />
            <div className="ds-field">
              Search
              <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search fictional Quants"
              />
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <MultiSelectFilter
              label="Rarity filter"
              options={["Common", "Rare", "Epic", "Legendary"]}
              selected={filter}
              onChange={setFilter}
            />
          </div>
        </section>
        <section>
          <SectionHeader title="Navigation and periods" />
          <Tabs
            label="Example sections"
            items={["Overview", "Performance", "Activity"]}
            value={tab}
            onChange={setTab}
          />
          <p>Selected tab: {tab}</p>
          <PeriodSelector value={period} onChange={setPeriod} />
        </section>
        <section>
          <SectionHeader title="Metrics and identity" />
          <div className="ds-grid">
            <MetricCard
              label="Sample notional"
              value="$12,840"
              change="+12.4%"
            />
            <MetricCard
              label="Sample P&L"
              value="−$320"
              change="−3.2%"
              tone="negative"
            />
            <div className="ds-panel">
              <Avatar name="Orion Quant" /> &nbsp; Orion Quant <Sparkline />
            </div>
            <DetailPanel title="Detail panel">
              This is a reusable secondary context panel.
            </DetailPanel>
          </div>
        </section>
        <section>
          <SectionHeader title="Financial table" />
          <div className="ds-panel">
            <p className="fine">
              Synthetic sample figures; no real trader performance or ROI.
            </p>
            <FinancialDataTable
              caption="Fictional Quant samples"
              columns={[
                { key: "quant", label: "Quant", sortable: true },
                { key: "market", label: "Market", sortable: true },
                { key: "pnl", label: "P&L", numeric: true, sortable: true },
                { key: "roi", label: "ROI", numeric: true, sortable: true },
              ]}
              rows={sorted}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={(key) => {
                setSortDirection(
                  key === sortKey && sortDirection === "asc" ? "desc" : "asc",
                );
                setSortKey(key);
              }}
            />
            <Pagination page={page} pages={3} onChange={setPage} />
          </div>
        </section>
        <section>
          <SectionHeader title="Charts" />
          <div className="ds-grid two">
            <ChartContainer title="Synthetic performance sample">
              <FinancialLineChart />
            </ChartContainer>
            <ChartContainer title="Synthetic trend">
              <Sparkline />
            </ChartContainer>
          </div>
        </section>
        <section>
          <SectionHeader title="Overlays and notifications" />
          <div
            className="ds-panel"
            style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
          >
            <Button onClick={() => setOverlay("modal")}>Open modal</Button>
            <Button variant="secondary" onClick={() => setOverlay("drawer")}>
              Open drawer
            </Button>
            <Button
              variant="ghost"
              onClick={() => setToast("Example notification")}
            >
              Show toast
            </Button>
          </div>
        </section>
        <section>
          <SectionHeader title="System states" />
          <div className="ds-grid two">
            <EmptyState message="No results for this filter" />
            <LoadingState />
            <Skeleton />
            <ErrorState
              message="Data could not be loaded"
              retry={() => setToast("Retry requested")}
            />
          </div>
        </section>
        {overlay === "modal" && (
          <Modal title="Example modal" onClose={() => setOverlay(null)}>
            <p>Reusable modal for a focused decision.</p>
            <Button onClick={() => setOverlay(null)}>Confirm</Button>
          </Modal>
        )}
        {overlay === "drawer" && (
          <Drawer title="Example drawer" onClose={() => setOverlay(null)}>
            <p>Reusable side panel for contextual details.</p>
            <Button onClick={() => setOverlay(null)}>Done</Button>
          </Drawer>
        )}
        {toast && (
          <ToastNotification message={toast} onClose={() => setToast("")} />
        )}
      </div>
    </AppShell>
  );
}
