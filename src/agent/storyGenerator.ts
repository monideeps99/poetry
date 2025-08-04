import { OpenAI } from 'openai';
import { AGENT_CONFIG, getModelConfig } from '../config/agentConfig';
import { StorySettings, Story, Act, Chapter, Character } from '../types/storyTypes';
import { saveJSON, saveMarkdown, loadJSON } from './fileManager';
import { Agent, run, withTrace, OpenAIChatCompletionsModel } from '@openai/agents';
import { jsonrepair } from 'jsonrepair';

// Dynamic model/client selection
const modelConfig = getModelConfig();
let agentModel: any;

if (modelConfig.provider === 'gemini') {
  const geminiClient = new OpenAI({ baseURL: modelConfig.baseURL, apiKey: modelConfig.apiKey });
  agentModel = new OpenAIChatCompletionsModel(geminiClient, modelConfig.model);
} else {
  agentModel = modelConfig.model; // e.g., 'gpt-4o'
}

const agent = new Agent({
  name: 'NovelWriter',
  instructions: 'You are a creative and engaging novelist AI. You write feature-length novels with strong character development, natural dialogue, and immersive world-building. Avoid common AI phrases and repetitiveness. Output acts, chapters, and outlines in JSON as specified. Write chapters in markdown.',
  model: agentModel,
});

async function agentComplete(prompt: string): Promise<string> {
  const result = await run(agent, prompt);
  return (result.finalOutput ?? '').trim();
}

function extractJSON(text: string): string | null {
  const match = text.match(/\{[\s\S]*\}/);
  return match ? match[0] : null;
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export async function generateStoryIdeas(settings: StorySettings): Promise<string[]> {
  const prompt = `Generate 5 unique and engaging novel ideas in the ${settings.genre} genre, with the following themes: ${settings.themes.join(", ")}. The setting is: ${settings.setting}. Each idea should be 2-3 sentences.`;
  const response = await agentComplete(prompt);
  return response.split(/\n\d+\. /).filter(Boolean).map((s: string) => s.replace(/^\d+\. /, '').trim());
}

export async function selectBestIdea(ideas: string[]): Promise<string> {
  const prompt = `Given these novel ideas, select the most original and engaging one for a feature-length novel. Only return the selected idea.\n\n${ideas.map((idea, i) => `${i+1}. ${idea}`).join('\n')}`;
  const response = await agentComplete(prompt);
  return response.trim();
}

export async function generatePlotAndCharacters(settings: StorySettings, idea: string): Promise<{plot: string, characters: Character[]}> {
  const prompt = `Expand the following idea into a detailed plot summary and a list of main characters (name, role, description, traits as array).\n\nIdea: ${idea}\n\nReturn ONLY valid minified JSON, no markdown, no explanation, no comments. Format: {"plot": "...", "characters": [{"name": "...", "role": "...", "description": "...", "traits": ["..."]}, ...]}`;
  const response = await agentComplete(prompt);
  console.log("TODO:REMOVE THIS", response);
  const jsonStr = extractJSON(response);
  if (!jsonStr) throw new Error('No JSON found in model output');
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    try {
      return JSON.parse(jsonrepair(jsonStr));
    } catch (e2) {
      throw new Error('Failed to parse plot/characters JSON: ' + (e2 instanceof Error ? e2.message : String(e2)));
    }
  }
}

export async function generateActsChaptersOutlines(plot: string, characters: Character[], settings: StorySettings): Promise<Act[]> {
  const prompt = `Given the following plot and characters, divide the story into 3-5 acts. Each act should have 2-5 chapters. For each chapter, provide a title and a list of 3-6 bullet point outlines.\n\nPlot: ${plot}\n\nCharacters: ${JSON.stringify(characters)}\n\nReturn JSON: Act[] as { title, chapters: [{ title, outlines: string[] }] }`;
  const response = await agentComplete(prompt);
  try {
    return JSON.parse(response);
  } catch {
    const match = response.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Failed to parse acts/chapters JSON');
  }
}

export async function saveOutlineJSON(acts: Act[], storyName: string) {
  await saveJSON(storyName, 'outline.json', acts);
}

// Utility to extract the last paragraph from a markdown string
function getLastParagraph(text: string): string {
  const paragraphs = text.trim().split(/\n\s*\n/).filter(Boolean);
  return paragraphs.length > 0 ? paragraphs[paragraphs.length - 1] : '';
}

