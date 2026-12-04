export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (error: string): Result<never> => ({ ok: false, error });

/** Wraps a server action body: converts thrown errors into a safe, user-facing message. */
export async function safe<T>(fn: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ActionError) return fail(e.message);
    console.error('[action]', e);
    return fail('حدث خطأ غير متوقع، حاول مجدداً.');
  }
}

/** Throw inside actions for expected, user-visible failures (permission, validation, not found). */
export class ActionError extends Error {}
