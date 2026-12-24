type QuoteFlowMarkProps = {
  size?: number;
  className?: string;
};

export function QuoteFlowMark({
  size = 40,
  className,
}: QuoteFlowMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="16" fill="#155E63" />

      <g
        stroke="#D99A35"
        strokeWidth="3.5"
        strokeLinecap="round"
      >
        <path d="M27 5v6M12 11l5 5M7 27h6M43 11l-5 5" />
      </g>

      <circle
        cx="28"
        cy="30"
        r="16"
        stroke="#FFFFFF"
        strokeWidth="5.5"
      />

      <path
        d="M39.5 41.5 53 55"
        stroke="#D99A35"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}
