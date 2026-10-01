import React, { useState } from 'react';
import { WifiOff, CloudAlert, RefreshCw, X, Check } from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { testConnection } from '../../services/firebase';

export const NetworkStatusBanner: React.FC = () => {
  const { isOffline, hasFirestoreError, lastFirestoreErrorMessage, clearFirestoreError } = useMediBox();
  const [isRetrying, setIsRetrying] = useState(false);
  const [retrySuccess, setRetrySuccess] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    setRetrySuccess(false);
    try {
      await testConnection();
      // If no error, clear local firestore error
      clearFirestoreError();
      setRetrySuccess(true);
      setTimeout(() => setRetrySuccess(false), 3000);
    } catch (e) {
      console.warn('Retry connection failed:', e);
    } finally {
      setIsRetrying(false);
    }
  };

  if (!isOffline && !hasFirestoreError) {
    return null;
  }

  return (
    <div className="w-full relative z-50 animate-in slide-in-from-top duration-300">
      {isOffline ? (
        <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-4 py-3 shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 max-w-3xl">
            <WifiOff className="w-4 h-4 text-amber-100 shrink-0 animate-pulse" />
            <div>
              <span className="font-bold">Offline Mode Active:</span> You are currently disconnected from the internet. You can still view, log, and manage your medications locally. We will automatically sync your updates when your connection returns.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-block font-mono text-[10px] uppercase font-bold tracking-wider bg-amber-800/40 px-2 py-0.5 rounded-full text-amber-200">
              Offline
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-rose-600 to-rose-700 text-white px-4 py-3 shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 max-w-3xl">
            <CloudAlert className="w-4 h-4 text-rose-100 shrink-0" />
            <div>
              <span className="font-bold">Database Connection Alert:</span> MediBox is unable to synchronize with Firestore. 
              {lastFirestoreErrorMessage && (
                <span className="font-mono text-[11px] bg-rose-950/40 border border-rose-900/35 rounded px-1.5 py-0.5 mx-1.5 inline-block text-rose-200 max-w-xs truncate align-middle">
                  {lastFirestoreErrorMessage}
                </span>
              )}
              Changes are saved safely on your device in the meantime.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {retrySuccess ? (
              <span className="px-2.5 py-1 bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition-all">
                <Check className="w-3.5 h-3.5" />
                <span>Connected!</span>
              </span>
            ) : (
              <button
                onClick={handleRetry}
                disabled={isRetrying}
                className="touch-target px-2.5 py-1 bg-rose-800/60 hover:bg-rose-900 border border-rose-500/35 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
              </button>
            )}

            <button
              onClick={clearFirestoreError}
              className="touch-target p-1 text-rose-200 hover:text-white rounded transition-colors"
              title="Clear notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
