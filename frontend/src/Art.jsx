export default function Art() {
  return (
    <svg className="art" viewBox="0 0 600 520" aria-hidden="true">
      <defs>
        <linearGradient id="edge" x2="0.8" y2="1">
          <stop stopColor="#caffef" />
          <stop offset=".42" stopColor="#27edb3" />
          <stop offset="1" stopColor="#006551" />
        </linearGradient>
        <linearGradient id="face" x1=".1" y1="0" x2=".88" y2=".84">
          <stop stopColor="#7affd5" />
          <stop offset=".36" stopColor="#11bc91" />
          <stop offset=".68" stopColor="#035d59" />
          <stop offset="1" stopColor="#002c36" />
        </linearGradient>
        <linearGradient id="light" x2=".1" y2="1">
          <stop stopColor="#adffed" />
          <stop offset=".5" stopColor="#1de5ad" />
          <stop offset="1" stopColor="#028470" />
        </linearGradient>
        <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#52e9cb" opacity=".26" />
        </pattern>
      </defs>
      <circle cx="300" cy="260" r="253" fill="url(#grid)" />
      {[185, 222, 250].map((r) => (
        <circle
          key={r}
          cx="300"
          cy="260"
          r={r}
          stroke="#6afbd7"
          strokeOpacity=".17"
          fill="none"
        />
      ))}
      <g transform="rotate(-10 300 260)">
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            transform={"translate(" + (-24 + i) + " " + (48 - 2 * i) + ")"}
            d="M106 112H219L300 268 382 112H495L300 442Z"
            stroke="url(#edge)"
            strokeWidth=".8"
            fill="#033b40"
          />
        ))}
        <path
          d="M106 112H219L300 268V442Z"
          fill="url(#face)"
          stroke="url(#edge)"
        />
        <path d="M106 112L300 442V268Z" fill="url(#face)" opacity=".78" />
        <path
          d="M300 268L382 112H495L300 442Z"
          fill="url(#light)"
          stroke="#adffed"
        />
        <path d="M495 112L300 268V442Z" fill="url(#face)" opacity=".63" />
        <path d="M300 442V268L495 112" fill="none" stroke="#cbfff2" />
      </g>
      <g fill="#78ffdb">
        {[
          [102, 160],
          [460, 68],
          [507, 339],
          [125, 439],
        ].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="4" />
            <circle cx={x} cy={y} r="10" opacity=".14" />
          </g>
        ))}
      </g>
    </svg>
  );
}
