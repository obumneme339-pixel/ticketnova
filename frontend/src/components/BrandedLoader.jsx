export default function BrandedLoader({
  overlay = false,
  text = 'Loading live events...',
  subtext = '',
}) {
  const content = (
    <div className={`tn-branded-loader ${overlay ? 'overlay' : 'inline'}`}>
      <div className="tn-loader-glow" />
      <div className="tn-loader-rings">
        <span />
        <span />
        <span />
      </div>

      <svg className="tn-loader-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="tnLoaderGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="55%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
        <path
          d="M12 20h40a2 2 0 0 1 2 2v6a4 4 0 0 0 0 8v6a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-6a4 4 0 0 0 0-8v-6a2 2 0 0 1 2-2z"
          fill="rgba(124,58,237,0.14)"
          stroke="url(#tnLoaderGrad)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M32 20v24"
          stroke="url(#tnLoaderGrad)"
          strokeWidth="2"
          strokeDasharray="3 4"
          opacity="0.8"
        />
        <circle cx="22" cy="32" r="2.2" fill="#60a5fa" />
        <circle cx="42" cy="32" r="2.2" fill="#f472b6" />
      </svg>

      <div className="tn-loader-logo">
        TICKET<span>NOVA</span>
      </div>

      <div className="tn-loader-bar">
        <div className="tn-loader-bar-fill" />
      </div>

      {text && <p className="tn-loader-text">{text}</p>}
      {subtext && <p className="tn-loader-subtext">{subtext}</p>}

      <div className="tn-loader-dots">
        <span />
        <span />
        <span />
      </div>
    </div>
  );

  if (overlay) {
    return <div className="tn-loader-overlay-backdrop">{content}</div>;
  }

  return content;
}