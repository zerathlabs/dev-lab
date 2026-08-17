/**
 * Executes a database operation with automated exponential backoff retries
 * for transient network errors (e.g. NJS-500, NJS-501, ECONNRESET, ETIMEDOUT, 57P01).
 */
export async function withDbRetry<T>(
  operation: () => Promise<T>,
  options: { maxRetries?: number; initialDelayMs?: number; maxDelayMs?: number } = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const initialDelayMs = options.initialDelayMs ?? 500;
  const maxDelayMs = options.maxDelayMs ?? 4000;

  let attempt = 0;
  let delay = initialDelayMs;

  while (true) {
    try {
      return await operation();
    }
    catch (error: any) {
      attempt++;
      const errorMessage = error?.message || String(error);
      const isTransient
        = errorMessage.includes("NJS-500")
          || errorMessage.includes("NJS-501")
          || errorMessage.includes("NJS-503")
          || errorMessage.includes("ECONNRESET")
          || errorMessage.includes("ETIMEDOUT")
          || errorMessage.includes("ECONNREFUSED")
          || errorMessage.includes("Connection terminated unexpectedly")
          || errorMessage.includes("57P01"); // Postgres admin shutdown

      if (attempt > maxRetries || !isTransient) {
        throw error;
      }

      console.warn(
        `[DB Retry] Transient connection error (attempt ${attempt}/${maxRetries}): ${errorMessage.split("\n")[0]}. Retrying in ${delay}ms...`,
      );

      await new Promise(resolve => setTimeout(resolve, delay));
      delay = Math.min(delay * 2, maxDelayMs);
    }
  }
}
