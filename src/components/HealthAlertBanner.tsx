import React from 'react';
import { HealthAlertNotification } from '../types/schema';
import { AlertTriangle, Bell, ArrowLeft, ShieldAlert, X } from 'lucide-react';

interface HealthAlertBannerProps {
  alerts: HealthAlertNotification[];
  onOpenDrawer: () => void;
  onDismiss?: () => void;
}

export const HealthAlertBanner: React.FC<HealthAlertBannerProps> = ({
  alerts,
  onOpenDrawer,
  onDismiss,
}) => {
  const overdueAlerts = alerts.filter((a) => a.isOverdue);
  if (overdueAlerts.length === 0) return null;

  const vaccineOverdue = overdueAlerts.filter((a) => a.type === 'vaccine').length;
  const vetCheckOverdue = overdueAlerts.filter((a) => a.type === 'vet_check').length;
  const otherOverdue = overdueAlerts.length - vaccineOverdue - vetCheckOverdue;

  return (
    <div className="bg-gradient-to-r from-rose-950 via-rose-900 to-amber-950 border-b border-rose-700/60 text-stone-100 px-4 py-2.5 shadow-lg">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 flex-shrink-0 animate-pulse">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-rose-200 text-sm">
                تنبيه بيطري عاجل: تجاوز موعد المتابعة الصحية ({overdueAlerts.length} رؤوس ماشية)
              </span>
            </div>
            <div className="text-[11px] text-rose-300/80 flex flex-wrap items-center gap-2 mt-0.5">
              {vaccineOverdue > 0 && <span>• {vaccineOverdue} تلقيح متأخر (جرعة تنشيطية)</span>}
              {vetCheckOverdue > 0 && <span>• {vetCheckOverdue} فحص بيطري وتقليم حوافر</span>}
              {otherOverdue > 0 && <span>• {otherOverdue} طفيليات / متابعة ولادة</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={onOpenDrawer}
            className="bg-rose-500 hover:bg-rose-400 text-stone-950 font-black px-3.5 py-1.5 rounded-lg text-xs shadow-md transition-all flex items-center gap-1.5 whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>معاينة التنبيهات واتخاذ الإجراء</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          {onDismiss && (
            <button
              onClick={onDismiss}
              className="p-1 text-rose-300 hover:text-white rounded transition-colors"
              title="إخفاء التنبيه مؤقتاً"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
