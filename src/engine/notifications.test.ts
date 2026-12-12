import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateHealthAlerts } from './notifications';
import { Animal, HealthRecord, BreedingRecord, ScheduledHealthTask } from '../types/schema';

test('evaluateHealthAlerts identifies overdue explicit scheduled tasks', () => {
  const animal: Animal = {
    id: 'sol-test-1',
    tag_number: 'DZ-OJ-999',
    name: 'الكبش التجريبي',
    breed: 'Ouled_Djellal',
    gender: 'Male',
    birth_date: '2024-01-01',
    sire_id: null,
    dam_id: null,
    birth_weight: 4.5,
    acquisition_type: 'Bred_In_Farm',
    status: 'Active',
    category: 'Elite',
  };

  const tasks: ScheduledHealthTask[] = [
    {
      id: 'task-1',
      animal_id: 'sol-test-1',
      type: 'vaccine',
      title: 'تلقيح الجدري السنوي',
      due_date: '2026-10-15', // Past due relative to 2026-10-27
      status: 'pending',
      priority: 'high',
      created_at: '2026-09-01T00:00:00.000Z',
    },
  ];

  const alerts = evaluateHealthAlerts([animal], [], [], tasks, new Date('2026-10-27T00:00:00.000Z'));
  const found = alerts.find((a) => a.taskId === 'task-1');
  assert.ok(found, 'Should find the task alert');
  assert.equal(found?.isOverdue, true);
  assert.equal(found?.daysOverdue, 12);
  assert.equal(found?.type, 'vaccine');
});

test('evaluateHealthAlerts automatically alerts when last vaccine is over 180 days ago', () => {
  const animal: Animal = {
    id: 'sol-test-2',
    tag_number: 'DZ-RB-777',
    breed: 'Rembi',
    gender: 'Male',
    birth_date: '2024-01-01',
    sire_id: null,
    dam_id: null,
    birth_weight: 4.0,
    acquisition_type: 'Bred_In_Farm',
    status: 'Active',
    category: 'Normal',
  };

  // Vaccine 220 days ago relative to 2026-10-27 (approx March 2026)
  const healthRecords: HealthRecord[] = [
    {
      record_id: 'hr-1',
      animal_id: 'sol-test-2',
      recorded_at: '2026-03-01T00:00:00.000Z',
      type: 'vaccine',
      title: 'تلقيح التسمم المعوي',
      description: 'جرعة أولى',
      administered_by: 'طبيب بيطري',
    },
  ];

  const alerts = evaluateHealthAlerts([animal], healthRecords, [], [], new Date('2026-10-27T00:00:00.000Z'));
  const found = alerts.find((a) => a.animalId === 'sol-test-2' && a.type === 'vaccine');
  assert.ok(found, 'Should flag overdue booster vaccine');
  assert.equal(found?.isOverdue, true);
  assert.ok((found?.daysOverdue ?? 0) >= 40);
});

test('evaluateHealthAlerts detects overdue lambing when pregnancy exceeds expected date', () => {
  const dam: Animal = {
    id: 'dam-pregnant',
    tag_number: 'DZ-OJ-F88',
    name: 'الحمامة',
    breed: 'Ouled_Djellal',
    gender: 'Female',
    birth_date: '2023-05-01',
    sire_id: null,
    dam_id: null,
    birth_weight: 4.1,
    acquisition_type: 'Bred_In_Farm',
    status: 'Active',
    category: 'Normal',
  };

  const breeding: BreedingRecord[] = [
    {
      mating_id: 'm-overdue',
      dam_id: 'dam-pregnant',
      sire_id: 'sire-1',
      mating_date: '2026-05-01',
      expected_litter_date: '2026-09-28', // Past due
      actual_litter_date: null,
      pregnancy_status: 'confirmed',
    },
  ];

  const alerts = evaluateHealthAlerts([dam], [], breeding, [], new Date('2026-10-27T00:00:00.000Z'));
  const lambingAlert = alerts.find((a) => a.type === 'lambing' && a.animalId === 'dam-pregnant');
  assert.ok(lambingAlert, 'Should detect overdue lambing');
  assert.equal(lambingAlert?.isOverdue, true);
  assert.ok((lambingAlert?.daysOverdue ?? 0) > 20);
});
