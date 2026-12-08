"use client";

import { useEffect, useState, type ReactNode } from "react";

export function Button({
  children,
  variant = "primary",
  loading = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "icon";
  loading?: boolean;
}) {
  return (
    <button
      className={`ds-button ${variant} ${loading ? "busy" : ""}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? "Loading…" : children}
    </button>
  );
}
export function IconButton({
  label,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Button variant="icon" aria-label={label} {...props}>
      {children}
    </Button>
  );
}
export function Input({
  label,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
}) {
  return (
    <label className="ds-field">
      {label}
      <input className="ds-input" aria-invalid={Boolean(error)} {...props} />
      {error && (
        <span role="alert" style={{ color: "var(--color-negative)" }}>
          {error}
        </span>
      )}
    </label>
  );
}
export function SearchInput(
  props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">,
) {
  return (
    <input
      className="ds-input"
      type="search"
      aria-label={props["aria-label"] ?? "Search"}
      {...props}
    />
  );
}
export function Select({
  label,
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: string[];
}) {
  return (
    <label className="ds-field">
      {label}
      <select className="ds-select" {...props}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
export function MultiSelectFilter({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}) {
  return (
    <fieldset className="ds-panel">
      <legend>{label}</legend>
      {options.map((option) => (
        <label
          key={option}
          style={{ display: "inline-flex", gap: 6, margin: "4px 12px 4px 0" }}
        >
          <input
            type="checkbox"
            checked={selected.includes(option)}
            onChange={() =>
              onChange(
                selected.includes(option)
                  ? selected.filter((item) => item !== option)
                  : [...selected, option],
              )
            }
          />
          {option}
        </label>
      ))}
    </fieldset>
  );
}
export function Tabs({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly string[];
  value: string;
  onChange: (item: string) => void;
  label: string;
}) {
  return (
    <div className="ds-tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item}
          className="ds-tab"
          role="tab"
          aria-selected={value === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function PeriodSelector({
  items = ["1D", "1W", "1M", "3M", "1Y"],
  value,
  onChange,
}: {
  items?: string[];
  value: string;
  onChange: (period: string) => void;
}) {
  return (
    <div className="ds-periods" role="group" aria-label="Period">
      {items.map((item) => (
        <button
          key={item}
          className="ds-period"
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "positive" | "negative" | "accent";
}) {
  return <span className={`ds-badge ${tone}`}>{children}</span>;
}
export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  return (
    <span tabIndex={0} title={content} aria-label={content}>
      {children}
    </span>
  );
}
export function DropdownMenu({
  label,
  items,
  onSelect,
}: {
  label: string;
  items: string[];
  onSelect: (item: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <Button
        variant="secondary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {label} ▾
      </Button>
      {open && (
        <div
          role="menu"
          className="ds-panel"
          style={{ position: "absolute", zIndex: 5, minWidth: 160, padding: 4 }}
        >
          {items.map((item) => (
            <button
              role="menuitem"
              key={item}
              className="ds-button ghost"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => {
                onSelect(item);
                setOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function MetricCard({
  label,
  value,
  change,
  tone = "positive",
}: {
  label: string;
  value: string;
  change?: string;
  tone?: "positive" | "negative";
}) {
  return (
    <div className="ds-panel">
      <div className="ds-metric-label">{label}</div>
      <div className="ds-metric-value">{value}</div>
      {change && <small className={`ds-metric-change ${tone}`}>{change}</small>}
    </div>
  );
}
export type TableColumn<Row> = {
  key: keyof Row;
  label: string;
  numeric?: boolean;
  sortable?: boolean;
};
export function FinancialDataTable<Row extends object>({
  columns,
  rows,
  caption,
  sortKey,
  sortDirection,
  onSort,
}: {
  columns: TableColumn<Row>[];
  rows: Row[];
  caption: string;
  sortKey?: keyof Row;
  sortDirection?: "asc" | "desc";
  onSort?: (key: keyof Row) => void;
}) {
  return (
    <div className="ds-table-wrap">
      <table className="ds-table">
        <caption style={{ textAlign: "left", padding: 8 }}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className={col.numeric ? "numeric" : ""}
                aria-sort={
                  sortKey === col.key
                    ? sortDirection === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                {col.sortable && onSort ? (
                  <button onClick={() => onSort(col.key)}>
                    {col.label}{" "}
                    {sortKey === col.key
                      ? sortDirection === "asc"
                        ? "↑"
                        : "↓"
                      : "↕"}
                  </button>
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((col) => (
                <td
                  key={String(col.key)}
                  className={col.numeric ? "numeric" : ""}
                >
                  {String(row[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="ds-pagination">
      <button
        className="ds-page-button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span>
        {page} / {pages}
      </span>
      <button
        className="ds-page-button"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </div>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className="ds-avatar" title={name} aria-label={name}>
      {name
        .split(" ")
        .map((word) => word[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
const points =
  "0,72 25,64 50,68 75,42 100,48 125,35 150,55 175,30 200,26 225,40 250,20 275,28 300,12";
export function ChartContainer({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="ds-panel">
      <strong>{title}</strong>
      <div className="ds-chart">{children}</div>
    </div>
  );
}
export function FinancialLineChart() {
  return (
    <svg
      viewBox="0 0 300 100"
      role="img"
      aria-label="Synthetic performance sample line chart"
    >
      <line x1="0" x2="300" y1="80" y2="80" />
      <line x1="0" x2="300" y1="40" y2="40" />
      <polyline points={points} />
    </svg>
  );
}
export function Sparkline() {
  return (
    <svg
      className="ds-sparkline"
      viewBox="0 0 90 30"
      role="img"
      aria-label="Synthetic trend"
    >
      <polyline points="0,24 15,21 30,25 45,13 60,17 75,8 90,4" />
    </svg>
  );
}
export function Overlay({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  drawer?: boolean;
}) {
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onClose]);
  return (
    <div className="ds-overlay" onMouseDown={onClose}>
      <section
        className={drawer ? "ds-drawer" : "ds-modal"}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="ds-section-heading">
          <h2>{title}</h2>
          <IconButton label="Close" onClick={onClose}>
            ×
          </IconButton>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Modal(props: Omit<Parameters<typeof Overlay>[0], "drawer">) {
  return <Overlay {...props} />;
}
export function Drawer(props: Omit<Parameters<typeof Overlay>[0], "drawer">) {
  return <Overlay {...props} drawer />;
}
export function DetailPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <aside className="ds-panel">
      <h3>{title}</h3>
      {children}
    </aside>
  );
}
export function EmptyState({ message }: { message: string }) {
  return <div className="ds-state">◇ &nbsp;{message}</div>;
}
export function LoadingState() {
  return (
    <div className="ds-state" role="status">
      Loading data…
    </div>
  );
}
export function Skeleton() {
  return (
    <div className="ds-panel" aria-label="Loading placeholder">
      <div className="ds-skeleton" />
      <div className="ds-skeleton" style={{ width: "70%", marginTop: 12 }} />
    </div>
  );
}
export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="ds-state error" role="alert">
      {message}{" "}
      {retry && (
        <Button variant="secondary" onClick={retry}>
          Retry
        </Button>
      )}
    </div>
  );
}
export function ToastNotification({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);
  return (
    <div className="ds-toast" role="status">
      {message}{" "}
      <button onClick={onClose} aria-label="Dismiss notification">
        ×
      </button>
    </div>
  );
}
export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="ds-section-heading">
      <h2>{title}</h2>
      {action}
    </div>
  );
}
export function Breadcrumb({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav className="ds-breadcrumb" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={index}>
          {index > 0 && " / "}
          {item.href ? <a href={item.href}>{item.label}</a> : item.label}
        </span>
      ))}
    </nav>
  );
}
