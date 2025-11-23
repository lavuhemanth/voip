export type NumberCapability = 'voice' | 'sms' | 'mms' | 'fax';

export interface PhoneNumber {
  id: string;
  organizationId: string;
  userId?: string;
  e164Number: string;
  country: string;
  region?: string;
  friendlyName?: string;
  capabilities: NumberCapability[];
  provider: 'twilio';
  providerSid: string;
  pricePerMonth: number;
  assignedExtension?: string;
  createdAt: Date;
  updatedAt: Date;
}

