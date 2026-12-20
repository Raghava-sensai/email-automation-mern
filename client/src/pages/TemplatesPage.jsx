import React, { useState } from "react";
import { EmptyState, LoadingState } from "../components/EmptyState.jsx";

const EMPTY_FORM = {
  name: "",
  subject: "",
  htmlBody: "<p>Hi {{name}},</p>\n<p>Your message goes here.</p>"
};

export function TemplatesPage({ templates, loading, onCreate, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const startEdit = (tpl) => {
    setEditingId(tpl._id);
    setForm({ name: tpl.name, subject: tpl.subject, htmlBody: tpl.htmlBody });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await onUpdate(editingId, form);
      } else {
        await onCreate(form);
      }
      resetForm();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading templates..." />;

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Templates</h1>
          <p className="muted">
            Create HTML templates with <code>{"{{variable}}"}</code> placeholders.
            Variables are extracted automatically on save.
          </p>
        </div>
      </div>

      <div className="two-col">
        <form className="card form" onSubmit={handleSubmit}>
          <div className="card-header">
            <h2>{editingId ? "Edit Template" : "New Template"}</h2>
            {editingId && (
              <button type="button" className="btn btn-link" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>

          <label className="field">
            <span>Template Name</span>
            <input
              type="text"
              required
              placeholder="e.g. Low Credits Alert"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Subject</span>
            <input
              type="text"
              required
              placeholder="Hi {{name}}, your credits are low"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </label>

          <label className="field">
            <span>HTML Body</span>
            <textarea
              rows={9}
              required
              value={form.htmlBody}
              onChange={(e) => setForm({ ...form, htmlBody: e.target.value })}
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Update Template" : "Create Template"}
            </button>
          </div>
        </form>

        <div className="card">
          <div className="card-header">
            <h2>Saved Templates ({templates.length})</h2>
          </div>

          {templates.length === 0 ? (
            <EmptyState
              title="No templates yet"
              description="Create your first HTML email template using the form on the left."
            />
          ) : (
            <div className="item-list">
              {templates.map((tpl) => (
                <div key={tpl._id} className="item-card">
                  <div className="item-card-top">
                    <div>
                      <h3>{tpl.name}</h3>
                      <p className="muted small">{tpl.subject}</p>
                    </div>
                    <div className="btn-group">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEdit(tpl)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDelete(tpl._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="tag-row">
                    {tpl.variables?.length ? (
                      tpl.variables.map((v) => (
                        <span key={v} className="var-tag">
                          {`{{${v}}}`}
                        </span>
                      ))
                    ) : (
                      <span className="muted small">No dynamic variables</span>
                    )}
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
