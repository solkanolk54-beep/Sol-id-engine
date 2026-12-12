import React, { useState, useMemo } from 'react';
import {
  HealthAlertNotification,
  Animal,
  ScheduledHealthTask,
  HealthRecordType,
  NotificationPriority,
} from '../types/schema';
import {
  X,
  Bell,
  Syringe,
  Stethoscope,
  Bug,
  Baby,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  ArrowRight,
  Plus,
  Filter,
  Check,
  ShieldAlert,
} from 'lucide-react';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: HealthAlertNotification[];
  animals: Animal[];
  onCompleteAlert: (alert: HealthAlertNotification, notes?: string, cost?: number) => void;
  onSelectAnimalForDetails: (animal: Animal) => void;
  onScheduleNewTask: (task: Omit<ScheduledHealthTask, 'id' | 'created_at' | 'status'>) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  animals,
  onCompleteAlert,
  onSelectAnimalForDetails,
  onScheduleNewTask,
}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'vaccine' | 'vet_check' | 'deworming' | 'lambing'>('all');
  const [showScheduleForm, setShowScheduleForm] = useState(false);

  // New task form state
  const [taskAnimalId, setTaskAnimalId] = useState('');
  const [taskType, setTaskType] = useState<HealthRecordType>('vaccine');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<NotificationPriority>('high');
  const [taskNotes, setTaskNotes] = useState('');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  const overdueCount = useMemo(() => alerts.filter((a) => a.isOverdue).length, [alerts]);
  const criticalCount = useMemo(() => alerts.filter((a) => a.priority === 'critical').length, [alerts]);

  const filteredAlerts = useMemo(() => {
    if (activeFilter === 'all') return alerts;
    return alerts.filter((a) => a.type === activeFilter);
  }, [alerts, activeFilter]);

  if (!isOpen) return null;

  const handleResolve = (alert: HealthAlertNotification) => {
    onCompleteAlert(alert, 'تم تنفيذ الإجراء البيطري بنجاح عبر لوحة التنبيهات');
    setActionSuccessMsg(`تم توثيق تنفيذ (${alert.title}) للحيوان ${alert.animalTag} بنجاح!`);
    setTimeout(() => setActionSuccessMsg(''), 4000);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskAnimalId || !taskTitle.trim() || !taskDueDate) return;

    onScheduleNewTask({
      animal_id: taskAnimalId,
      type: taskType,
      title: taskTitle.trim(),
      due_date: taskDueDate,
      priority: taskPriority,
      description: taskNotes.trim() || undefined,
    });

    setActionSuccessMsg(`تم جدولة الموعد البيطري بنجاح!`);
    setShowScheduleForm(false);
    setTaskTitle('');
    setTaskDueDate('');
    setTaskNotes('');
    setTimeout(() => setActionSuccessMsg(''), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-sm flex justify-start animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-stone-900 border-l border-stone-800 h-full shadow-2xl flex flex-col text-stone-100 animate-in slide-in-from-right duration-300"
        dir="rtl"
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-stone-800 bg-stone-950/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-stone-100">
                  مركز التنبيهات البيطرية والمواعيد
                </h2>
                {overdueCount > 0 && (
                  <span className="text-xs bg-rose-500 text-stone-950 px-2 py-0.5 rounded-full font-bold font-mono">
                    {overdueCount} متأخر
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-400">
                متابعة مواعيد التلقيحات الدورية والفحوصات المتجاوزة
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-200 hover:bg-stone-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Summary Banner */}
        <div className="bg-stone-950/60 p-4 border-b border-stone-800/80 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-rose-400 font-bold">
              <ShieldAlert className="w-4 h-4" />
              <span>{overdueCount} تجاوز الموعد</span>
            </div>
            <span>·</span>
            <div className="text-amber-400">
              <span>{alerts.filter((a) => a.isDueSoon).length} مستحق قريباً</span>
            </div>
          </div>

          <button
            onClick={() => setShowScheduleForm(!showScheduleForm)}
            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-lg font-bold text-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>جدولة موعد جديد</span>
          </button>
        </div>

        {actionSuccessMsg && (
          <div className="mx-4 mt-3 p-3 bg-emerald-950/90 border border-emerald-700 text-emerald-300 rounded-xl text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Schedule New Task Mini Form */}
        {showScheduleForm && (
          <form onSubmit={handleCreateTask} className="p-4 bg-stone-950 border-b border-stone-800 space-y-3 text-xs">
            <div className="font-bold text-stone-200 flex items-center justify-between">
              <span>جدولة موعد طبي جديد لرأس من الماشية:</span>
              <button
                type="button"
                onClick={() => setShowScheduleForm(false)}
                className="text-stone-500 hover:text-stone-300"
              >
                إلغاء
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-stone-400 mb-1">اختيار الحيوان:</label>
                <select
                  required
                  value={taskAnimalId}
                  onChange={(e) => setTaskAnimalId(e.target.value)}
                  className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-2 text-stone-200 outline-none font-mono"
                >
                  <option value="">-- اختر الحيوان --</option>
                  {animals
                    .filter((a) => a.status === 'Active')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.tag_number} ({a.name || a.breed})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">نوع الإجراء:</label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as HealthRecordType)}
                  className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-2 text-stone-200 outline-none"
                >
                  <option value="vaccine">تلقيح / تطعيم (Vaccine)</option>
                  <option value="vet_check">فحص بيطري (Vet Check)</option>
                  <option value="deworming">مضاد طفيليات (Deworming)</option>
                  <option value="treatment">متابعة علاج (Treatment)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-stone-400 mb-1">عنوان الإجراء:</label>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="مثال: تلقيح الجدري السنوي / فحص حوافر دوري"
                className="w-full bg-stone-900 border border-stone-700 rounded-lg px-3 py-2 text-stone-100 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-stone-400 mb-1">الموعد المستهدف:</label>
                <input
                  type="date"
                  required
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-2 text-stone-200 outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">درجة الأهمية:</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as NotificationPriority)}
                  className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-2 text-stone-200 outline-none"
                >
                  <option value="critical">حرجة جداً (Critical)</option>
                  <option value="high">مرتفعة (High)</option>
                  <option value="medium">عادية (Medium)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-lg transition-colors"
            >
              حفظ الموعد في جدول المتابعة
            </button>
          </form>
        )}

        {/* Filter Segmented Controls */}
        <div className="p-3 border-b border-stone-800 bg-stone-900/60 overflow-x-auto scrollbar-none flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
              activeFilter === 'all'
                ? 'bg-stone-800 text-emerald-400 border border-stone-700'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            كافة التنبيهات ({alerts.length})
          </button>

          <button
            onClick={() => setActiveFilter('vaccine')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
              activeFilter === 'vaccine'
                ? 'bg-stone-800 text-emerald-400 border border-stone-700'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Syringe className="w-3.5 h-3.5" />
            <span>تلقيحات ({alerts.filter((a) => a.type === 'vaccine').length})</span>
          </button>

          <button
            onClick={() => setActiveFilter('vet_check')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
              activeFilter === 'vet_check'
                ? 'bg-stone-800 text-emerald-400 border border-stone-700'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>فحوصات ({alerts.filter((a) => a.type === 'vet_check').length})</span>
          </button>

          <button
            onClick={() => setActiveFilter('deworming')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
              activeFilter === 'deworming'
                ? 'bg-stone-800 text-emerald-400 border border-stone-700'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Bug className="w-3.5 h-3.5" />
            <span>طفيليات ({alerts.filter((a) => a.type === 'deworming').length})</span>
          </button>

          <button
            onClick={() => setActiveFilter('lambing')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
              activeFilter === 'lambing'
                ? 'bg-stone-800 text-emerald-400 border border-stone-700'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Baby className="w-3.5 h-3.5" />
            <span>ولادات ({alerts.filter((a) => a.type === 'lambing').length})</span>
          </button>
        </div>

        {/* Alerts List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredAlerts.length > 0 ? (
            filteredAlerts.map((alert) => {
              const animalObj = animals.find((a) => a.id === alert.animalId);
              return (
                <div
                  key={alert.id}
                  className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    alert.isOverdue
                      ? alert.priority === 'critical'
                        ? 'bg-rose-950/30 border-rose-600/50 hover:border-rose-500'
                        : 'bg-stone-950 border-rose-700/40 hover:border-rose-600'
                      : 'bg-stone-950 border-amber-700/40 hover:border-amber-600'
                  }`}
                >
                  {/* Top row: Tag, Type Icon & Overdue Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          alert.type === 'vaccine'
                            ? 'bg-rose-500/15 text-rose-400'
                            : alert.type === 'vet_check'
                            ? 'bg-teal-500/15 text-teal-400'
                            : alert.type === 'deworming'
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-indigo-500/15 text-indigo-400'
                        }`}
                      >
                        {alert.type === 'vaccine' ? (
                          <Syringe className="w-4 h-4" />
                        ) : alert.type === 'vet_check' ? (
                          <Stethoscope className="w-4 h-4" />
                        ) : alert.type === 'deworming' ? (
                          <Bug className="w-4 h-4" />
                        ) : (
                          <Baby className="w-4 h-4" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-sm text-stone-100">
                            {alert.animalTag}
                          </span>
                          {alert.animalName && (
                            <span className="text-xs text-stone-400 font-semibold">
                              ({alert.animalName})
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-stone-500">{alert.breed}</span>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {alert.isOverdue ? (
                        <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full text-[11px] font-bold font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>متأخر {alert.daysOverdue} يوم</span>
                        </span>
                      ) : (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full text-[11px] font-bold font-mono flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>مستحق قريباً</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Alert Title */}
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-stone-200">{alert.title}</h4>
                    <p className="text-[11px] text-stone-400 leading-relaxed bg-stone-900/60 p-2 rounded-lg border border-stone-800/80">
                      <strong>الإجراء الميداني المطلوب:</strong> {alert.suggestedAction}
                    </p>
                    <div className="text-[10px] text-stone-500 font-mono">
                      الموعد المحدد: {alert.dueDate}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-1 border-t border-stone-800/80">
                    <button
                      onClick={() => handleResolve(alert)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>تنفيذ وتوثيق الإجراء فوراً</span>
                    </button>

                    {animalObj && (
                      <button
                        onClick={() => {
                          onSelectAnimalForDetails(animalObj);
                          onClose();
                        }}
                        className="bg-stone-800 hover:bg-stone-700 text-stone-300 font-medium text-xs px-3 py-2 rounded-xl transition-colors whitespace-nowrap"
                      >
                        بطاقة الرأس ↗
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <div className="font-bold text-sm text-stone-200">
                لا توجد تنبيهات متأخرة لهذا القسم
              </div>
              <p className="text-xs text-stone-500">
                كافة مواعيد التلقيح والفحوصات البيطرية للقطيع منتظمة ومحدثة
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
