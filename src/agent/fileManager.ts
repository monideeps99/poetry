import { promises as fs } from 'fs';
import path from 'path';
import { AGENT_CONFIG } from '../config/agentConfig';

export async function saveJSON(storyName: string, filename: string, data: any) {
  const dir = path.join(process.cwd(), AGENT_CONFIG.outputDir, storyName);
  await fs.mkdir(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return filePath;
}

export async function saveMarkdown(storyName: string, filename: string, content: string, append = false) {
  const dir = path.join(process.cwd(), AGENT_CONFIG.outputDir, storyName);
  await fs.mkdir(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  if (append) {
    await fs.appendFile(filePath, content, 'utf-8');
  } else {
    await fs.writeFile(filePath, content, 'utf-8');
  }
  return filePath;
}

export async function loadJSON(storyName: string, filename: string) {
  const dir = path.join(process.cwd(), AGENT_CONFIG.outputDir, storyName);
  const filePath = path.join(dir, filename);
  const data = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(data);
}
