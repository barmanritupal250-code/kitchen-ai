import { AlertTriangle, Bell, CalendarDays, CheckCheck, Info, Settings, ShoppingCart, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, EmptyState } from '../ui/Shared';

export function NotificationsView() {
  const {
    notifications,
    markNotificationRead,
    deleteNotification,
    markAllNotificationsRead,
    clearNotifications,
    navigate,
  } = useApp();

  const iconFor = (type: string) => {
    switch (type) {
      case 'expiry':
        return <AlertTriangle size={18} className="text-amber-600" />;
      case 'shopping':
        return <ShoppingCart size={18} className="text-forest-600" />;
      case 'weekly_plan':
      case 'meal_prep':
        return <CalendarDays size={18} className="text-emerald-600" />;
      default:
        return <Info size={18} className="text-sky-600" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
            Notification Center
          </h1>
          <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
            Expiry alerts, meal prep reminders, shopping nudges, and account updates.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('settings')}>
            <Settings size={14} /> Preferences
          </Button>
          <Button variant="secondary" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck size={14} /> Mark All Read
          </Button>
          <Button variant="ghost" size="sm" onClick={clearNotifications}>
            <Trash2 size={14} /> Clear All
          </Button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon={<Bell size={24} />} title="You're all caught up" subtitle="No new reminders right now." />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`kitchen-card flex items-start gap-3.5 p-4 transition hover:shadow-elevated ${
                !n.isRead ? 'border-l-4 border-l-forest-600 dark:border-l-saffron-400' : 'opacity-75'
              }`}
            >
              <button
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.actionRoute) navigate(n.actionRoute);
                }}
                className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
              >
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-100 dark:bg-forest-900">
                  {iconFor(n.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-forest-950 dark:text-cream-50">{n.title}</div>
                  <p className="mt-0.5 text-xs text-forest-700/80 dark:text-cream-200/75">{n.message}</p>
                </div>
              </button>
              {!n.id.startsWith('exp-') && (
                <button
                  onClick={() => deleteNotification(n.id)}
                  aria-label="Delete notification"
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
