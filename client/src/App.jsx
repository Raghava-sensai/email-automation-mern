import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api/client.js";
import { Layout } from "./components/Layout.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { TemplatesPage } from "./pages/TemplatesPage.jsx";
import { TriggersPage } from "./pages/TriggersPage.jsx";
import { PreviewPage } from "./pages/PreviewPage.jsx";
import { TestEventPage } from "./pages/TestEventPage.jsx";
import { LogsPage } from "./pages/LogsPage.jsx";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [triggers, setTriggers] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, healthRes, tplRes, trgRes, logsRes] = await Promise.all([
        api.getStats(),
        api.getHealth().catch(() => null),
        api.getTemplates(),
        api.getTriggers(),
        api.getLogs({ page: 1, limit: 6 })
      ]);
      setStats(statsRes.data);
      setHealth(healthRes);
      setTemplates(tplRes.data);
      setTriggers(trgRes.data);
      setRecentLogs(logsRes.data);
      setRefreshToken((n) => n + 1);
    } catch (err) {
      showToast("error", err.message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateTemplate = async (data) => {
    try {
      await api.createTemplate(data);
      showToast("success", "Template created.");
      await loadAll();
    } catch (err) {
      showToast("error", err.message);
      throw err;
    }
  };

  const handleUpdateTemplate = async (id, data) => {
    try {
      await api.updateTemplate(id, data);
      showToast("success", "Template updated.");
      await loadAll();
    } catch (err) {
      showToast("error", err.message);
      throw err;
    }
  };

  const handleDeleteTemplate = async (id) => {
    try {
      await api.deleteTemplate(id);
      showToast("success", "Template deleted.");
      await loadAll();
    } catch (err) {
      showToast("error", err.message);
    }
  };

  const handleCreateTrigger = async (data) => {
    try {
      await api.createTrigger(data);
      showToast("success", "Trigger created.");
      await loadAll();
    } catch (err) {
      showToast("error", err.message);
      throw err;
    }
  };

  const handleUpdateTrigger = async (id, data) => {
    try {
      await api.updateTrigger(id, data);
      showToast("success", "Trigger updated.");
      await loadAll();
    } catch (err) {
      showToast("error", err.message);
    }
  };

  const handleDeleteTrigger = async (id) => {
    try {
      await api.deleteTrigger(id);
      showToast("success", "Trigger deleted.");
      await loadAll();
    } catch (err) {
      showToast("error", err.message);
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case "templates":
        return (
          <TemplatesPage
            templates={templates}
            loading={loading}
            onCreate={handleCreateTemplate}
            onUpdate={handleUpdateTemplate}
            onDelete={handleDeleteTemplate}
          />
        );
      case "triggers":
        return (
          <TriggersPage
            triggers={triggers}
            templates={templates}
            loading={loading}
            onCreate={handleCreateTrigger}
            onUpdate={handleUpdateTrigger}
            onDelete={handleDeleteTrigger}
          />
        );
      case "preview":
        return (
          <PreviewPage
            templates={templates}
            onError={(msg) => showToast("error", msg)}
          />
        );
      case "test-event":
        return (
          <TestEventPage
            onFired={() => {
              showToast("success", "Event processed.");
              loadAll();
            }}
            onError={(msg) => showToast("error", msg)}
          />
        );
      case "logs":
        return (
          <LogsPage
            refreshToken={refreshToken}
            onError={(msg) => showToast("error", msg)}
          />
        );
      default:
        return (
          <DashboardPage
            stats={stats}
            health={health}
            recentLogs={recentLogs}
            loading={loading}
            onNavigate={setActivePage}
          />
        );
    }
  };

  return (
    <Layout activePage={activePage} onNavigate={setActivePage} onRefresh={loadAll}>
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <span>{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
          >
            &times;
          </button>
        </div>
      )}
      {renderPage()}
    </Layout>
  );
}
