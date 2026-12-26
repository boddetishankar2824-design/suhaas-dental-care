"use client";

import React from "react";

interface GoogleOAuthButtonProps {
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

/**
 * Shared Google OAuth action button with official 4-color Google emblem,
 * subtle hover elevation, and loading/duplicate-click lock.
 */
export function GoogleOAuthButton({
  loading,
  disabled,
  onClick,
}: GoogleOAuthButtonProps) {
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || loading}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-[14.5px] font-semibold text-[#0a233f] shadow-[0_2px_10px_rgba(12,35,60,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-50/35 hover:shadow-[0_10px_24px_rgba(8,145,178,0.12)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:shadow-[0_2px_10px_rgba(12,35,60,0.04)] focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-500/20"
      >
        {loading ? (
          <>
            <span
              aria-hidden="true"
              className="h-4.5 w-4.5 animate-spin rounded-full border-2 border-sky-200 border-t-[#0c5d87]"
            />
            <span>Connecting to Google...</span>
          </>
        ) : (
          <>
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 shrink-0"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.3v3.09A12 12 0 0 0 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28V6.63H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.37l3.99-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.3 6.63l3.99 3.09c.94-2.84 3.59-4.95 6.71-4.95z"
              />
            </svg>
            <span>Continue with Google</span>
          </>
        )}
      </button>

      <div className="relative my-5 flex items-center">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="px-3 text-[11.5px] font-medium uppercase tracking-[0.14em] text-slate-400">
          or continue with email
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
