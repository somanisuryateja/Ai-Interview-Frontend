import React from 'react';
import MicCheckBanner from './MicCheckBanner';

const PreInterviewScreen = ({
  interview,
  onStartInterview,
  micTestStatus,
  micHeardText,
  onRunMicTest,
  samplePhrase,
  isMicTesting
}) => {
  return (
    <div className="text-center">
      <div className="w-32 h-32 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
        <span className="text-4xl text-white">🎯</span>
      </div>
      <h3 className="text-2xl font-bold text-white mb-4">Ready to Start Interview?</h3>
      <p className="text-gray-400 mb-6 max-w-md mx-auto">
        Your interview for <span className="font-semibold">{interview.jobRole}</span> is ready to begin.
        Click the button below when you're ready to start.
      </p>

      <MicCheckBanner
        status={micTestStatus.status}
        type={micTestStatus.type}
        message={micTestStatus.message}
        samplePhrase={samplePhrase}
        heardText={micHeardText}
        isTesting={isMicTesting}
        onRetest={onRunMicTest}
      />

      <button
        onClick={onStartInterview}
        disabled={isMicTesting}
        className={`px-8 py-3 rounded-lg font-medium text-lg transition-colors ${
          isMicTesting
            ? 'bg-green-800/40 text-white/60 cursor-not-allowed'
            : 'bg-green-600 hover:bg-green-700 text-white'
        }`}
      >
        {isMicTesting ? 'Mic check in progress…' : 'Start Interview'}
      </button>
    </div>
  );
};

export default PreInterviewScreen;

