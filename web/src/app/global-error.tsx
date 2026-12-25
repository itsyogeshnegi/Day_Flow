"use client";

import React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md rounded-2xl border border-[#292929] bg-[#141414] p-6 text-center space-y-4">
          <h1 className="text-lg font-semibold">DayFlow encountered an error</h1>
          <p className="text-xs text-[#9e9e9e]">
            Please try reloading the app. If the issue keeps happening, check your connection.
          </p>
          {error.digest && (
            <p className="font-mono text-[10px] text-[#9e9e9e]">Ref: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center rounded-full bg-[#2563eb] text-white px-5 py-2 text-xs font-medium hover:bg-[#1d4ed8]"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
