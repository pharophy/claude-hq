export interface TaskError {
  id: string;
  taskLabel: string;
  runId: string;
  timestamp: Date;
  exitCode: number;
  stderrExcerpt?: string;
  stdoutExcerpt?: string;
  dismissed: boolean;
  dismissedAt?: Date;
}

export interface ErrorGroup {
  taskLabel: string;
  errorCount: number;
  latestError: Date;
  failureRate: number;
  errors: TaskError[];
}

export interface ErrorFilters {
  taskLabel?: string;
  startDate?: Date;
  endDate?: Date;
  dismissed?: boolean;
}
