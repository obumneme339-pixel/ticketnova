import { useEffect, useState } from 'react';

export default function SplashScreen() {
  const [phase, setPhase] = useState('enter'); // enter -> exit -> hidden

  useEffect(() => {
    const exitTimer = setTimeout(() => setPhase('exit'), 1900);
    const hideTimer = setTimeout(() => setPhase('hidden'), 2500);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      className={`splash-overlay ${phase === 'exit' ? 'splash-exit' : ''}`}
      aria-hidden="true"
    >
      <div className="splash-content">
        <div className="splash-rings">
          <span className="splash-ring ring-1" />
          <span className="splash-ring ring-2" />
          <span className="splash-ring ring-3" />
        </div>

        <div className="splash-logo-wrap">
          <svg
            className="splash-ticket-icon"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="tnTicketGrad"
                x1="0"
                y1="0"
                x2="64"
                y2="64"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <path
              d="M12 20h40a2 2 0 0 1 2 2v6a4 4 0 0 0 0 8v6a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-6a4 4 0 0 0 0-8v-6a2 2 0 0 1 2-2z"
              fill="rgba(59,130,246,0.12)"
              stroke="url(#tnTicketGrad)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M32 20v24"
              stroke="url(#tnTicketGrad)"
              strokeWidth="2"
              strokeDasharray="3 4"
              opacity="0.7"
            />
            <circle cx="22" cy="32" r="2.2" fill="#60a5fa" />
            <circle cx="42" cy="32" r="2.2" fill="#f472b6" />
          </svg>
        </div>

        <div className="splash-logo">
          TICKET<span>NOVA</span>
        </div>

        <p className="splash-tagline">
          Find Your Next Unforgettable Live Experience
        </p>

        <div className="splash-loader-track">
          <div className="splash-loader-fill" />
        </div>

        <div className="splash-dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}