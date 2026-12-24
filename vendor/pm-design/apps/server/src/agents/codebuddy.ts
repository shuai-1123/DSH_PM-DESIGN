import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATA_DIR } from '../config.js';

/** Official headless CLI. Keep the prompt on stdin (including Windows long prompts). */
export const CODEBUDDY_DEFAULT = {
  command: 'codebuddy',
  args: ['-p', '--agent', 'cli', '--permission-mode', 'acceptEdits'],
  promptViaStdin: true,
};

export function codeBuddyStructuredArgs(args: string[]): string[] {
  const next: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--output-format' || args[i] === '--input-format') { i++; continue; }
    if (/^--(?:output|input)-format=/.test(args[i])) continue;
    if (['--include-partial-messages', '--verbose'].includes(args[i])) continue;
    next.push(args[i]);
  }
  if (!next.includes('-p') && !next.includes('--print')) next.unshift('-p');
  next.push('--input-format', 'text', '--output-format', 'stream-json', '--include-partial-messages', '--verbose');
  return next;
}

/** Ordinary conversations run in an empty scratch directory, never the app source. */
export function codeBuddyWorkspace(cwd?: string): string {
  if (cwd) return cwd;
  const dir = path.join(DATA_DIR, 'codebuddy-workspace');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Read model names only. Never return model credentials, endpoints or other settings. */
export function readCodeBuddyModels(configDir = process.env.CODEBUDDY_CONFIG_DIR || path.join(os.homedir(), '.codebuddy')) {
  const read = (name: string): any => {
    try { return JSON.parse(fs.readFileSync(path.join(configDir, name), 'utf8')); }
    catch { return {}; }
  };
  const settings = read('settings.json');
  const catalog = read('models.json');
  const currentModel = typeof settings.model === 'string' && settings.model.trim() ? settings.model.trim() : null;
  const visible = Array.isArray(catalog.availableModels) ? catalog.availableModels.filter((id: unknown): id is string => typeof id === 'string' && Boolean(id.trim())) : [];
  const models = new Map<string, { id: string; label: string; provider: string }>();
  for (const entry of Array.isArray(catalog.models) ? catalog.models : []) {
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim() || visible.length && !visible.includes(entry.id)) continue;
    models.set(entry.id, { id: entry.id, label: typeof entry.name === 'string' ? entry.name : entry.id, provider: 'codebuddy' });
  }
  for (const id of visible) if (!models.has(id)) models.set(id, { id, label: id, provider: 'codebuddy' });
  if (currentModel && !models.has(currentModel)) models.set(currentModel, { id: currentModel, label: currentModel, provider: 'codebuddy' });
  return { currentModel, models: [...models.values()].slice(0, 80) };
}
