import React from 'react';

const LoadingSpinner = ({ fullScreen = true, text = 'Loading…' }) => {
  const content = (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 rounded-full border-4 border-blue-500/10"></div>
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 animate-spin"></div>
        <div className="absolute inset-2 rounded-full border-4 border-transparent border-t-cyan-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}></div>
      </div>
      {text && <p className="text-slate-400 text-sm font-medium">{text}</p>}
    </div>
  );

  if (!fullScreen) return content;

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      {content}
    </div>
  );
};

export default LoadingSpinner;
