export type MemoryType = 'episodic' | 'semantic' | 'procedural' | 'working';

export interface Memory {
  id: string;
  content: string;
  type: MemoryType;
  title?: string;
  tags: string[];
  context?: string;
  importance: number;
  embedding?: number[];
  createdAt: string;
  updatedAt: string;
  accessedAt: string;
  accessCount: number;
}

export interface RecallOptions {
  query: string;
  type?: MemoryType;
  context?: string;
  tags?: string[];
  limit?: number;
  minScore?: number;
}

export interface MemoryStats {
  total: number;
  byType: Record<MemoryType, number>;
}
