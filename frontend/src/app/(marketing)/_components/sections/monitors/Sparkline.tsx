export function Sparkline() {
  return (
    <svg
      viewBox="0 0 180 44"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-11 w-32 shrink-0 text-emerald-400 sm:w-40"
    >
      <defs>
        <linearGradient id="checks-spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M1 32L14 28L27 30L40 24L53 26L66 20L79 23L92 17L105 21L118 14L131 19L144 12L157 15L170 9L179 11V44H1V32Z"
        fill="url(#checks-spark-fill)"
      />
      <path
        d="M1 32L14 28L27 30L40 24L53 26L66 20L79 23L92 17L105 21L118 14L131 19L144 12L157 15L170 9L179 11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
