export interface LaunchdTask {
  label: string;
  status: 'loaded' | 'unloaded' | 'running' | 'stopped';
  pid?: number;
  lastExitCode?: number;
  workingDirectory?: string;
  program?: string;
  programArguments?: string[];
  schedule?: LaunchdSchedule;
  standardOutPath?: string;
  standardErrorPath?: string;
  keepAlive?: boolean;
}

export interface LaunchdSchedule {
  type: 'cron' | 'interval';
  cron?: {
    minute?: number;
    hour?: number;
    day?: number;
    weekday?: number;
    month?: number;
  };
  interval?: number;
}

export interface TaskRun {
  id: string;
  taskLabel: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  exitCode?: number;
  status: 'running' | 'success' | 'failed';
}

export interface TaskLog {
  taskLabel: string;
  runId: string;
  timestamp?: Date;
  stdout: string;
  stderr: string;
  exitCode?: number;
}

export interface LaunchdPlist {
  Label: string;
  ProgramArguments: string[];
  WorkingDirectory?: string;
  StandardOutPath?: string;
  StandardErrorPath?: string;
  StartCalendarInterval?: Array<{
    Minute?: number;
    Hour?: number;
    Day?: number;
    Weekday?: number;
    Month?: number;
  }>;
  StartInterval?: number;
  RunAtLoad?: boolean;
  KeepAlive?: boolean;
}
