import { defineConfig, devices } from "@playwright/test";

const ENDPOINT = "https://forms.example.test/f/abc";

export default defineConfig({
	testDir: "tests/e2e",
	workers: 1,
	reporter: "list",
	use: { baseURL: "http://localhost:4173" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: `VITE_EARLY_ACCESS_ENDPOINT=${ENDPOINT} pnpm build && pnpm preview`,
		url: "http://localhost:4173",
		reuseExistingServer: false,
		timeout: 120_000,
	},
});
