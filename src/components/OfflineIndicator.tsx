import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 bg-amber-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2.5 border border-amber-500 animate-bounce text-xs font-bold">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>⚠️ Você está offline. O TFD Inhapi está funcionando no modo offline com os dados em cache.</span>
    </div>
  );
}
