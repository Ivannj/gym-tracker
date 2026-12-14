import { GymDB, __setDb } from '@/db/schema';

export function freshDb(): GymDB {
  const d = new GymDB(`test-${crypto.randomUUID()}`);
  __setDb(d);
  return d;
}
