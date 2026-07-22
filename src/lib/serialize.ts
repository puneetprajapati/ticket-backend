export function serializeDocument<T>(doc: { toObject(): T }): T {
  return doc.toObject();
}

export function serializeDocuments<T>(docs: Array<{ toObject(): T }>): T[] {
  return docs.map((doc) => doc.toObject());
}
