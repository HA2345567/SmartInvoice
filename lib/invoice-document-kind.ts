export const EDITOR_DOCUMENT_KINDS = ['invoice', 'quote', 'receipt', 'proposal'] as const;
export type EditorDocumentKind = typeof EDITOR_DOCUMENT_KINDS[number];

export function editorDocumentKind(value: unknown): EditorDocumentKind {
  return EDITOR_DOCUMENT_KINDS.find(kind => kind === value) || 'invoice';
}

export function editorDocumentTitle(kind: EditorDocumentKind): string {
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

export function editorDocumentWorkspace(kind: EditorDocumentKind): string | null {
  if (kind === 'quote') return '/dashboard/quotes#new';
  if (kind === 'proposal') return '/dashboard/proposals#new';
  if (kind === 'receipt') return '/dashboard/expenses#receipt';
  return null;
}
