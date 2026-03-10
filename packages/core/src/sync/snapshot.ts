import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { SchemaSnapshot } from '../schema/types.js';

export async function saveSnapshot(snapshot: SchemaSnapshot, outputPath: string): Promise<void> {
  await mkdir(dirname(outputPath), { recursive: true });
  const json = JSON.stringify(snapshot, null, 2);
  await writeFile(outputPath, json, 'utf-8');
}

export async function loadSnapshot(inputPath: string): Promise<SchemaSnapshot> {
  const raw = await readFile(inputPath, 'utf-8');
  return JSON.parse(raw) as SchemaSnapshot;
}
