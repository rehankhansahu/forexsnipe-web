import React, { createContext, useCallback, useContext, useState } from 'react';
import { Bell, X } from 'lucide-react';

export interface AppAlert {
  id: string;
  title: string;
  body: string;
  time: string;
}

interface NotificationContextValue {
  alerts: AppAlert[];
  pushAlert: (title: string, body: string) => void;
  dismissAlert: (id: string) => void;
  requestBrowserPermission: () => Promise<NotificationPermission | 'unsupported'>;
}

const NotificationContext = createContext<NotificationContextValue>({
  alerts: [],
  pushAlert: () => {},
  dismissAlert: () => {},
  requestBrowserPermission: async () => 'unsupported',
});

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [alerts, setAlerts] = useState<AppAlert[]>([]);

  const dismissAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const pushAlert = useCallback((title: string, body: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAlerts((prev) => [{ id, title, body, time }, ...prev].slice(0, 4));

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: '/favicon.svg' });
      } catch {}
    }

    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 6000);
  }, []);

  const requestBrowserPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return await Notification.requestPermission();
  }, []);

  return (
    <NotificationContext.Provider value={{ alerts, pushAlert, dismissAlert, requestBrowserPermission }}>
      {children}
      {alerts.length > 0 && (
        <div className="fixed right-4 top-16 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
          {alerts.map((a) => (
            <div
              key={a.id}
              className="flex items-start gap-3 rounded-xl border border-[#00E676]/40 bg-white/95 p-3 shadow-xl backdrop-blur dark:bg-[#111827]/95"
            >
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#00E676]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0]">{a.title}</p>
                  <span className="shrink-0 text-[10px] text-[#64748B]">{a.time}</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">{a.body}</p>
              </div>
              <button
                onClick={() => dismissAlert(a.id)}
                className="rounded p-0.5 text-[#64748B] hover:text-[#FF3D5A]"
                aria-label="Dismiss alert"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
