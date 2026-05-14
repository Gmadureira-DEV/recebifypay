import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${className}`}>
      <div className="relative h-8 w-8 rounded-lg gradient-primary shadow-glow flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-primary-foreground">
          <path d="M5 12c0-3.866 3.134-7 7-7 2.21 0 4.18 1.024 5.464 2.625" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M19 12c0 3.866-3.134 7-7 7-2.21 0-4.18-1.024-5.464-2.625" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
        </svg>
      </div>
      <span className="font-display font-bold text-lg tracking-tight">
        Recebify<span className="text-primary">Pay</span>
      </span>
    </Link>
  );
}
