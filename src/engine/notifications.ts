import {
  Animal,
  HealthRecord,
  BreedingRecord,
  ScheduledHealthTask,
  HealthAlertNotification,
} from '../types/schema';

/**
 * Evaluates all health and veterinary reminders for the herd.
 * Identifies:
 * 1. Explicit pending tasks past their due_date.
 * 2. Algorithmic protocol checks:
 *    - Routine Clostridia/Enterotoxaemia vaccine overdue (> 180 days since last dose).
 *    - General veterinary & hoof exam overdue (> 180 days since last check).
 *    - Internal parasites / Deworming overdue (> 120 days).
 *    - Gestation / Lambing inspection overdue (expected_litter_date has passed with no birth recorded).
 */
export function evaluateHealthAlerts(
  animals: Animal[],
  healthRecords: HealthRecord[],
  breedingRecords: BreedingRecord[],
  scheduledTasks: ScheduledHealthTask[],
  referenceDate: Date = new Date()
): HealthAlertNotification[] {
  const alerts: HealthAlertNotification[] = [];
  const refTime = referenceDate.getTime();
  const refDateStr = referenceDate.toISOString().split('T')[0];

  const animalsMap = new Map<string, Animal>();
  animals.forEach((a) => animalsMap.set(a.id, a));

  // 1. Evaluate explicit ScheduledHealthTasks
  for (const task of scheduledTasks) {
    if (task.status !== 'pending') continue;
    const animal = animalsMap.get(task.animal_id);
    if (!animal || animal.status !== 'Active') continue;

    const dueTime = new Date(`${task.due_date}T00:00:00`).getTime();
    const diffDays = Math.floor((refTime - dueTime) / (1000 * 60 * 60 * 24));

    const isOverdue = diffDays > 0;
    const isDueSoon = diffDays <= 0 && diffDays >= -7; // within 7 days

    if (isOverdue || isDueSoon) {
      alerts.push({
        id: `alert-task-${task.id}`,
        taskId: task.id,
        animalId: animal.id,
        animalTag: animal.tag_number,
        animalName: animal.name,
        breed: animal.breed,
        type: task.type,
        title: task.title,
        dueDate: task.due_date,
        daysOverdue: Math.max(0, diffDays),
        isOverdue,
        isDueSoon,
        priority: isOverdue ? (diffDays > 14 ? 'critical' : 'high') : 'medium',
        suggestedAction:
          task.type === 'vaccine'
            ? 'تجهيز اللقاح وتسجيل الجرعة فوراً'
            : task.type === 'vet_check'
            ? 'إجراء الفحص البيطري الميداني وتوثيق النتائج'
            : task.type === 'deworming'
            ? 'تجريع مضاد الطفيليات في الحظيرة'
            : 'متابعة الحالة الصحية',
      });
    }
  }

  // 2. Algorithmic Protocol: Routine Vaccinations & Vet Checks for active animals
  for (const animal of animals) {
    if (animal.status !== 'Active') continue;

    // Check age in days
    const birthTime = new Date(animal.birth_date).getTime();
    const ageDays = Math.floor((refTime - birthTime) / (1000 * 60 * 60 * 24));
    if (ageDays < 45) continue; // Young unweaned lambs below 45 days are still on maternal immunity

    const animalHealth = healthRecords.filter((h) => h.animal_id === animal.id);

    // Vaccine check: Enterotoxaemia (التسمم المعوي / الكلوستريديا)
    const vaccines = animalHealth
      .filter((h) => h.type === 'vaccine')
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());

    const lastVaccine = vaccines[0];
    if (lastVaccine) {
      const daysSinceVaccine = Math.floor(
        (refTime - new Date(lastVaccine.recorded_at).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceVaccine > 180) {
        // Has a task already for this?
        const alreadyHasAlert = alerts.some(
          (a) => a.animalId === animal.id && a.type === 'vaccine' && a.title.includes('التسمم المعوي')
        );
        if (!alreadyHasAlert) {
          const daysOverdue = daysSinceVaccine - 180;
          const dueD = new Date(new Date(lastVaccine.recorded_at).getTime() + 180 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split('T')[0];

          alerts.push({
            id: `alert-auto-vac-${animal.id}`,
            animalId: animal.id,
            animalTag: animal.tag_number,
            animalName: animal.name,
            breed: animal.breed,
            type: 'vaccine',
            title: 'تجاوز موعد جرعة تنشيط لقاح التسمم المعوي (Clostridia Booster)',
            dueDate: dueD,
            daysOverdue,
            isOverdue: true,
            isDueSoon: false,
            priority: daysOverdue > 15 ? 'critical' : 'high',
            suggestedAction: 'إعطاء جرعة التنشيط السداسي/العشاري للوقاية من الموت المفاجئ',
          });
        }
      }
    } else if (ageDays >= 90) {
      // Animal older than 90 days and never vaccinated!
      const alreadyHasAlert = alerts.some((a) => a.animalId === animal.id && a.type === 'vaccine');
      if (!alreadyHasAlert) {
        alerts.push({
          id: `alert-auto-vac-missing-${animal.id}`,
          animalId: animal.id,
          animalTag: animal.tag_number,
          animalName: animal.name,
          breed: animal.breed,
          type: 'vaccine',
          title: 'لم يتم تسجيل أي تلقيح وقائي أولي لهذا الرأس (غير محصن)',
          dueDate: animal.birth_date,
          daysOverdue: ageDays - 60,
          isOverdue: true,
          isDueSoon: false,
          priority: 'critical',
          suggestedAction: 'تلقيح أولي عاجل (تسمم معوي + جدري الأغنام)',
        });
      }
    }

    // Vet check check: Periodic veterinary & hoof exam (فحص بيطري دوري وسلامة الحوافر)
    const vetChecks = animalHealth
      .filter((h) => h.type === 'vet_check')
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());

    const lastVetCheck = vetChecks[0];
    if (lastVetCheck) {
      const daysSinceVet = Math.floor(
        (refTime - new Date(lastVetCheck.recorded_at).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceVet > 180) {
        const alreadyHasAlert = alerts.some((a) => a.animalId === animal.id && a.type === 'vet_check');
        if (!alreadyHasAlert) {
          const daysOverdue = daysSinceVet - 180;
          const dueD = new Date(new Date(lastVetCheck.recorded_at).getTime() + 180 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split('T')[0];

          alerts.push({
            id: `alert-auto-vet-${animal.id}`,
            animalId: animal.id,
            animalTag: animal.tag_number,
            animalName: animal.name,
            breed: animal.breed,
            type: 'vet_check',
            title: 'تجاوز موعد الفحص البيطري الدوري وتقليم الحوافر',
            dueDate: dueD,
            daysOverdue,
            isOverdue: true,
            isDueSoon: false,
            priority: 'medium',
            suggestedAction: 'فحص سريري عام، تقليم الحوافر، ومراقبة سلامة الأسنان',
          });
        }
      }
    }

    // Deworming check (> 120 days since last deworming)
    const dewormings = animalHealth
      .filter((h) => h.type === 'deworming')
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());

    const lastDeworming = dewormings[0];
    if (lastDeworming) {
      const daysSinceDeworming = Math.floor(
        (refTime - new Date(lastDeworming.recorded_at).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceDeworming > 120) {
        const alreadyHasAlert = alerts.some((a) => a.animalId === animal.id && a.type === 'deworming');
        if (!alreadyHasAlert) {
          const daysOverdue = daysSinceDeworming - 120;
          const dueD = new Date(new Date(lastDeworming.recorded_at).getTime() + 120 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split('T')[0];

          alerts.push({
            id: `alert-auto-deworm-${animal.id}`,
            animalId: animal.id,
            animalTag: animal.tag_number,
            animalName: animal.name,
            breed: animal.breed,
            type: 'deworming',
            title: 'تجاوز موعد التجريع الموسمي لمكافحة الطفيليات الداخلية',
            dueDate: dueD,
            daysOverdue,
            isOverdue: true,
            isDueSoon: false,
            priority: 'medium',
            suggestedAction: 'تجريع إيفرمكتين أو ألبندازول لحماية الجهاز الهضمي وتحسين التحويل',
          });
        }
      }
    }
  }

  // 3. Breeding check: Gestation Overdue Check
  for (const record of breedingRecords) {
    if (record.pregnancy_status === 'confirmed' && !record.actual_litter_date) {
      const dam = animalsMap.get(record.dam_id);
      if (!dam || dam.status !== 'Active') continue;

      const expTime = new Date(`${record.expected_litter_date}T00:00:00`).getTime();
      const diffDays = Math.floor((refTime - expTime) / (1000 * 60 * 60 * 24));

      if (diffDays > 0) {
        alerts.push({
          id: `alert-lambing-${record.mating_id}`,
          animalId: dam.id,
          animalTag: dam.tag_number,
          animalName: dam.name,
          breed: dam.breed,
          type: 'lambing',
          title: `تجاوز تاريخ الولادة المتوقع للنعجة (حمل متقدم)`,
          dueDate: record.expected_litter_date,
          daysOverdue: diffDays,
          isOverdue: true,
          isDueSoon: false,
          priority: diffDays > 5 ? 'critical' : 'high',
          suggestedAction: 'فحص بيطري عاجل بالسونار لاحتمال عسر ولادة أو تدخل بيطري',
        });
      } else if (diffDays >= -5) {
        alerts.push({
          id: `alert-lambing-near-${record.mating_id}`,
          animalId: dam.id,
          animalTag: dam.tag_number,
          animalName: dam.name,
          breed: dam.breed,
          type: 'lambing',
          title: `موعد ولادة مرتقب خلال ${Math.abs(diffDays)} أيام`,
          dueDate: record.expected_litter_date,
          daysOverdue: 0,
          isOverdue: false,
          isDueSoon: true,
          priority: 'medium',
          suggestedAction: 'عزل النعجة في بوكس التوليد الفردي وتوفير القش الجاف',
        });
      }
    }
  }

  // Sort by priority (critical first, then high, then overdue days descending)
  const priorityOrder: Record<string, number> = {
    critical: 4,
    high: 3,
    medium: 2,
    info: 1,
  };

  alerts.sort((a, b) => {
    const pDiff = (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
    if (pDiff !== 0) return pDiff;
    return b.daysOverdue - a.daysOverdue;
  });

  return alerts;
}
