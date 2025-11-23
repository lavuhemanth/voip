export type CallDirection = 'inbound' | 'outbound';

export interface CallLog {
  id: string;
  organizationId: string;
  userId?: string;
  callId: string;
  fromNumber: string;
  toNumber: string;
  direction: CallDirection;
  durationSeconds: number;
  costUsd: number;
  status: 'completed' | 'failed' | 'busy' | 'no_answer' | 'in_progress';
  recordingUrl?: string;
  transcript?: string;
  ticketId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

