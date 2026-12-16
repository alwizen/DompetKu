export function LoadingList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="surface-inset h-16 animate-pulse"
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
    <div className="card flex flex-col items-center gap-1.5 px-6 py-10 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <p className="max-w-xs text-xs leading-relaxed muted">{description}</p>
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
      className="card flex flex-col items-center gap-3 border-transparent bg-[var(--danger-soft)] p-6 text-center"
    >
      <p className="text-sm font-medium text-[var(--danger)]">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-ghost !py-1.5 !text-xs">
          Coba lagi
        </button>
      )}
    </div>
  );
}
