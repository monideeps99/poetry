# AI Novel Writing Agent

This project is an AI agent that generates engaging, feature-length novels in a given genre. The agent uses the OpenAI Agent SDK to generate story ideas, plots, characters, world settings, and writes the novel chapter by chapter, saving outputs in structured formats.

## Features
- Accepts user input for genre, settings, and themes
- Generates story ideas, plots, characters, and world settings
- Selects the best idea and divides the novel into acts, chapters, and outlines (JSON format)
- Writes chapters in markdown, saving each as a file
- Ensures character development, dialogue, and plot continuity
- Avoids common AI phrases and repetitiveness

## Project Structure
- `src/agent/` - Core agent logic
- `src/types/` - TypeScript types
- `src/config/` - Configuration files
- `src/index.ts` - Entry point

## Setup
1. Install dependencies:
   ```sh
   npm install
   ```
2. Run the agent:
   ```sh
   npx ts-node src/index.ts
   ```

## Requirements
- Node.js
- OpenAI Agent SDK (openai-agents-js)

## Environment Variables
Create a `.env` file in the project root with your OpenAI API key and any other required variables:

```
OPENAI_API_KEY=your-api-key-here
```

## License
MIT
