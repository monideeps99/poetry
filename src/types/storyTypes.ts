export interface StorySettings {
  genre: string;
  themes: string[];
  setting: string;
}

export interface Character {
  name: string;
  description: string;
  role: string;
  traits: string[];
}

export interface Chapter {
  title: string;
  outlines: string[];
  contentFile?: string;
}

export interface Act {
  title: string;
  chapters: Chapter[];
}

export interface Story {
  settings: StorySettings;
  plot: string;
  characters: Character[];
  acts: Act[];
}
