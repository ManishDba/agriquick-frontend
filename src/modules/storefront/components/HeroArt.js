// Hero ka chitra (SVG): khet, suraj, fasal - design ke rang. Photo ki jagah (license wali tasveer nahi chahiye).
export default function HeroArt() {
  return (
    <svg viewBox="0 0 600 400" role="img" aria-hidden="true" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C1FFD4" />
          <stop offset="100%" stopColor="#E8F4E8" />
        </linearGradient>
      </defs>
      <rect width="600" height="400" fill="url(#sky)" />
      <circle cx="470" cy="95" r="52" fill="#F5B82E" />
      <path d="M0 250 Q150 200 300 240 T600 225 V400 H0 Z" fill="#299D55" />
      <path d="M0 300 Q200 255 360 295 T600 280 V400 H0 Z" fill="#176B3A" />
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M${-40 + i * 80} 400 Q${40 + i * 70} 330 ${110 + i * 60} 300`} stroke="#B1F2BE" strokeWidth="5" fill="none" opacity="0.55" />
      ))}
      {Array.from({ length: 7 }).map((_, i) => {
        const x = 60 + i * 80;
        return (
          <g key={i} transform={`translate(${x} ${262 + (i % 2) * 10})`}>
            <path d="M0 40 V0" stroke="#0E4F2A" strokeWidth="4" />
            <path d="M0 12 Q-18 4 -22 -12 Q-4 -8 0 12" fill="#B1F2BE" />
            <path d="M0 22 Q18 14 22 -2 Q4 2 0 22" fill="#B1F2BE" />
            <ellipse cx="0" cy="-6" rx="5" ry="12" fill="#F5B82E" />
          </g>
        );
      })}
    </svg>
  );
}
