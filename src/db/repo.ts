import type { SyncMeta, SyncTable } from '@/domain/types';
import { nowIso } from '@/lib/dates';
import { newId } from '@/lib/ids';
import { db } from './schema';

type Row = SyncMeta & Record<string, unknown>;

export function meta(id: string = newId(), at: string = nowIso()): SyncMeta {
  return { id, userId: null, createdAt: at, updatedAt: at, deletedAt: null };
}

function tableOf(name: SyncTable) {
  return db.table(name);
}

/** Marca un registro como pendiente de subir (una entrada por fila; se reemplaza si ya existía). */
export async function enqueue(table: SyncTable, rowId: string, at = nowIso()) {
  await db.syncQueue.put({ table, rowId, queuedAt: at, attempts: 0, nextAttemptAt: at, lastError: null });
}

/**
 * Guarda filas y las añade a la cola de sincronización en la MISMA transacción.
 * Si la app se cierra justo después, ambas cosas quedan guardadas o ninguna.
 */
export async function putRows<T extends SyncMeta>(table: SyncTable, rows: T[]): Promise<void> {
  if (rows.length === 0) return;
  const at = nowIso();
  await db.transaction('rw', [tableOf(table), db.syncQueue], async () => {
    for (const r of rows) {
      const row = { ...r, updatedAt: at };
      await tableOf(table).put(row);
      await enqueue(table, r.id, at);
    }
  });
}

export async function putRow<T extends SyncMeta>(table: SyncTable, row: T): Promise<T> {
  await putRows(table, [row]);
  return row;
}

/** Actualiza campos de una fila existente. */
export async function patchRow<T extends SyncMeta>(table: SyncTable, id: string, changes: Partial<T>): Promise<void> {
  const at = nowIso();
  await db.transaction('rw', [tableOf(table), db.syncQueue], async () => {
    const current = (await tableOf(table).get(id)) as Row | undefined;
    if (!current) throw new Error(`No existe ${table}/${id}`);
    await tableOf(table).put({ ...current, ...changes, updatedAt: at });
    await enqueue(table, id, at);
  });
}

/** Borrado suave: el registro se conserva con deletedAt para que el borrado se sincronice. */
export async function softDelete(table: SyncTable, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const at = nowIso();
  await db.transaction('rw', [tableOf(table), db.syncQueue], async () => {
    for (const id of ids) {
      const current = (await tableOf(table).get(id)) as Row | undefined;
      if (!current || current.deletedAt) continue;
      await tableOf(table).put({ ...current, deletedAt: at, updatedAt: at });
      await enqueue(table, id, at);
    }
  });
}

export const alive = <T extends SyncMeta>(rows: T[]) => rows.filter((r) => !r.deletedAt);
