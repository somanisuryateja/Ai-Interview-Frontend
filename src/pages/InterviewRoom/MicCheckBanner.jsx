import React from 'react';

const STATUS_THEME = {
  info: 'border-blue-500/40 bg-blue-500/5 text-blue-100',
  success: 'border-green-500/40 bg-green-500/5 text-green-100',
  warning: 'border-amber-500/40 bg-amber-500/5 text-amber-100',
  error: 'border-red-500/40 bg-red-500/5 text-red-100'
};

const MicCheckBanner = ({
  status,
  type = 'info',
  message,
  samplePhrase,
  heardText,
  isTesting,
  onRetest
}) => {
  const themeClass = STATUS_THEME[type] || STATUS_THEME.info;

  return (
    <div className={`mb-6 max-w-md mx-auto border backdrop-blur-sm px-5 py-4 rounded-xl text-left ${themeClass}`}>
      <p className="text-xs uppercase tracking-wide opacity-70">Mic Check</p>
      <p className="text-sm leading-relaxed mt-2">
        {message || (samplePhrase ? `We'll quickly test your microphone so the interviewer can hear you clearly. Say “${samplePhrase}” when prompted.` : '')}
      </p>
      {heardText && (
        <p className="text-xs uppercase tracking-wide text-white/60 mt-3">
          Heard: <span className="normal-case text-white">{heardText}</span>
        </p>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4">
        <button
          onClick={onRetest}
          disabled={isTesting}
          className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
            isTesting
              ? 'bg-white/5 border-white/10 text-white/60 cursor-not-allowed'
              : 'bg-white/10 border-white/20 text-white hover:bg-white/15 hover:border-white/30'
          }`}
        >
          {isTesting ? 'Testing…' : 'Retest Microphone'}
        </button>
        <p className="text-xs text-white/70">
          Tip: speak clearly and stay close to the mic during the interview.
        </p>
      </div>
    </div>
  );
};

export default MicCheckBanner;

