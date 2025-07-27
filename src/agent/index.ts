import readline from 'readline';
import { runFullStoryPipeline } from './storyGenerator';
import { StorySettings } from '../types/storyTypes';

function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise(resolve => rl.question(query, ans => {
    rl.close();
    resolve(ans);
  }));
}

export async function startAgent() {
  console.log('Welcome to the AI Novel Writing Agent!');
  const genre = await askQuestion('Enter the genre: ');
  const themes = await askQuestion('Enter themes (comma separated): ');
  const setting = await askQuestion('Describe the story setting: ');

  const settings: StorySettings = {
    genre: genre.trim(),
    themes: themes.split(',').map(t => t.trim()).filter(Boolean),
    setting: setting.trim(),
  };

  console.log('\nGenerating your novel...');
  const story = await runFullStoryPipeline(settings);
  console.log('Novel generation complete!');
  console.log('Story outline and chapters saved in the output directory.');
}
