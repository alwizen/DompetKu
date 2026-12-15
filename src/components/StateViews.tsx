export function LoadingList({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="clay-inset h-16 animate-pulse"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 p-10 text-center">
      <p className="font-semibold">{title}</p>
      <p className="max-w-sm text-sm muted">{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="card flex flex-col items-center gap-3 bg-[var(--danger-soft)] p-8 text-center"
    >
      <p className="text-sm font-medium text-[var(--danger)]">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-ghost !py-1.5">
          Coba lagi
        </button>
      )}
    </div>
  );
}
