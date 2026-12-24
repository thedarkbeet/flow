const LOCK_NAME = "flow";

/**
 * Tabs that save share this lock, because transactions already keep them
 * consistent. A tab that cannot save needs it for itself. Until every other
 * tab is closed, it may only show the timer.
 */
export function createTabLock(locks: LockManager | undefined) {
  let abort = new AbortController();
  let sharing = false;
  let release = () => {};

  // Settles once a lock that was granted to this tab is free again.
  let released: Promise<unknown> = Promise.resolve();

  function letGo() {
    abort.abort();
    abort = new AbortController();
    sharing = false;
    release();
    release = () => {};
  }

  /** A lock can still arrive after this tab let go of it, so that is checked first. */
  function hold(signal: AbortSignal): Promise<void> | undefined {
    if (signal.aborted) {
      return;
    }

    return new Promise((resolve) => {
      release = resolve;
    });
  }

  function share() {
    if (sharing || !locks) {
      return;
    }

    letGo();
    sharing = true;

    const { signal } = abort;
    const request = locks.request(LOCK_NAME, { mode: "shared", signal }, () => {
      released = request;

      return hold(signal);
    }).catch(() => {});
  }

  /** Resolves to true at once if no other tab is open. Otherwise calls back later. */
  async function claim(onGranted: () => void): Promise<boolean> {
    letGo();

    if (!locks) {
      return true;
    }

    const { signal } = abort;

    // Otherwise this tab would find its own shared lock in the way.
    await released;

    return new Promise((resolve) => {
      const request = locks.request(LOCK_NAME, { ifAvailable: true }, (lock) => {
        resolve(lock !== null);

        if (lock) {
          released = request;

          return hold(signal);
        }

        waitForTurn(locks, signal, onGranted);
      }).catch(() => resolve(true));
    });
  }

  function waitForTurn(manager: LockManager, signal: AbortSignal, onGranted: () => void) {
    if (signal.aborted) {
      return;
    }

    const request = manager.request(LOCK_NAME, { signal }, () => {
      released = request;

      if (!signal.aborted) {
        onGranted();
      }

      return hold(signal);
    }).catch(() => {});
  }

  return { share, claim, letGo };
}
