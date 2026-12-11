// Three concentric layers lock at different angles before the phase title arrives.
export function DomainSeal({ lottery }: { lottery: boolean }) {
  return (
    <svg className="domain-seal" aria-hidden="true" viewBox="-100 -100 200 200">
      <g className="domain-outer" stroke="currentColor" fill="none">
        <circle r="87" strokeWidth="2" strokeDasharray="59 9" />
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${15 * i})`}
            d={i % 3 ? 'M0-79v5' : 'M-3-81l3 10 3-10z'}
          />
        ))}
      </g>
      <g className="domain-inner" fill="none" stroke="currentColor">
        <path d="M0-66 57 33H-57ZM0 66-57-33H57Z" />
        <circle r="55" />
      </g>
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fill="currentColor"
        fontSize="54"
        fontFamily="serif"
      >
        {lottery ? '運' : '封'}
      </text>
    </svg>
  );
}
