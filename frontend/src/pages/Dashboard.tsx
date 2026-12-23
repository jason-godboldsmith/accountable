import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import { useDashboard } from "../hooks/queries";
import { money, moneyShort, percent } from "../lib/format";
import type { Dashboard as DashboardData } from "../api/types";

const PERIODS = [
  { value: "qtd", label: "Quarter to date" },
  { value: "ytd", label: "Year to date" },
  { value: "last_quarter", label: "Last quarter" },
  { value: "last_year", label: "Last year" },
];
const FOLLOW_UP_RANGES = [
  { value: "week", label: "This week" },
  { value: "month", label: "Month" },
  { value: "quarter", label: "Quarter" },
];

const STAGE_COLORS: Record<string, string> = {
  new: "var(--sea)",
  qualified: "var(--marigold)",
  proposal: "var(--coral)",
  negotiation: "var(--cerulean)",
};

export default function Dashboard() {
  const [period, setPeriod] = useState("qtd");
  const [followUps, setFollowUps] = useState("week");
  const { data, isLoading } = useDashboard(period, followUps);

  if (isLoading || !data) return <p className="page-loading">Loading dashboard…</p>;

  const won = data.won;
  const open = data.open;
  const chartPoints = data.won_chart.points.map(
    (point: { week_start?: string; month?: string; value: number }) => ({
      label: point.week_start ?? point.month ?? "",
      value: point.value,
    })
  );

  return (
    <div className="dashboard">
      <div className="page-head">
        <div>
          <div className="dow">{formatToday(data.today)}</div>
          <h1 className="hello">Good afternoon</h1>
        </div>
        <div className="head-actions">
          <div className="search">
            <input placeholder="Search" aria-label="Search" />
          </div>
          <button className="btn">+ New deal</button>
        </div>
      </div>

      <div className="dash-grid">
        <div className="dash-main">
          <section className="dash-group">
            <div className="group-title">
              <span>Won</span>
              <div className="seg" role="group" aria-label="Period">
                {PERIODS.map((item) => (
                  <button
                    key={item.value}
                    className={period === item.value ? "on" : ""}
                    onClick={() => setPeriod(item.value)}
                    aria-pressed={period === item.value}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="tiles">
              <div className="tile">
                <span className="label">Revenue won</span>
                <span className="value">{money(won.revenue_won)}</span>
                <span className="sub">
                  {won.start} – {won.end}
                </span>
              </div>
              <div className="tile">
                <span className="label">Deals won</span>
                <span className="value">{won.deals_won}</span>
                <span className="sub">{won.deals_lost} lost in the period</span>
              </div>
              <div className="tile">
                <span className="label">Win rate</span>
                <span className="value">{won.win_rate === null ? "–" : percent(won.win_rate)}</span>
                <span className="sub">
                  {won.deals_won} won, {won.deals_lost} lost
                </span>
              </div>
            </div>
            <div className="split">
              <div className="panel">
                <h2>Revenue won</h2>
                <Chart data={chartPoints} type="line" />
              </div>
              <div className="panel">
                <h2>Deals won</h2>
                <Chart data={chartPoints} type="bar" />
              </div>
            </div>
          </section>

          <section className="dash-group">
            <div className="group-title">
              <span>Open today</span>
              <span className="late-note">{open.late_count} deals running late</span>
            </div>
            <div className="tiles">
              <div className="tile">
                <span className="label">Open pipeline</span>
                <span className="value">{money(open.open_pipeline)}</span>
                <span className="sub">{open.open_deal_count} open deals</span>
              </div>
              <div className="tile">
                <span className="label">Expected revenue</span>
                <span className="value">{money(open.expected_revenue)}</span>
                <span className="sub">value × probability of close</span>
              </div>
            </div>
            <div className="panel">
              <h2>Pipeline by stage</h2>
              <div className="funnel">
                {data.funnel.map((row: DashboardData["funnel"][number]) => (
                  <div className="row" key={row.stage}>
                    <div className="name">
                      {row.stage}
                      <span className="meta">
                        {row.count} deals · {row.usual_probability}%
                      </span>
                    </div>
                    <div className="track">
                      <div
                        className="fill"
                        style={{
                          width: `${Math.max(row.share * 100, 2)}%`,
                          background: STAGE_COLORS[row.stage] ?? "var(--sea)",
                        }}
                      />
                    </div>
                    <div className="right">
                      {money(row.value)}
                      <span className="exp">expected {money(row.expected_revenue)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="dash-side">
          <FollowUps data={data.follow_ups} range={followUps} onChange={setFollowUps} />
          <RecentActivity entries={data.recent_activity} />
        </aside>
      </div>
    </div>
  );
}

function Chart({ data, type }: { data: { label: string; value: number }[]; type: "line" | "bar" }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={160}>
        {type === "line" ? (
          <LineChart data={data}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
              minTickGap={20}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
              tickFormatter={(v) => moneyShort(v)}
              width={48}
            />
            <Tooltip formatter={(value) => money(Number(value))} />
            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--sea-green-text)"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        ) : (
          <BarChart data={data}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
              minTickGap={20}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
              tickFormatter={(v) => moneyShort(v)}
              width={48}
            />
            <Tooltip formatter={(value) => money(Number(value))} />
            <Bar dataKey="value" fill="var(--ink)" radius={3} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

function FollowUps({
  data,
  range,
  onChange,
}: {
  data: DashboardData["follow_ups"];
  range: string;
  onChange: (value: string) => void;
}) {
  const overdue = data.filter((item) => item.overdue);
  const upcoming = data.filter((item) => !item.overdue);
  return (
    <section className="panel followups">
      <div className="panel-head">
        <h2>Follow-ups</h2>
        <div className="seg" role="group" aria-label="Follow-up range">
          {FOLLOW_UP_RANGES.map((item) => (
            <button
              key={item.value}
              className={range === item.value ? "on" : ""}
              onClick={() => onChange(item.value)}
              aria-pressed={range === item.value}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {overdue.length > 0 && (
        <>
          <h3 className="list-head overdue">Overdue</h3>
          <FollowUpRows items={overdue} />
        </>
      )}
      <h3 className="list-head">Upcoming</h3>
      {upcoming.length === 0 && <p className="empty">No follow-ups in this range.</p>}
      <FollowUpRows items={upcoming} />
    </section>
  );
}

function FollowUpRows({ items }: { items: DashboardData["follow_ups"] }) {
  return (
    <ul className="followup-list">
      {items.map((item) => (
        <li key={item.id}>
          <input type="checkbox" aria-label={`Mark ${item.description} done`} />
          <span className="followup-body">
            <span className="followup-desc">{item.description}</span>
            <span className="followup-rel">
              on {item.contact_name ? `contact: ${item.contact_name}` : `deal: ${item.deal_name}`}
            </span>
          </span>
          <span className={`chip ${item.overdue ? "overdue" : item.today ? "today" : "soon"}`}>
            {item.overdue
              ? `${Math.abs(item.days)} days`
              : item.today
                ? "Today"
                : item.follow_up_date.slice(5)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentActivity({ entries }: { entries: DashboardData["recent_activity"] }) {
  if (entries.length === 0)
    return (
      <section className="panel">
        <p className="empty">No recent activity.</p>
      </section>
    );
  return (
    <section className="panel recent">
      <h2>Recent activity</h2>
      <ul className="activity-list">
        {entries.map((entry, index) => {
          if (entry.kind === "activity" && entry.activity) {
            const a = entry.activity;
            return (
              <li key={`a-${a.id}-${index}`}>
                <span className="activity-icon" aria-hidden="true">
                  {a.type === "call" ? "☎" : a.type === "email" ? "✉" : "●"}
                </span>
                <span>
                  <span className="activity-desc">{a.description}</span>
                  <span className="activity-meta">
                    {a.deal_id ? `on deal: ${a.deal_id}` : ""} · {entry.at.slice(5, 16)}
                  </span>
                </span>
              </li>
            );
          }
          const c = entry.stage_change;
          if (!c) return null;
          return (
            <li key={`c-${c.id}-${index}`}>
              <span className="activity-icon move" aria-hidden="true">
                →
              </span>
              <span>
                <span className="activity-desc">
                  Moved from {c.from_stage} to {c.to_stage}
                </span>
                <span className="activity-meta">
                  on deal: {c.deal_id} · {entry.at.slice(5, 16)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function formatToday(iso: string): string {
  const date = new Date(iso + "T00:00:00");
  return date
    .toLocaleDateString("en-GB", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    })
    .toUpperCase();
}
