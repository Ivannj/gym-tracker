import { describe, expect, it } from 'vitest';
import { addTime, isFinished, pause, remaining, reset, resume, startTimer } from '@/domain/timer';

describe('temporizador de descanso', () => {
  it('cuenta según la hora de fin', () => {
    const t = startTimer(90, 'x', 0);
    expect(remaining(t, 30_000)).toBe(60);
    expect(isFinished(t, 90_000)).toBe(true);
  });
  it('pausa y reanuda', () => {
    let t = startTimer(60, 'x', 0);
    t = pause(t, 10_000);
    expect(remaining(t, 50_000)).toBe(50);
    t = resume(t, 50_000);
    expect(remaining(t, 60_000)).toBe(40);
  });
  it('añade tiempo, también si ya terminó', () => {
    let t = startTimer(60, 'x', 0);
    t = addTime(t, 15, 0);
    expect(remaining(t, 0)).toBe(75);
    t = addTime(t, 15, 200_000);
    expect(remaining(t, 200_000)).toBe(15);
  });
  it('reinicia con la duración actual', () => {
    const t = reset(startTimer(60, 'x', 0), 100_000);
    expect(remaining(t, 100_000)).toBe(60);
  });
});
