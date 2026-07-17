/**
 * Retry a function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Check if error is retryable (EBUSY, EAGAIN, etc.)
      const isRetryable =
        error.code === 'EBUSY' ||
        error.code === 'EAGAIN' ||
        error.code === 'SQLITE_BUSY' ||
        error.errno === -4068; // EBUSY on macOS

      if (!isRetryable || attempt === maxRetries - 1) {
        throw error;
      }

      // Exponential backoff: 1s, 2s, 4s
      const delay = baseDelayMs * Math.pow(2, attempt);
      console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms due to: ${error.message}`);
      await sleep(delay);
    }
  }

  throw lastError;
}

/**
 * Sleep for a specified duration
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if a file or directory exists with retry
 */
export async function existsWithRetry(path: string, maxRetries: number = 3): Promise<boolean> {
  const fs = await import('fs/promises');
  return retryWithBackoff(
    async () => {
      try {
        await fs.access(path);
        return true;
      } catch {
        return false;
      }
    },
    maxRetries,
    500
  );
}

/**
 * Read file with retry
 */
export async function readFileWithRetry(
  path: string,
  encoding: BufferEncoding = 'utf-8',
  maxRetries: number = 3
): Promise<string> {
  const fs = await import('fs/promises');
  return retryWithBackoff(
    async () => fs.readFile(path, encoding),
    maxRetries
  );
}

/**
 * Write file with retry
 */
export async function writeFileWithRetry(
  path: string,
  content: string,
  maxRetries: number = 3
): Promise<void> {
  const fs = await import('fs/promises');
  return retryWithBackoff(
    async () => fs.writeFile(path, content, 'utf-8'),
    maxRetries
  );
}
