import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "tests/e2e",
	workers: 1,
	reporter: "list",
	use: { baseURL: "http://localhost:5174" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
