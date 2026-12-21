/** The club's line shuttlecock, drawn to match the lucide icons next to it. */
export function ShuttleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M9 17 6 4l3.5 1.8L12 3l2.5 2.8L18 4l-3 13Z" />
      <path d="M9 17h6a3 3 0 0 1-6 0Z" />
    </svg>
  );
}
