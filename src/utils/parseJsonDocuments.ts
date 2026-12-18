type Doc = Record<string, unknown>;

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

const isDoc = (value: unknown): value is Doc =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const safeParse = (text: string): { ok: true; value: unknown } | { ok: false } => {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
};

/**
 * Parse editor text as a single document object. Callers must not rely on
 * Monaco's markers instead: validation is debounced and can lag the latest
 * edit (TYPESENSE-DASHBOARD-3Z).
 */
export const parseJsonDocument = (text: string): ParseResult<Doc> => {
  const parsed = safeParse(text);
  if (!parsed.ok) return { ok: false, error: 'Invalid JSON' };
  if (!isDoc(parsed.value))
    return { ok: false, error: 'Document must be a JSON object' };
  return { ok: true, value: parsed.value };
};

/**
 * Parse editor text as documents to import: an array of objects, or a single
 * object (TYPESENSE-DASHBOARD-3W).
 */
export const parseJsonDocuments = (text: string): ParseResult<Doc[]> => {
  const parsed = safeParse(text);
  if (!parsed.ok) return { ok: false, error: 'Invalid JSON' };
  const docs = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
  if (!docs.every(isDoc))
    return {
      ok: false,
      error: 'Provide a document object or an array of document objects',
    };
  return { ok: true, value: docs };
};
