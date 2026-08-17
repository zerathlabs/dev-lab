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

  static http(
    method: string,
    url: string,
    statusCode: number,
    durationMs: number,
    context?: Record<string, unknown>,
  ): void {
    const isTTY = process.stdout?.isTTY ?? true;

    // Status color selection
    let statusColor = "\x1B[32m"; // Green 2xx
    if (statusCode >= 500)
      statusColor = "\x1B[31m"; // Red 5xx
    else if (statusCode >= 400)
      statusColor = "\x1B[33m"; // Yellow 4xx
    else if (statusCode >= 300)
      statusColor = "\x1B[36m"; // Cyan 3xx

    const resetColor = "\x1B[0m";
    const methodColor = "\x1B[35m"; // Magenta for HTTP methods
    const timeColor = durationMs > 500 ? "\x1B[31m" : durationMs > 100 ? "\x1B[33m" : "\x1B[32m";

    const formattedMessage = isTTY
      ? `[HTTP] ${methodColor}${method.padEnd(6)}${resetColor} ${url} ${statusColor}${statusCode}${resetColor} - ${timeColor}${durationMs.toFixed(2)}ms${resetColor}`
      : `[HTTP] ${method.padEnd(6)} ${url} ${statusCode} - ${durationMs.toFixed(2)}ms`;

    if (context && Object.keys(context).length > 0) {
      console.log(formattedMessage, JSON.stringify(context));
    }
    else {
      console.log(formattedMessage);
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
