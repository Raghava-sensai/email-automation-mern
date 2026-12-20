import React, { useState } from "react";
import { EmptyState, LoadingState } from "../components/EmptyState.jsx";

const EMPTY_FORM = {
  name: "",
  eventName: "user.signup",
  templateId: "",
  isActive: true,
  useCondition: false,
  conditionField: "credits",
  conditionOperator: "lt",
  conditionValue: "10"
};

function parseConditionValue(raw) {
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw !== "" && !Number.isNaN(Number(raw))) return Number(raw);
  return raw;
}

export function TriggersPage({
  triggers,
  templates,
  loading,
  onCreate,
  onUpdate,
  onDelete
}) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const startEdit = (trigger) => {
    setEditingId(trigger._id);
    setForm({
      name: trigger.name,
      eventName: trigger.eventName,
      templateId: trigger.templateId?._id || trigger.templateId || "",
      isActive: Boolean(trigger.isActive),
      useCondition: Boolean(trigger.condition),
      conditionField: trigger.condition?.field || "credits",
      conditionOperator: trigger.condition?.operator || "lt",
      conditionValue:
        trigger.condition?.value !== undefined ? String(trigger.condition.value) : "10"
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      name: form.name,
      eventName: form.eventName,
      templateId: form.templateId,
      isActive: form.isActive,
      condition: form.useCondition
        ? {
            field: form.conditionField,
            operator: form.conditionOperator,
            value: parseConditionValue(form.conditionValue)
          }
        : null
    };

    try {
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      resetForm();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading triggers..." />;

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Triggers</h1>
          <p className="muted">
            Link product events to a required email template with optional conditions.
          </p>
        </div>
      </div>

      <div className="two-col">
        <form className="card form" onSubmit={handleSubmit}>
          <div className="card-header">
            <h2>{editingId ? "Edit Trigger" : "New Trigger"}</h2>
            {editingId && (
              <button type="button" className="btn btn-link" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>

          <label className="field">
            <span>Trigger Name</span>
            <input
              type="text"
              required
              placeholder="e.g. Notify Low Credits"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Event Name</span>
            <input
              type="text"
              required
              placeholder="e.g. credits.low"
              value={form.eventName}
              onChange={(e) => setForm({ ...form, eventName: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Email Template (Required)</span>
            <select
              required
              value={form.templateId}
              onChange={(e) => setForm({ ...form, templateId: e.target.value })}
            >
              <option value="">-- Select a template --</option>
              {templates.map((tpl) => (
                <option key={tpl._id} value={tpl._id}>
                  {tpl.name}
                </option>
              ))}
            </select>
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <span>Active (fires when matching events arrive)</span>
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.useCondition}
              onChange={(e) => setForm({ ...form, useCondition: e.target.checked })}
            />
            <span>Add optional metadata condition</span>
          </label>

          {form.useCondition && (
            <div className="condition-grid">
              <label className="field">
                <span>Field</span>
                <input
                  type="text"
                  required
                  placeholder="credits"
                  value={form.conditionField}
                  onChange={(e) =>
                    setForm({ ...form, conditionField: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Operator</span>
                <select
                  value={form.conditionOperator}
                  onChange={(e) =>
                    setForm({ ...form, conditionOperator: e.target.value })
                  }
                >
                  <option value="eq">eq (=)</option>
                  <option value="neq">neq (!=)</option>
                  <option value="lt">lt (&lt;)</option>
                  <option value="gt">gt (&gt;)</option>
                </select>
              </label>
              <label className="field">
                <span>Value</span>
                <input
                  type="text"
                  required
                  placeholder="10"
                  value={form.conditionValue}
                  onChange={(e) =>
                    setForm({ ...form, conditionValue: e.target.value })
                  }
                />
              </label>
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Update Trigger" : "Create Trigger"}
            </button>
          </div>
        </form>

        <div className="card">
          <div className="card-header">
            <h2>Automation Rules ({triggers.length})</h2>
          </div>

          {triggers.length === 0 ? (
            <EmptyState
              title="No triggers configured"
              description="Create a trigger rule to connect an event to an email template."
            />
          ) : (
            <div className="item-list">
              {triggers.map((tr) => (
                <div key={tr._id} className="item-card">
                  <div className="item-card-top">
                    <div>
                      <h3>{tr.name}</h3>
                      <p className="muted small">
                        Event: <code>{tr.eventName}</code> &rarr; Template:{" "}
                        <strong>{tr.templateId?.name || "Unknown"}</strong>
                      </p>
                      {tr.condition && (
                        <p className="muted small">
                          Condition:{" "}
                          <code>
                            metadata.{tr.condition.field} {tr.condition.operator}{" "}
                            {String(tr.condition.value)}
                          </code>
                        </p>
                      )}
                    </div>
                    <div className="btn-group">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          tr.isActive ? "btn-success" : "btn-secondary"
                        }`}
                        onClick={() => onUpdate(tr._id, { isActive: !tr.isActive })}
                      >
                        {tr.isActive ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEdit(tr)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDelete(tr._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
