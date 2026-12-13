import type { ReactNode } from 'react';

export function WorkspacePageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <header className="workspace-page-header"><div><h1>{title}</h1><p>{description}</p></div>{actions && <div className="workspace-page-actions">{actions}</div>}</header>;
}
