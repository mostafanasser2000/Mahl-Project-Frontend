import { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  actionsLeft?: ReactNode;
}

export function PageHeader({
  title,
  description,
  actions,
  actionsLeft,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 self-start sm:self-auto">{actions}</div>}
      </div>
      {actionsLeft && (
        <div className="flex items-center gap-2">{actionsLeft}</div>
      )}
    </div>
  );
}
