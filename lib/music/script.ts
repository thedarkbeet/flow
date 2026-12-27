/** Shorter than the wait for the player itself, so that the next try starts clean. */
const LOAD_MS = 12_000;

type ApiOptions<Api> = {
  src: string;
  /** The global function that the script calls when it is ready. */
  callback: string;
  /** Reads the interface once the callback has run. */
  read: (argument: unknown) => Api;
  /** What a script that did not finish leaves behind. It would block the next try. */
  leftovers: string[];
};

/** Loads the script of a provider on the first call. After a failure the next call tries again. */
export function createApiLoader<Api>({ src, callback, read, leftovers }: ApiOptions<Api>): () => Promise<Api> {
  let api: Promise<Api> | null = null;

  return () => {
    api ??= new Promise<Api>((resolve, reject) => {
      const globals = window as unknown as Record<string, unknown>;
      const script = document.createElement("script");
      const timeout = setTimeout(giveUp, LOAD_MS);

      function giveUp() {
        clearTimeout(timeout);
        script.remove();
        leftovers.forEach(name => delete globals[name]);
        api = null;
        reject(new Error(`${src} did not load`));
      }

      globals[callback] = (argument: unknown) => {
        clearTimeout(timeout);
        resolve(read(argument));
      };
      script.src = src;
      script.async = true;
      script.onerror = giveUp;
      document.head.append(script);
    });

    return api;
  };
}
