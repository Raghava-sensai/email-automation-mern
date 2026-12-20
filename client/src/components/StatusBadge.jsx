import React from "react";

export function StatusBadge({ status }) {
  const normalized = String(status || "unknown").toLowerCase();
  return <span className={`badge badge-${normalized}`}>{normalized}</span>;
}
