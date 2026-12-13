'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#08090a] text-white min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-3xl font-bold mb-2">Critical Application Error</h1>
        <p className="text-zinc-400 mb-6">Please reload the application to continue.</p>
        <button
          onClick={() => reset()}
          className="px-5 py-2.5 rounded-lg bg-[#6e79e8] text-black font-semibold"
        >
          Reload
        </button>
      </body>
    </html>
  );
}
