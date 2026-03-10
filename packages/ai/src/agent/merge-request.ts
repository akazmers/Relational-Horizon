import { randomUUID } from 'node:crypto';
import type { MergeRequest, MergeChange } from '@relational-horizon/core';

export interface MergeRequestProposal {
  description: string;
  changes: MergeChange[];
  aiReasoning: string;
  confidence: number;
}

export function createMergeRequest(proposal: MergeRequestProposal): MergeRequest {
  return {
    id: randomUUID(),
    description: proposal.description,
    changes: proposal.changes,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
}
