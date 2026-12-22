export default function BrandLogo({ size = 'md', showText = true, light = false }) {
  const dims = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className={`${dims} shrink-0 relative`}>
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
          <defs>
            <linearGradient id="qmGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="50%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#qmGrad)" />
          <path
            d="M24 11C16.82 11 11 16.82 11 24C11 31.18 16.82 37 24 37C27.1 37 29.95 35.91 32.18 34.09L36 37.5L34.3 31.5C36.01 29.39 37 26.81 37 24C37 16.82 31.18 11 24 11Z"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 17L26.1 21.9L31 24L26.1 26.1L24 31L21.9 26.1L17 24L21.9 21.9L24 17Z"
            fill="white"
          />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div className={`font-extrabold tracking-tight ${size === 'lg' ? 'text-xl' : 'text-base'} ${light ? 'text-white' : 'text-slate-900'}`}>
            QuizMaster
          </div>
          <div className={`text-[10px] font-bold uppercase tracking-[0.18em] ${light ? 'text-cyan-300' : 'text-brand-600'}`}>
            Intelligence
          </div>
        </div>
      )}
    </div>
  );
}
