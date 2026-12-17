import React, { useState, useMemo, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Layers3,
  CalendarDays,
  AlertTriangle,
  CircleSlash,
  ArrowUpRight,
  Search,
  ChevronDown,
  ChevronRight,
  Moon,
  Sun,
  BriefcaseBusiness,
  CircleCheck,
  Filter,
  X,
  Menu,
  Clock3,
  Inbox,
  SlidersHorizontal,
  UsersRound,
  ArrowRight,
  ListChecks,
} from "lucide-react";
import raw from "../data/work-items.json";
import directory from "../data/people-and-clients.json";
import {
  statuses,
  groups,
  overdue,
  blocked,
  dueToday,
  atRisk,
  groupOf,
  dataset,
  counts,
  selectJobs,
  clientRisk,
  daysLate,
  dateLabel,
} from "./model.js";
import "../styles.css";

const { today, items: original } = raw;
const { people, clients } = directory;
const ownerMap = Object.fromEntries(people.map((p) => [p.initials, p]));
const emptyFilters = {
  search: "",
  client: "",
  status: "",
  priority: "",
  owner: "",
  focus: "",
};
const statDefs = [
  {
    id: "overdue",
    label: "Overdue",
    note: "Past their deadline",
    icon: AlertTriangle,
    tone: "red",
  },
  {
    id: "blocked",
    label: "Blocked",
    note: "Waiting on a blocker",
    icon: CircleSlash,
    tone: "amber",
  },
  {
    id: "today",
    label: "Due today",
    note: "Unfinished today",
    icon: CalendarDays,
    tone: "blue",
  },
  {
    id: "total",
    label: "Total jobs",
    note: "Across all clients",
    icon: Layers3,
    tone: "neutral",
  },
];
const groupIcons = {
  attention: AlertTriangle,
  today: CalendarDays,
  upcoming: Clock3,
  done: CircleCheck,
};
const clientColors = ["#5274ce", "#a46bc2", "#0d9a82", "#d08b37", "#cd6979"];
const clientColor = (name) =>
  clientColors[clients.findIndex((c) => c.name === name)] || "#69758a";
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function Avatar({ initials }) {
  return (
    <span
      className="avatar"
      title={ownerMap[initials]?.name || initials}
      aria-label={ownerMap[initials]?.name || initials}
    >
      {initials}
    </span>
  );
}
function Status({ job }) {
  return (
    <span className={"status " + job.status}>
      <span className="status-dot" />
      {statuses[job.status]}
    </span>
  );
}
function Due({ job }) {
  return (
    <span
      className={
        "due " +
        (overdue(job, today) ? "late" : dueToday(job, today) ? "today-due" : "")
      }
    >
      <span>{dateLabel(job.due)}</span>
      {overdue(job, today) ? (
        <small>{daysLate(job, today)}d late</small>
      ) : dueToday(job, today) ? (
        <small>Today</small>
      ) : null}
    </span>
  );
}
function JobRow({ job, onOpen }) {
  return (
    <li
      className={
        "job-row " +
        (overdue(job, today) ? "row-late" : blocked(job) ? "row-blocked" : "")
      }
    >
      <button className="job-title" onClick={() => onOpen(job)}>
        <strong>{job.title}</strong>
        <small>
          <span
            className="client-dot"
            style={{ background: clientColor(job.client) }}
          />
          {job.client}
          <span className="bullet">·</span>
          {job.brand}
        </small>
      </button>
      <div className="job-status">
        <Status job={job} />
        <small className={"priority " + job.priority}>
          {cap(job.priority)} priority
        </small>
      </div>
      <div className="owners" aria-label="Owners">
        {job.owners.map((o) => (
          <Avatar key={o} initials={o} />
        ))}
      </div>
      <Due job={job} />
      <button
        className="row-arrow icon-button"
        aria-label={"View " + job.id}
        onClick={() => onOpen(job)}
      >
        <ChevronRight size={17} />
      </button>
    </li>
  );
}
function Group({ group, jobs, onOpen, resetKey, filtered }) {
  const [expanded, setExpanded] = useState(group.id !== "done");
  const [limit, setLimit] = useState(6);
  useEffect(() => {
    setExpanded(group.id !== "done" || filtered);
    setLimit(6);
  }, [resetKey, group.id, filtered]);
  const Icon = groupIcons[group.id];
  if (!jobs.length) return null;
  return (
    <section className={"work-group " + group.id}>
      <button
        className="group-header"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
      >
        <span className="group-icon">
          <Icon size={18} />
        </span>
        <span className="group-label">
          <strong>{group.label}</strong>
          <small>{group.description}</small>
        </span>
        <span className="group-count">{jobs.length}</span>
        <ChevronDown
          className={expanded ? "" : "collapsed-chevron"}
          size={18}
        />
      </button>
      {expanded && (
        <>
          <div className="column-head">
            <span>Job / client</span>
            <span>Status / priority</span>
            <span>Owners</span>
            <span>Deadline</span>
            <span />
          </div>
          <ul className="job-list">
            {jobs.slice(0, limit).map((job) => (
              <JobRow key={job.id} job={job} onOpen={onOpen} />
            ))}
          </ul>
          {jobs.length > limit && (
            <button
              className="more-button"
              onClick={() => setLimit((v) => v + 12)}
            >
              Show {Math.min(12, jobs.length - limit)} more{" "}
              <span>({jobs.length - limit} remaining)</span>
              <ChevronDown size={15} />
            </button>
          )}
          {jobs.length > 6 && limit >= jobs.length && (
            <button className="more-button" onClick={() => setLimit(6)}>
              Show fewer{" "}
              <ChevronDown size={15} style={{ transform: "rotate(180deg)" }} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
function Details({ job, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (job && !dialog.current.open) dialog.current.showModal();
    else if (!job && dialog.current.open) dialog.current.close();
  }, [job]);
  return (
    <dialog
      ref={dialog}
      className="details"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      onClose={onClose}
    >
      {job && (
        <div className="detail-inner">
          <div className="detail-top">
            <span>Job details · {job.id}</span>
            <button
              className="icon-button"
              aria-label="Close job details"
              onClick={onClose}
            >
              <X size={22} />
            </button>
          </div>
          <h2>{job.title}</h2>
          <Status job={job} />
          <dl>
            <dt>Client</dt>
            <dd>{job.client}</dd>
            <dt>Brand</dt>
            <dd>{job.brand}</dd>
            <dt>Work type</dt>
            <dd>{job.type}</dd>
            <dt>Priority</dt>
            <dd>{cap(job.priority)}</dd>
            <dt>Deadline</dt>
            <dd>
              <Due job={job} />
              <small className="full-date">{job.due}</small>
            </dd>
            <dt>Owners</dt>
            <dd>
              {job.owners.map((o) => (
                <div className="person" key={o}>
                  <Avatar initials={o} />
                  <div>
                    <strong>{ownerMap[o]?.name || o}</strong>
                    <small>{ownerMap[o]?.role}</small>
                  </div>
                </div>
              ))}
            </dd>
          </dl>
          {atRisk(job, today) && (
            <div className="detail-warning">
              <AlertTriangle size={19} />
              <span>
                {overdue(job, today) ? "This job is past its deadline. " : ""}
                {blocked(job)
                  ? "Work is blocked; the source data does not specify a reason."
                  : ""}
              </span>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
function Select({ value, onChange, label, options }) {
  return (
    <label className="select-wrap">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
function App() {
  const [mode, setMode] = useState("normal");
  const [filters, setFilters] = useState(emptyFilters);
  const [job, setJob] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return (
        localStorage.getItem("workspace-theme") ||
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      );
    } catch {
      return "light";
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("workspace-theme", theme);
    } catch {}
  }, [theme]);
  const items = useMemo(() => dataset(original, mode), [mode]);
  const totals = useMemo(() => counts(items, today), [items]);
  const risks = useMemo(() => clientRisk(items, clients, today), [items]);
  const visible = useMemo(
    () => selectJobs(items, today, filters, ownerMap),
    [items, filters],
  );
  const isFiltered = Object.values(filters).some(Boolean);
  const bucket = useMemo(
    () =>
      Object.fromEntries(
        groups.map((g) => [
          g.id,
          visible.filter((j) => groupOf(j, today) === g.id),
        ]),
      ),
    [visible],
  );
  const patch = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const reset = () => setFilters({ ...emptyFilters });
  const focus = (id) => {
    setFilters((f) => ({
      ...emptyFilters,
      focus: f.focus === id || id === "total" ? "" : id,
    }));
  };
  const selectClient = (name) => {
    setFilters((f) => ({ ...f, client: f.client === name ? "" : name }));
    setMobileNav(false);
  };
  const changeMode = (m) => {
    setMode(m);
    reset();
    setJob(null);
  };
  const riskClientCount = risks.filter((c) => c.attention > 0).length;
  const key = mode + "|" + JSON.stringify(filters);
  return (
    <div className="app">
      {mobileNav && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileNav(false)}
          aria-label="Dismiss navigation overlay"
        />
      )}
      <aside className={"sidebar " + (mobileNav ? "nav-open" : "")}>
        <div className="brand">
          <span className="brand-mark">
            <Layers3 size={22} />
          </span>
          <div>
            <strong>Studio</strong>
            <small>WORKSPACE</small>
          </div>
          <button
            className="icon-button mobile-nav-close"
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="nav-section">
          <div className="nav-label">Workspace</div>
          <button
            className={"nav-link " + (!isFiltered ? "active" : "")}
            onClick={() => {
              reset();
              setMobileNav(false);
            }}
          >
            <LayoutGrid size={18} />
            All work <span className="nav-count">{totals.total}</span>
          </button>
          <button
            className={
              "nav-link " + (filters.focus === "attention" ? "active" : "")
            }
            onClick={() => {
              focus("attention");
              setMobileNav(false);
            }}
          >
            <AlertTriangle size={18} />
            Needs attention{" "}
            <span className="nav-count risk-count">{totals.attention}</span>
          </button>
          <button
            className={
              "nav-link " + (filters.focus === "today" ? "active" : "")
            }
            onClick={() => {
              focus("today");
              setMobileNav(false);
            }}
          >
            <CalendarDays size={18} />
            Due today <span className="nav-count">{totals.today}</span>
          </button>
        </div>
        <div className="nav-section client-nav">
          <div className="nav-label">
            Clients <span>{clients.length}</span>
          </div>
          {clients.map((c) => (
            <button
              key={c.name}
              className={
                "nav-link " + (filters.client === c.name ? "active" : "")
              }
              onClick={() => selectClient(c.name)}
            >
              <span
                className="client-dot"
                style={{ background: clientColor(c.name) }}
              />
              {c.name}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="dataset-panel">
            <div className="dataset-title">
              <SlidersHorizontal size={15} /> Dataset preview
            </div>
            <label className="sr-only" htmlFor="dataset">
              Dataset state
            </label>
            <select
              id="dataset"
              value={mode}
              onChange={(e) => changeMode(e.target.value)}
            >
              <option value="normal">Normal · 50 jobs</option>
              <option value="empty">Empty · 0 jobs</option>
              <option value="overloaded">Overloaded · 250 jobs</option>
            </select>
            <small>Switch to test different volumes.</small>
          </div>
          <div className="account">
            <span className="account-avatar">
              <UsersRound size={18} />
            </span>
            <div>
              <strong>Production team</strong>
              <small>Studio workspace</small>
            </div>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobileNav(true)}
            >
              <Menu size={22} />
            </button>
            <span>Production</span>
            <ChevronRight size={14} />
            <strong>All work</strong>
          </div>
          <div className="top-actions">
            <span className="date-pill">
              <CalendarDays size={16} />{" "}
              {new Intl.DateTimeFormat("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              }).format(new Date(today))}
            </span>
            <button
              className="icon-button theme-button"
              aria-label={
                theme === "light"
                  ? "Switch to dark theme"
                  : "Switch to light theme"
              }
              onClick={() =>
                setTheme((t) => (t === "light" ? "dark" : "light"))
              }
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <h1>All work</h1>
              <p>Start with what needs your attention today.</p>
            </div>
            <span className="snapshot">
              <span />{" "}
              {mode === "normal"
                ? "Normal dataset"
                : mode === "empty"
                  ? "Empty dataset"
                  : "Overloaded dataset"}
            </span>
          </div>
          <div className="metrics" aria-label="Work overview">
            {statDefs.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  className={
                    "metric " +
                    s.tone +
                    (filters.focus === s.id ? " selected" : "")
                  }
                  aria-pressed={
                    s.id === "total" ? !filters.focus : filters.focus === s.id
                  }
                  onClick={() => focus(s.id)}
                >
                  <div className="metric-top">
                    <span className="metric-icon">
                      <Icon size={20} />
                    </span>
                    <ArrowUpRight size={16} className="metric-arrow" />
                  </div>
                  <div className="metric-number">{totals[s.id]}</div>
                  <strong>{s.label}</strong>
                  <small>{s.note}</small>
                </button>
              );
            })}
          </div>
          <button
            className="mobile-risk-summary"
            onClick={() =>
              document
                .getElementById("client-overview")
                .scrollIntoView({ block: "start" })
            }
          >
            <AlertTriangle size={18} />
            <span>
              <strong>{riskClientCount} clients at risk</strong>
              <small>
                {riskClientCount
                  ? risks[0].name +
                    " has " +
                    risks[0].attention +
                    " at-risk jobs"
                  : "No overdue or blocked jobs"}
              </small>
            </span>
            <ChevronRight size={17} />
          </button>
          <div className="workspace-grid">
            <div className="work-pane">
              <div className="section-title">
                <h2>Work queue</h2>
                <span>
                  {visible.length} of {items.length} jobs
                </span>
              </div>
              <div className="filters">
                <div className="search">
                  <Search size={19} />
                  <input
                    aria-label="Search jobs"
                    placeholder="Search jobs, clients, owners..."
                    value={filters.search}
                    onChange={(e) => patch("search", e.target.value)}
                  />
                  {filters.search && (
                    <button
                      className="icon-button"
                      aria-label="Clear search"
                      onClick={() => patch("search", "")}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
                <div className="filter-row">
                  <Filter size={17} className="filter-icon" />
                  <Select
                    label="All clients"
                    value={filters.client}
                    onChange={(v) => patch("client", v)}
                    options={clients.map((c) => ({
                      value: c.name,
                      label: c.name,
                    }))}
                  />
                  <Select
                    label="All statuses"
                    value={filters.status}
                    onChange={(v) => patch("status", v)}
                    options={Object.entries(statuses).map(([value, label]) => ({
                      value,
                      label,
                    }))}
                  />
                  <Select
                    label="Any priority"
                    value={filters.priority}
                    onChange={(v) => patch("priority", v)}
                    options={["urgent", "high", "normal", "low"].map(
                      (value) => ({ value, label: cap(value) }),
                    )}
                  />
                  <Select
                    label="All owners"
                    value={filters.owner}
                    onChange={(v) => patch("owner", v)}
                    options={people.map((p) => ({
                      value: p.initials,
                      label: p.name,
                    }))}
                  />
                </div>
                {isFiltered && (
                  <div className="active-filter">
                    {filters.focus && (
                      <span className="focus-chip">
                        {filters.focus === "attention"
                          ? "Needs attention"
                          : filters.focus === "today"
                            ? "Due today"
                            : cap(filters.focus)}
                        <button
                          aria-label="Remove summary filter"
                          onClick={() => patch("focus", "")}
                        >
                          <X size={14} />
                        </button>
                      </span>
                    )}
                    <button className="clear" onClick={reset}>
                      Clear all filters
                    </button>
                  </div>
                )}
              </div>
              {visible.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <Inbox size={32} />
                  </span>
                  <h3>
                    {items.length ? "No matching jobs" : "No work to show"}
                  </h3>
                  <p>
                    {items.length
                      ? "Try a different search or remove your filters."
                      : "There are no jobs in this dataset. Switch back to normal to see the work queue."}
                  </p>
                  <button
                    className="primary-button"
                    onClick={items.length ? reset : () => changeMode("normal")}
                  >
                    {items.length ? "Clear filters" : "Restore normal dataset"}
                  </button>
                </div>
              ) : (
                groups.map((g) => (
                  <Group
                    key={g.id}
                    group={g}
                    jobs={bucket[g.id]}
                    onOpen={setJob}
                    resetKey={key}
                    filtered={isFiltered}
                  />
                ))
              )}
            </div>
            <aside className="insights" id="client-overview">
              <div className="section-title">
                <h2>Client overview</h2>
                <span>{clients.length} clients</span>
              </div>
              <section className="risk-panel">
                <div className="risk-heading">
                  <span className="risk-icon">
                    <AlertTriangle size={19} />
                  </span>
                  <div>
                    <strong>{riskClientCount} clients at risk</strong>
                    <small>
                      {totals.attention} distinct jobs need attention
                    </small>
                  </div>
                </div>
                <div className="risk-list">
                  {risks.map((c) => (
                    <button
                      aria-pressed={filters.client === c.name}
                      className={
                        "risk-row " +
                        (filters.client === c.name ? "risk-active" : "")
                      }
                      key={c.name}
                      onClick={() => selectClient(c.name)}
                    >
                      <div className="risk-name">
                        <span
                          className="client-dot"
                          style={{ background: clientColor(c.name) }}
                        />
                        <strong>{c.name}</strong>
                        <ChevronRight size={16} />
                      </div>
                      <div className="risk-numbers">
                        <span>{c.attention} at risk</span>
                        <span>{c.total} jobs</span>
                      </div>
                      <div className="risk-track">
                        <div
                          style={{
                            width:
                              (c.total ? (c.attention / c.total) * 100 : 0) +
                              "%",
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
                <div className="risk-footer">
                  <span className="legend-dot" /> At risk = overdue or blocked
                </div>
              </section>
              <section className="progress-panel">
                <div className="progress-title">
                  <span className="progress-icon">
                    <CircleCheck size={19} />
                  </span>
                  <div>
                    <h3>Completion</h3>
                    <small>All jobs</small>
                  </div>
                </div>
                <div className="progress-value">
                  <strong>
                    {totals.total
                      ? Math.round((totals.done / totals.total) * 100)
                      : 0}
                    %
                  </strong>
                  <span>
                    {totals.done} of {totals.total} done
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    style={{
                      width:
                        (totals.total
                          ? (totals.done / totals.total) * 100
                          : 0) + "%",
                    }}
                  />
                </div>
                <button className="link-button" onClick={() => focus("done")}>
                  View completed <ArrowRight size={15} />
                </button>
              </section>
            </aside>
          </div>
          <footer>
            Studio Workspace <span>·</span> Dates are based on the supplied data
            snapshot.
          </footer>
        </div>
      </main>
      <Details job={job} onClose={() => setJob(null)} />
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
