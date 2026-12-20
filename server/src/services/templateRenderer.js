const VAR_REGEX = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g;

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const extractVariables = (...texts) => {
  const found = new Set();
  for (const text of texts) {
    if (typeof text !== "string") continue;
    VAR_REGEX.lastIndex = 0;
    let match;
    while ((match = VAR_REGEX.exec(text)) !== null) {
      found.add(match[1]);
    }
  }
  return Array.from(found);
};

const resolvePath = (obj, path) => {
  if (!obj || typeof obj !== "object") return undefined;
  return path.split(".").reduce((acc, key) => {
    if (acc === null || acc === undefined || typeof acc !== "object") return undefined;
    return acc[key];
  }, obj);
};

export const renderString = (templateStr, data, { escape = false } = {}) => {
  const missing = new Set();
  const rendered = String(templateStr ?? "").replace(VAR_REGEX, (fullMatch, key) => {
    const val = resolvePath(data, key);
    if (val === undefined || val === null || val === "") {
      missing.add(key);
      return fullMatch;
    }
    return escape ? escapeHtml(val) : String(val);
  });
  return { rendered, missing: Array.from(missing) };
};

export const renderTemplate = (template, metadata = {}) => {
  const subjectResult = renderString(template.subject, metadata, { escape: false });
  const htmlResult = renderString(template.htmlBody, metadata, { escape: true });
  const missingVariables = Array.from(
    new Set([...subjectResult.missing, ...htmlResult.missing])
  );

  return {
    subject: subjectResult.rendered,
    html: htmlResult.rendered,
    missingVariables
  };
};