// Generate a summary of a text using the agent
async function summarizeText(text: string): Promise<string> {
  const prompt = `Summarize the following text in 2-3 sentences, focusing on key events and character developments.\n\nText:\n${text}`;
  const summary = await agentComplete(prompt);
  return summary;
}

export async function writeChapters(
  acts: Act[],
  plot: string,
  characters: Character[],
  settings: StorySettings,
  storyName: string
) {
  let previousChapterSummary = '';
  for (const [actIdx, act] of acts.entries()) {
    console.log(`\n  Writing Act ${actIdx + 1}: ${act.title}`);
    for (const [chIdx, chapter] of act.chapters.entries()) {
      const chapterFile = `Act${actIdx + 1}_Chapter${chIdx + 1}_${chapter.title.replace(/[^a-zA-Z0-9]/g, '_')}.md`;
      console.log(`    Writing Chapter ${chIdx + 1}: ${chapter.title}`);
      let writtenParts: string[] = [];
      let previousPartSummary = previousChapterSummary;
      for (const [outlineIdx, outlineBullet] of chapter.outlines.entries()) {
        console.log(`      Expanding Part ${outlineIdx + 1}: ${outlineBullet.slice(0, 60)}...`);
        const prompt = `You are writing a novel.\n\nOverall plot: ${plot}\nMain characters: ${JSON.stringify(characters)}\nThemes: ${settings.themes.join(', ')}\n\nThis is Act ${actIdx + 1}, Chapter ${chIdx + 1}: \"${chapter.title}\"\nChapter outline:\n${chapter.outlines.map((b, i) => `- ${b}`).join('\n')}\n\nWhat has been written so far (summary or last paragraph):\n${previousPartSummary}\n\nExpand the next part of the story, based on this outline bullet:\n${outlineBullet}\n\nContinue the story naturally, ensuring continuity and character consistency. Avoid repetition. Write in a novelistic style with dialogue and character development. Output only the next part.`;
        const part = await agentComplete(prompt);
        await saveMarkdown(storyName, chapterFile, `\n\n## Part ${outlineIdx + 1}: ${outlineBullet}\n\n${part}\n`, true);
        writtenParts.push(part);
        previousPartSummary = getLastParagraph(part);
      }
      const fullChapterText = writtenParts.join('\n\n');
      previousChapterSummary = await summarizeText(fullChapterText);
      console.log(`    Chapter ${chIdx + 1} complete.`);
    }
  }
}

export async function runFullStoryPipeline(settings: StorySettings) {
  return await withTrace('Novel Generation Workflow', async () => {
    console.log("\n=== AI Novel Generation Started ===\n");
    const ideas = await generateStoryIdeas(settings);
    console.log("[1/6] Story ideas generated.");
    ideas.forEach((idea, idx) => console.log(`  Idea ${idx + 1}: ${idea.slice(0, 80)}...`));
    const bestIdea = await selectBestIdea(ideas);
    console.log(`\n[2/6] Best idea selected: ${bestIdea.slice(0, 100)}...`);
    const { plot, characters } = await generatePlotAndCharacters(settings, bestIdea);
    console.log("[3/6] Plot and characters generated.");
    console.log("  Plot:", plot.slice(0, 120) + (plot.length > 120 ? '...' : ''));
    console.log("  Characters:", characters.map(c => c.name).join(', '));
    const acts = await generateActsChaptersOutlines(plot, characters, settings);
    console.log("[4/6] Acts and chapters generated.");
    acts.forEach((act, i) => console.log(`  Act ${i + 1}: ${act.title} (${act.chapters.length} chapters)`));
    const storyName = slugify(bestIdea.split(' ').slice(0, 6).join(' ')) || slugify(settings.genre + '-' + settings.themes.join('-'));
    await saveOutlineJSON(acts, storyName);
    console.log(`[5/6] Outline saved to story_output/${storyName}/outline.json`);
    await writeChapters(acts, plot, characters, settings, storyName);
    console.log(`[6/6] Chapters written to story_output/${storyName}/`);
    const story: Story = { settings, plot, characters, acts };
    await saveJSON(storyName, 'story.json', story);
    console.log(`\n=== Novel generation complete! Story saved to story_output/${storyName}/story.json ===\n`);
    return story;
  });
}
