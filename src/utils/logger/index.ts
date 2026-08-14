export abstract class Logger {
  static info(message: string, context?: Record<string, unknown>): void {
    if (context) {
      console.log(`[INFO] ${message}`, JSON.stringify(context));
    }
    else {
      console.log(`[INFO] ${message}`);
    }
  }

  static warn(message: string, context?: Record<string, unknown>): void {
    if (context) {
      console.warn(`[WARN] ${message}`, JSON.stringify(context));
    }
    else {
      console.warn(`[WARN] ${message}`);
    }
  }

  static error(
    message: string,
    error?: unknown,
    context?: Record<string, unknown>,
  ): void {
    if (error instanceof Error) {
      console.error(`[ERROR] ${message} - ${error.message}`, error.stack, context || "");
    }
    else if (error) {
      console.error(`[ERROR] ${message}`, error, context || "");
    }
    else {
      console.error(`[ERROR] ${message}`, context || "");
    }
  }

  static debug(message: string, context?: Record<string, unknown>): void {
    if (context) {
      console.debug(`[DEBUG] ${message}`, JSON.stringify(context));
    }
    else {
      console.debug(`[DEBUG] ${message}`);
    }
  }
}
