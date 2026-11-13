/** Builders for the API's response shapes. Each takes overrides. */
import type { Crawl, Site, SiteSummary, SuggestionOut } from "../../src/api/types";

export function site(over: Partial<Site> = {}): Site {
	return {
		id: "s1",
		root_url: "https://example.com/",
		host: "example.com",
		path_prefix: "/",
		display_name: "example.com",
		page_cap: 200,
		...over,
	};
}

export function crawl(over: Partial<Crawl> = {}): Crawl {
	return {
		id: "c1",
		site_id: "s1",
		status: "completed",
		trigger: "first",
		stop_reason: "finished",
		robots_txt: null,
		sitemap_found: true,
		llms_txt_found: false,
		pages_crawled: 42,
		pages_failed: 0,
		error: null,
		score: 72,
		html_pages: 40,
		...over,
	};
}

export function suggestion(over: Partial<SuggestionOut> = {}): SuggestionOut {
	return {
		id: "g1",
		check_id: "title_missing",
		category: "technical",
		severity: 3,
		effort: 1,
		title: "Pages are missing a title",
		open: 4,
		done: 0,
		dismissed: 0,
		priority: 9,
		...over,
	};
}

export function summary(over: Partial<SiteSummary> = {}): SiteSummary {
	return {
		site: site(),
		latest_crawl: crawl(),
		score: 72,
		counts: { open: 7, done: 2, dismissed: 1 },
		by_category: [
			{ category: "technical", open: 4 },
			{ category: "ai_readiness", open: 2 },
			{ category: "content", open: 1 },
		],
		top: [suggestion()],
		info: { pages_crawled: 42, html_pages: 40, sitemap_found: true, llms_txt_found: false, reach_basis: "pages" },
		...over,
	};
}
