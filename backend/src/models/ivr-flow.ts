export type IvrNodeType = 'menu' | 'prompt' | 'action';

export interface IvrNode {
  id: string;
  type: IvrNodeType;
  prompt?: string;
  action?: 'transfer' | 'voicemail' | 'queue' | 'ivr';
  actionTarget?: string;
  options?: Record<string, string>;
}

export interface IvrFlow {
  id: string;
  organizationId: string;
  name: string;
  entryNodeId: string;
  nodes: IvrNode[];
  createdAt: Date;
  updatedAt: Date;
}

