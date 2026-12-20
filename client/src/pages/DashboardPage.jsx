import React from "react";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { EmptyState, LoadingState } from "../components/EmptyState.jsx";

export function DashboardPage({ stats, health, recentLogs, loading, onNavigate }) {
  if (loading) return <LoadingState label="Loading dashboard metrics..." />;

  const cards = [
    { label: "Total Sent", value: stats?.sent ?? 0, tone: "sent" },
    { label: "Failed", value: stats?.failed ?? 0, tone: "failed" },
    { label: "Skipped", value: stats?.skipped ?? 0, tone: "skipped" },
    { label: "Success Rate", value: `${stats?.successRate ?? 0}%`, tone: "neutral" },
    { label: "Templates", value: stats?.templateCount ?? 0, tone: "neutral" },
    {
      label: "Active Triggers",
      value: `${stats?.activeTriggerCount ?? 0} / ${stats?.triggerCount ?? 0}`,
      tone: "neutral"
    }
  ];

  const dbConnected = health?.database === "connected";

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Live delivery metrics from MongoDB aggregation</p>
        </div>
        <div className="btn-group">
          {health && (
            <div className="health-pills">
              <span className={`pill ${dbConnected ? "pill-ok" : "pill-err"}`}>
                DB: {health.database}
              </span>
              <span className="pill pill-info">
                Email: {health.emailProvider}
              </span>
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("test-event")}
          >
            Send Test Event
          </button>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => (
          <div key={card.label} className={`stat-card stat-${card.tone}`}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h2>Deliveries by Event</h2>
          </div>
          {!stats?.byEvent?.length ? (
            <EmptyState
              title="No deliveries yet"
              description="Fire a test event to see per-event analytics here."
            />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Sent</th>
                  <th>Failed</th>
                  <th>Skipped</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {stats.byEvent.map((row) => (
                  <tr key={row.eventName}>
                    <td>
                      <code>{row.eventName}</code>
                    </td>
                    <td>{row.sent}</td>
                    <td>{row.failed}</td>
                    <td>{row.skipped}</td>
                    <td>{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Recent Activity</h2>
            <button
              type="button"
              className="btn btn-link"
              onClick={() => onNavigate("logs")}
            >
              View all
            </button>
          </div>
          {!recentLogs?.length ? (
            <EmptyState
              title="No recent logs"
              description="Once triggers run, delivery logs will appear here."
            />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Recipient</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.slice(0, 6).map((log) => (
                  <tr key={log._id}>
                    <td>
                      <code>{log.eventName}</code>
                    </td>
                    <td className="truncate">{log.recipientEmail}</td>
                    <td>
                      <StatusBadge status={log.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
