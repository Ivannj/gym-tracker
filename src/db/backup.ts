import { SYNC_TABLES, type SyncMeta, type SyncTable } from '@/domain/types';
import { nowIso } from '@/lib/dates';
import { db } from './schema';
import { enqueue } from './repo';

export const BACKUP_FORMAT = 'gym-tracker-backup';
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  tables: Record<SyncTable, SyncMeta[]>;
}

export async function exportBackup(): Promise<Backup> {
  const tables = {} as Record<SyncTable, SyncMeta[]>;
  for (const t of SYNC_TABLES) tables[t] = (await db.table(t).toArray()) as SyncMeta[];
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: nowIso(), tables };
}

export interface ImportResult {
  inserted: number;
  updated: number;
  skipped: number;
}

/**
 * Importa una copia fusionando por id: gana la versión con updatedAt más reciente.
 * Importar dos veces la misma copia no duplica nada.
 */
export async function importBackup(data: unknown): Promise<ImportResult> {
  const b = data as Partial<Backup>;
  if (!b || b.format !== BACKUP_FORMAT || typeof b.tables !== 'object' || b.tables == null) {
    throw new Error('El archivo no es una copia de seguridad de GYM TRACKER.');
  }
  if ((b.version ?? 0) > BACKUP_VERSION) throw new Error('La copia es de una versión más nueva de la app.');
  const result: ImportResult = { inserted: 0, updated: 0, skipped: 0 };
  await db.transaction('rw', db.tables, async () => {
    for (const t of SYNC_TABLES) {
      const rows = (b.tables as Record<string, unknown>)[t];
      if (!Array.isArray(rows)) continue;
      for (const raw of rows) {
        const row = raw as SyncMeta;
        if (!row || typeof row.id !== 'string' || typeof row.updatedAt !== 'string') {
          result.skipped++;
          continue;
        }
        const current = (await db.table(t).get(row.id)) as SyncMeta | undefined;
        if (!current) {
          await db.table(t).put(row);
          await enqueue(t, row.id);
          result.inserted++;
        } else if (row.updatedAt > current.updatedAt) {
          await db.table(t).put(row);
          await enqueue(t, row.id);
          result.updated++;
        } else {
          result.skipped++;
        }
      }
    }
  });
  return result;
}
