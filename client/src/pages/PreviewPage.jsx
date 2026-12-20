import React, { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { EmptyState } from "../components/EmptyState.jsx";

const DEFAULT_METADATA = JSON.stringify(
  {
    name: "Aarav",
    appName: "EmailFlow",
    credits: 5,
    orderId: "ORD-1042",
    amount: "$49.00"
  },
  null,
  2
);

export function PreviewPage({ templates, onError }) {
  const [templateId, setTemplateId] = useState("");
  const [metadataText, setMetadataText] = useState(DEFAULT_METADATA);
  const [preview, setPreview] = useState(null);
  const [jsonError, setJsonError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!templateId && templates.length > 0) {
      setTemplateId(templates[0]._id);
    }
  }, [templates, templateId]);

  const handlePreview = async (e) => {
    e.preventDefault();
    setJsonError(null);
    let parsedMetadata;
    try {
      parsedMetadata = JSON.parse(metadataText || "{}");
    } catch {
      setJsonError("Invalid JSON in sample metadata payload.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.previewEmail({
        templateId,
        metadata: parsedMetadata
      });
      setPreview(res.data);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Live Preview</h1>
          <p className="muted">
            Render a template against sample JSON metadata and catch missing variables.
          </p>
        </div>
      </div>

      <div className="two-col">
        <form className="card form" onSubmit={handlePreview}>
          <label className="field">
            <span>Template</span>
            <select
              required
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              <option value="">-- Select a template --</option>
              {templates.map((tpl) => (
                <option key={tpl._id} value={tpl._id}>
                  {tpl.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Sample Metadata JSON</span>
            <textarea
              className="mono"
              rows={11}
              value={metadataText}
              onChange={(e) => setMetadataText(e.target.value)}
            />
          </label>

          {jsonError && <div className="alert alert-error">{jsonError}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !templateId}
          >
            {loading ? "Rendering..." : "Render Preview"}
          </button>
        </form>

        <div className="card">
          <div className="card-header">
            <h2>Rendered Output</h2>
          </div>

          {!preview ? (
            <EmptyState
              title="No preview yet"
              description="Select a template, edit the sample JSON, and click Render Preview."
            />
          ) : (
            <div className="preview-pane">
              <div className="preview-meta">
                <div>
                  <span className="muted small">Subject:</span>{" "}
                  <strong>{preview.renderedSubject}</strong>
                </div>
                {preview.missingVariables?.length > 0 && (
                  <div className="alert alert-warning">
                    Missing variable(s):{" "}
                    {preview.missingVariables.map((v) => (
                      <code key={v} className="inline-gap">
                        {`{{${v}}}`}
                      </code>
                    ))}
                  </div>
                )}
              </div>
              <iframe
                title="Email HTML preview"
                className="preview-frame"
                sandbox=""
                srcDoc={preview.renderedHtml}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
