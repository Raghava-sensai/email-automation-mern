const getNestedValue = (obj, fieldPath) => {
  if (!obj || typeof obj !== "object" || !fieldPath) return undefined;
  return fieldPath.split(".").reduce((acc, part) => {
    if (acc === null || acc === undefined || typeof acc !== "object") return undefined;
    return acc[part];
  }, obj);
};

export const evaluateCondition = (condition, metadata = {}) => {
  if (!condition || !condition.field) {
    return { matched: true, reason: null };
  }

  const normalizedField = condition.field.startsWith("metadata.")
    ? condition.field.slice("metadata.".length)
    : condition.field;

  const actual = getNestedValue(metadata, normalizedField);
  const expected = condition.value;

  if (actual === undefined) {
    return {
      matched: false,
      reason: `Condition skipped: metadata.${normalizedField} is missing`
    };
  }

  switch (condition.operator) {
    case "eq":
      return actual === expected
        ? { matched: true, reason: null }
        : {
            matched: false,
            reason: `Condition not met: metadata.${normalizedField} (${actual}) !== ${expected}`
          };
    case "neq":
      return actual !== expected
        ? { matched: true, reason: null }
        : {
            matched: false,
            reason: `Condition not met: metadata.${normalizedField} (${actual}) === ${expected}`
          };
    case "lt": {
      const a = Number(actual);
      const b = Number(expected);
      if (Number.isNaN(a) || Number.isNaN(b)) {
        return {
          matched: false,
          reason: `Condition not met: non-numeric comparison for metadata.${normalizedField}`
        };
      }
      return a < b
        ? { matched: true, reason: null }
        : {
            matched: false,
            reason: `Condition not met: metadata.${normalizedField} (${a}) is not < ${b}`
          };
    }
    case "gt": {
      const a = Number(actual);
      const b = Number(expected);
      if (Number.isNaN(a) || Number.isNaN(b)) {
        return {
          matched: false,
          reason: `Condition not met: non-numeric comparison for metadata.${normalizedField}`
        };
      }
      return a > b
        ? { matched: true, reason: null }
        : {
            matched: false,
            reason: `Condition not met: metadata.${normalizedField} (${a}) is not > ${b}`
          };
    }
    default:
      return {
        matched: false,
        reason: `Unsupported operator: ${condition.operator}`
      };
  }
};
