export interface Recording {
  id: string;
  organizationId: string;
  callId: string;
  userId?: string;
  storageProvider: 's3' | 'twilio';
  storageKey: string;
  mediaUrl: string;
  durationSeconds: number;
  sizeBytes: number;
  createdAt: Date;
}

