import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackup, importBackup } from '@/db/backup';
import { alive } from '@/db/repo';
import type { GymDB } from '@/db/schema';
import { ensureSeeded, exerciseIdFor } from '@/db/seed';
import {
  addPhase, addSet, deleteSet, finishSession, getActiveSession, lastPerformance, startSession, swapExercise, toggleSetDone, updateSet,
} from '@/db/workouts';
import { freshDb } from './helpers';

let d: GymDB;
beforeEach(async () => {
  d = freshDb();
  await ensureSeeded();
});

async function pushTemplateId() {
  return (await d.workoutTemplates.orderBy('order').first())!.id;
}

describe('datos iniciales', () => {
  it('carga 4 rutinas y todas las alternativas, sin duplicar', async () => {
    await ensureSeeded();
    expect(await d.workoutTemplates.count()).toBe(4);
    const tex = await d.templateExercises.toArray();
    expect(tex.length).toBe(21);
    for (const t of tex) {
      const alts = await d.exerciseAlternatives.where('templateExerciseId').equals(t.id).count();
      expect(alts).toBeGreaterThan(0);
      expect(await d.exercises.get(t.exerciseId)).toBeDefined();
    }
  });
  it('todo lo creado queda en la cola de sincronización', async () => {
    const total = (await d.exercises.count()) + (await d.workoutTemplates.count()) + (await d.templateExercises.count()) +
      (await d.exerciseAlternatives.count()) + 2;
    expect(await d.syncQueue.count()).toBe(total);
  });
});

describe('entrenamiento', () => {
  it('iniciar crea una sesión con ejercicios y series en borrador; no duplica', async () => {
    const tid = await pushTemplateId();
    const s1 = await startSession(tid);
    const s2 = await startSession(tid);
    expect(s2.id).toBe(s1.id);
    expect(await d.workoutSessions.count()).toBe(1);
    const ses = await d.sessionExercises.where('sessionId').equals(s1.id).toArray();
    expect(ses.length).toBe(5);
    const sets = await d.sets.where('sessionId').equals(s1.id).toArray();
    expect(sets.length).toBe(3 + 2 + 3 + 3 + 2);
    expect(sets.every((s) => s.completedAt == null)).toBe(true);
    // la técnica de la rutina va en la última serie
    const pec = ses.find((x) => x.plannedExerciseId === exerciseIdFor('aperturas-maquina'))!;
    const pecSets = sets.filter((s) => s.sessionExerciseId === pec.id).sort((a, b) => a.setNumber - b.setNumber);
    expect(pecSets.map((s) => s.technique)).toEqual(['none', 'dropset']);
  });

  it('registrar, terminar y recuperar la última sesión con pesos previos', async () => {
    const tid = await pushTemplateId();
    const s = await startSession(tid);
    const press = exerciseIdFor('press-pecho-maquina');
    const se = (await d.sessionExercises.where('sessionId').equals(s.id).toArray()).find((x) => x.performedExerciseId === press)!;
    const sets = (await d.sets.where('sessionExerciseId').equals(se.id).toArray()).sort((a, b) => a.setNumber - b.setNumber);
    const reps = [12, 11, 10];
    for (let i = 0; i < 3; i++) {
      await updateSet(sets[i].id, { weightKg: 45, reps: reps[i] });
      await toggleSetDone(sets[i].id);
    }
    await finishSession(s.id);
    expect((await d.workoutSessions.get(s.id))!.status).toBe('completed');
    // las series sin confirmar de otros ejercicios se descartan
    const remaining = alive(await d.sets.where('sessionId').equals(s.id).toArray());
    expect(remaining.length).toBe(3);

    const last = await lastPerformance(press);
    expect(last!.sets.map((x) => x.reps)).toEqual([12, 11, 10]);
    expect(last!.topWeightKg).toBe(45);

    // nueva sesión: borradores rellenados con lo anterior
    const s2 = await startSession(tid);
    const se2 = (await d.sessionExercises.where('sessionId').equals(s2.id).toArray()).find((x) => x.performedExerciseId === press)!;
    const drafts = (await d.sets.where('sessionExerciseId').equals(se2.id).toArray()).sort((a, b) => a.setNumber - b.setNumber);
    expect(drafts.map((x) => [x.weightKg, x.reps])).toEqual([[45, 12], [45, 11], [45, 10]]);
  });

  it('la alternativa guarda programado y realizado por separado', async () => {
    const tid = await pushTemplateId();
    const s = await startSession(tid);
    const press = exerciseIdFor('press-pecho-maquina');
    const db = exerciseIdFor('press-pecho-mancuernas');
    const se = (await d.sessionExercises.where('sessionId').equals(s.id).toArray()).find((x) => x.plannedExerciseId === press)!;
    // una serie en máquina, luego la máquina se ocupa
    const first = (await d.sets.where('sessionExerciseId').equals(se.id).toArray()).find((x) => x.setNumber === 1)!;
    await updateSet(first.id, { weightKg: 45, reps: 12 });
    await toggleSetDone(first.id);
    const newSeId = await swapExercise(se.id, db);
    expect(newSeId).not.toBe(se.id);
    const altSe = (await d.sessionExercises.get(newSeId))!;
    expect(altSe).toMatchObject({ plannedExerciseId: press, performedExerciseId: db, isAlternative: true });
    const altSets = alive(await d.sets.where('sessionExerciseId').equals(newSeId).toArray());
    expect(altSets.length).toBe(2);
    expect(altSets.every((x) => x.exerciseId === db)).toBe(true);
    await updateSet(altSets[0].id, { weightKg: 20, reps: 10 });
    await toggleSetDone(altSets[0].id);
    await finishSession(s.id);
    expect((await lastPerformance(press))!.topWeightKg).toBe(45);
    expect((await lastPerformance(db))!.topWeightKg).toBe(20);
  });

  it('cambiar sin series hechas reemplaza el ejercicio en el mismo bloque', async () => {
    const s = await startSession(await pushTemplateId());
    const se = (await d.sessionExercises.where('sessionId').equals(s.id).sortBy('order'))[0];
    const id = await swapExercise(se.id, exerciseIdFor('press-pecho-mancuernas'));
    expect(id).toBe(se.id);
    const sets = alive(await d.sets.where('sessionExerciseId').equals(se.id).toArray());
    expect(sets.length).toBe(3);
    expect(sets.every((x) => x.exerciseId === exerciseIdFor('press-pecho-mancuernas'))).toBe(true);
  });

  it('añadir y borrar series renumera', async () => {
    const s = await startSession(await pushTemplateId());
    const se = (await d.sessionExercises.where('sessionId').equals(s.id).sortBy('order'))[0];
    const extra = await addSet(se.id);
    expect(extra.setNumber).toBe(4);
    const first = (await d.sets.where('sessionExerciseId').equals(se.id).toArray()).find((x) => x.setNumber === 1)!;
    await deleteSet(first.id);
    const nums = alive(await d.sets.where('sessionExerciseId').equals(se.id).toArray()).map((x) => x.setNumber).sort();
    expect(nums).toEqual([1, 2, 3]);
  });

  it('las fases de drop set se guardan ligadas a su serie', async () => {
    const s = await startSession(await pushTemplateId());
    const sets = await d.sets.where('sessionId').equals(s.id).toArray();
    const drop = sets.find((x) => x.technique === 'dropset')!;
    await updateSet(drop.id, { weightKg: 40, reps: 12 });
    await addPhase(drop.id);
    const phases = await d.setPhases.where('setId').equals(drop.id).toArray();
    expect(phases.length).toBe(1);
    expect(phases[0].weightKg).toBe(32);
  });

  it('la sesión activa sobrevive a reabrir la base de datos', async () => {
    const s = await startSession(await pushTemplateId());
    d.close();
    await d.open();
    expect((await getActiveSession())?.id).toBe(s.id);
  });
});

