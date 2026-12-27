import { googleAuthStartUrl } from "@/lib/api";

interface GoogleSignInButtonProps {
  /** Optional post-login path (e.g. `/listings/abc`). Only same-site paths are forwarded. */
  next?: string | null;
  label?: string;
}

/**
 * Full-page link into the backend Google OAuth flow. Rendered as a real anchor
 * so the browser can follow Google's redirects and store the OAuth state cookie.
 */
export function GoogleSignInButton({ next, label = "Continue with Google" }: GoogleSignInButtonProps) {
  return (
    <a
      href={googleAuthStartUrl(next)}
      className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line-strong bg-white px-5 text-sm font-semibold text-ink shadow-soft transition hover:border-brand/40 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.53 5.53 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3.01c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.26v3.11A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.26a12 12 0 0 0 0 10.8l4.01-3.11Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.76 0 3.34.6 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.6l4.01 3.11C6.22 6.86 8.87 4.75 12 4.75Z"
        />
      </svg>
      {label}
    </a>
  );
}
