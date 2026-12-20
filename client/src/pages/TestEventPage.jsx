import React, { useState } from "react";
import { api } from "../api/client.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { EmptyState } from "../components/EmptyState.jsx";

const PRESETS = {
  "credits.low": {
    email: "aarav@example.com",
    name: "Aarav",
    credits: 5
  },
  "user.signup": {
    email: "aarav@example.com",
    name: "Aarav",
    appName: "EmailFlow"
  },
  "order.completed": {
    email: "aarav@example.com",
    name: "Aarav",
    orderId: "ORD-1042",
    amount: "$49.00"
  },
  "user.login": {
    email: "aarav@example.com",
    name: "Aarav",
    device: "Chrome on Windows",
    location: "Visakhapatnam, IN",
    loginTime: "2026-12-20 00:30 IST"
  }
};

export function TestEventPage({ onFired, onError }) {
  const [eventName, setEventName] = useState("credits.low");
  const [metadataText, setMetadataText] = useState(
    JSON.stringify(PRESETS["credits.low"], null, 2)
  );
  const [jsonError, setJsonError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [response, setResponse] = useState(null);

  const applyPreset = (name) => {
    setEventName(name);
    setMetadataText(JSON.stringify(PRESETS[name], null, 2));
    setJsonError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setJsonError(null);
    let parsedMetadata;
    try {
      parsedMetadata = JSON.parse(metadataText || "{}");
    } catch {
      setJsonError("Malformed JSON in event metadata.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.fireEvent({
        eventName,
        metadata: parsedMetadata
      });
      setResponse(res.data);
      onFired();
    } catch (err) {
      onError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Test Event</h1>
          <p className="muted">
            Fire an event directly against <code>POST /api/events</code> and inspect
            per-trigger results immediately.
          </p>
        </div>
      </div>

      <div className="two-col">
        <form className="card form" onSubmit={handleSubmit}>
          <div className="preset-row">
            <span className="muted small">Presets:</span>
            {Object.keys(PRESETS).map((name) => (
              <button
                key={name}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => applyPreset(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <label className="field">
            <span>Event Name</span>
            <input
              type="text"
              required
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Metadata JSON (must include email)</span>
            <textarea
              className="mono"
              rows={9}
              value={metadataText}
              onChange={(e) => setMetadataText(e.target.value)}
            />
          </label>

          {jsonError && <div className="alert alert-error">{jsonError}</div>}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Sending Event..." : "Fire Event"}
          </button>
        </form>

        <div className="card">
          <div className="card-header">
            <h2>Execution Summary</h2>
          </div>

          {!response ? (
            <EmptyState
              title="Ready to test"
              description="Send a test event to see which triggers matched, skipped, failed, or sent."
            />
          ) : (
            <div className="result-pane">
              <p className="small muted">
                Matched <strong>{response.matchedCount}</strong> trigger(s) for{" "}
                <code>{response.eventName}</code> &rarr;{" "}
                <strong>{response.recipientEmail}</strong>
              </p>

              {response.results.length === 0 ? (
                <EmptyState
                  title="No matching triggers"
                  description="Create a trigger for this event name first."
                />
              ) : (
                <div className="item-list">
                  {response.results.map((r) => (
                    <div key={r.logId} className="item-card">
                      <div className="item-card-top">
                        <div>
                          <h3>{r.triggerName}</h3>
                          {r.renderedSubject && (
                            <p className="muted small">{r.renderedSubject}</p>
                          )}
                          {r.reason && <p className="muted small">{r.reason}</p>}
                        </div>
                        <StatusBadge status={r.status} />
                      </div>
                      {r.previewUrl && (
                        <a
                          href={r.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                        >
                          View Sent Email
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <details className="raw-json">
                <summary>Raw API Response</summary>
                <pre className="mono">{JSON.stringify(response, null, 2)}</pre>
              </details>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
