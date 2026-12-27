export type AuthErrorSummaryProps = {
  title: string;
  message: string;
};

export function AuthErrorSummary({ title, message }: AuthErrorSummaryProps) {
  return (
    <div
      role="alert"
      className="our-notice-reveal rounded-lg border border-danger bg-danger-soft p-4 text-foreground"
    >
      <p className="text-label font-semibold text-danger">{title}</p>
      <p className="mt-1 text-body text-foreground">{message}</p>
    </div>
  );
}
