import React from "react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "templates", label: "Templates" },
  { id: "triggers", label: "Triggers" },
  { id: "preview", label: "Preview" },
  { id: "test-event", label: "Test Event" },
  { id: "logs", label: "Delivery Logs" }
];

export function Layout({ activePage, onNavigate, onRefresh, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">EA</div>
          <div>
            <div className="brand-title">Email Automation</div>
            <div className="brand-sub">MERN Console</div>
          </div>
        </div>
        <nav className="nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activePage === item.id ? "active" : ""}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="btn btn-secondary btn-full" onClick={onRefresh}>
            Refresh Data
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
