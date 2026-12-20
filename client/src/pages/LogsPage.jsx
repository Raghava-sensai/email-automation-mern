import React, { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { EmptyState, LoadingState } from "../components/EmptyState.jsx";

const STATUS_TABS = ["", "sent", "failed", "skipped"];

export function LogsPage({ refreshToken, onError }) {
  const [status, setStatus] = useState("");
  const [eventName, setEventName] = useState("");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.getLogs({ status, eventName, email, page, limit: 15 });
      setLogs(res.data);
      setPagination(res.pagination);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, page, refreshToken]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadLogs();
  };

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Delivery Logs</h1>
          <p className="muted">
            Inspect sent, failed, and skipped deliveries with clickable Ethereal previews.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="filters-bar">
          <div className="tabs">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab || "all"}
                type="button"
                className={`tab-btn ${status === tab ? "active" : ""}`}
                onClick={() => {
                  setStatus(tab);
                  setPage(1);
                }}
              >
                {tab || "all"}
              </button>
            ))}
          </div>

          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Filter event..."
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
            />
            <input
              type="text"
              placeholder="Filter email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              Apply
            </button>
          </form>
        </div>

        {loading ? (
          <LoadingState label="Loading delivery logs..." />
        ) : logs.length === 0 ? (
          <EmptyState
            title="No delivery logs found"
            description="Try clearing filters or firing a test event."
          />
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Event</th>
                  <th>Recipient</th>
                  <th>Trigger</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="small muted">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <code>{log.eventName}</code>
                    </td>
                    <td>{log.recipientEmail}</td>
                    <td>{log.triggerId?.name || "—"}</td>
                    <td>
                      <StatusBadge status={log.status} />
                    </td>
                    <td>
                      {log.previewUrl ? (
                        <a
                          href={log.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-link"
                        >
                          View Sent Email
                        </a>
                      ) : log.errorMessage ? (
                        <span className="small muted">{log.errorMessage}</span>
                      ) : (
                        <span className="small muted">{log.durationMs} ms</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pagination">
              <span className="muted small">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
