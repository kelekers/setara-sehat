// Synchronous submission lock to prevent duplicate network requests on rapid taps.
export async function runGuardedSubmit(lockRef, task) {
  if (lockRef.current) return { skipped: true, value: undefined };
  lockRef.current = true;
  try {
    const value = await task();
    return { skipped: false, value };
  } finally {
    lockRef.current = false;
  }
}