describe('copia de seguridad', () => {
  it('exportar e importar en otra base no duplica y conserva datos', async () => {
    const s = await startSession(await pushTemplateId());
    await finishSession(s.id);
    const backup = JSON.parse(JSON.stringify(await exportBackup()));
    freshDb();
    const r1 = await importBackup(backup);
    expect(r1.inserted).toBeGreaterThan(0);
    const r2 = await importBackup(backup);
    expect(r2.inserted).toBe(0);
    expect(r2.updated).toBe(0);
  });
  it('rechaza archivos que no son copias', async () => {
    await expect(importBackup({ foo: 1 })).rejects.toThrow();
  });
});

describe('registro rápido', () => {
  it('al confirmar una serie, la siguiente vacía se rellena con el mismo peso y reps', async () => {
    const s = await startSession((await d.workoutTemplates.orderBy('order').first())!.id);
    const se = (await d.sessionExercises.where('sessionId').equals(s.id).sortBy('order'))[0];
    const sets = (await d.sets.where('sessionExerciseId').equals(se.id).toArray()).sort((a, b) => a.setNumber - b.setNumber);
    await updateSet(sets[0].id, { weightKg: 45, reps: 12 });
    await toggleSetDone(sets[0].id);
    const second = await d.sets.get(sets[1].id);
    expect([second!.weightKg, second!.reps]).toEqual([45, 12]);
    expect(second!.completedAt).toBeNull();
  });
});

describe('fotos de ejercicios', () => {
  it('los ejercicios con foto apuntan a archivos que existen', async () => {
    const { existsSync } = await import('node:fs');
    const withImages = (await d.exercises.toArray()).filter((e) => e.images.length > 0);
    expect(withImages.length).toBe(28);
    for (const e of withImages) for (const src of e.images) expect(existsSync(`public/${src}`), src).toBe(true);
  });
});
