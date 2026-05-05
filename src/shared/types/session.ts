export interface Session {
  id: string;
  workingDirectory: string;
  model: string;
  startTime: Date;
  endTime?: Date;
  status: 'active' | 'idle' | 'tool_execution' | 'completed';
  conversationTurns: number;
  customTitle?: string;
}

export interface SessionDetail extends Session {
  conversation: ConversationTurn[];
}

export interface ConversationTurn {
  id: string;
  timestamp: Date;
  role: 'user' | 'assistant';
  content: string;
  toolExecutions?: ToolExecution[];
}

export interface ToolExecution {
  id: string;
  name: string;
  parameters: Record<string, unknown>;
  result: string;
  startTime: Date;
  endTime: Date;
  status: 'success' | 'error';
}

export interface SessionFilters {
  workingDirectory?: string;
  model?: string;
  status?: Session['status'];
  startDate?: Date;
  endDate?: Date;
}

export interface SessionSearchParams {
  query: string;
  filters?: SessionFilters;
  page?: number;
  pageSize?: number;
}
