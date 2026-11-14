import type { EngineId } from "../api/types";

/** The AI engines, in the order the API lists them, with their names and the variable that turns each on. */
export const ENGINES: { id: EngineId; name: string; variable: string }[] = [
	{ id: "claude", name: "Claude", variable: "ANTHROPIC_API_KEY" },
	{ id: "chatgpt", name: "ChatGPT", variable: "OPENAI_API_KEY" },
	{ id: "perplexity", name: "Perplexity", variable: "PERPLEXITY_API_KEY" },
	{ id: "gemini", name: "Gemini", variable: "GEMINI_API_KEY" },
];

export const engineName = (id: EngineId): string => ENGINES.find((engine) => engine.id === id)?.name ?? id;
