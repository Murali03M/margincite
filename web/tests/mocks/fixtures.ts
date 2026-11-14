/** Builders for the API's response shapes. Each takes overrides. */
import type {
	AiAnswer,
	AiAnswerDetail,
	AiRun,
	CheckRow,
	Crawl,
	Finding,
	Integrations,
	Keyword,
	Metrics,
	PageDetail,
	PageFacts,
	PageSummary,
	Site,
	SiteSummary,
	SuggestionDetail,
	SuggestionItem,
	SuggestionOut,
} from "../../src/api/types";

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
		robots_txt_found: false,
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

export function item(over: Partial<SuggestionItem> = {}): SuggestionItem {
	return {
		target: "https://example.com/about",
		target_kind: "page",
		status: "open",
		evidence: { title_length: 0 },
		first_seen: "2026-11-01T10:00:00Z",
		last_seen: "2026-11-13T10:00:00Z",
		resolved_at: null,
		...over,
	};
}

export function suggestionDetail(over: Partial<SuggestionDetail> = {}): SuggestionDetail {
	return {
		suggestion: suggestion(),
		why: "A page title is the first line a reader and a crawler see.",
		fix: "Give every page a short title that says what the page is about.",
		items: [item(), item({ target: "https://example.com/contact" })],
		...over,
	};
}

export function pageSummary(over: Partial<PageSummary> = {}): PageSummary {
	return {
		id: "p1",
		crawl_id: "c1",
		url: "https://example.com/about",
		depth: 1,
		in_sitemap: true,
		status_code: 200,
		content_type: "text/html",
		fetch_error: null,
		needed_javascript: false,
		...over,
	};
}

export function pageFacts(over: Partial<PageFacts> = {}): PageFacts {
	return {
		title: "About us",
		meta_description: "Who we are.",
		h1s: ["About us"],
		headings: [
			{ level: 1, text: "About us" },
			{ level: 2, text: "Our story" },
		],
		canonical: "https://example.com/about",
		robots_meta: null,
		has_viewport: true,
		word_count: 320,
		structured_data: [{ "@type": "Organization" }],
		structured_data_errors: null,
		links: [],
		images: [],
		has_scripts: true,
		published: null,
		modified: null,
		author: null,
		...over,
	};
}

export function pageDetail(over: Partial<PageDetail> = {}): PageDetail {
	return {
		...pageSummary(),
		response_ms: 180,
		bytes: 12000,
		is_https: true,
		x_robots_tag: null,
		text: "We make maps.\nCome and see.",
		facts: pageFacts(),
		...over,
	};
}

export function finding(over: Partial<Finding> = {}): Finding {
	return {
		check_id: "title_missing",
		category: "technical",
		severity: 3,
		title: "This page has no title",
		evidence: { title_length: 0 },
		...over,
	};
}

export function metrics(over: Partial<Metrics> = {}): Metrics {
	return {
		site_health: { score: 72, previous: 68, history: [], reason: null },
		ai_visibility: {
			percent: 40,
			mentions: 6,
			citations: 4,
			answers: 15,
			last_run_at: "2026-11-13T10:00:00Z",
			engines: [{ engine: "claude", percent: 40, mentions: 6, answers: 15 }],
			reason: null,
		},
		visibility: { percent: 50, in_top_10: 2, keywords: 4, reason: null },
		organic: {
			clicks: 1200,
			impressions: 30000,
			keywords: 80,
			avg_position: 14.2,
			clicks_previous: 1000,
			keywords_previous: 85,
			daily: [
				{ date: "2026-11-10", clicks: 10, impressions: 300 },
				{ date: "2026-11-11", clicks: 30, impressions: 200 },
				{ date: "2026-11-12", clicks: 20, impressions: 400 },
			],
			source: "search_console",
			reason: null,
		},
		backlinks: { total: 530, linked_pages: 12, top_pages: [], source: "bing", synced_at: "2026-11-12T10:00:00Z", reason: null },
		...over,
	};
}

/** Every block empty, each with the reason the server would give. */
export function emptyMetrics(): Metrics {
	return metrics({
		site_health: { score: null, previous: null, history: [], reason: "Crawl the site to get a health score." },
		ai_visibility: {
			percent: null,
			mentions: null,
			citations: null,
			answers: 0,
			last_run_at: null,
			engines: [],
			reason: "Run an AI visibility check to see this.",
		},
		visibility: { percent: null, in_top_10: null, keywords: 0, reason: "Add target keywords to see this." },
		organic: {
			clicks: null,
			impressions: null,
			keywords: null,
			avg_position: null,
			clicks_previous: null,
			keywords_previous: null,
			daily: [],
			source: "search_console",
			reason: "Connect Google Search Console to see organic traffic.",
		},
		backlinks: {
			total: null,
			linked_pages: null,
			top_pages: [],
			source: "bing",
			synced_at: null,
			reason: "Connect Bing Webmaster Tools to see backlinks.",
		},
	});
}

export function keyword(over: Partial<Keyword> = {}): Keyword {
	return {
		id: "k1",
		keyword: "road maps",
		target_url: null,
		landing_url: "https://example.com/maps",
		landing_source: "best_match",
		position: null,
		clicks: null,
		impressions: null,
		...over,
	};
}

export function integrations(over: Partial<Integrations> = {}): Integrations {
	return {
		secret_key_set: true,
		google: { configured: true },
		engines: [
			{ engine: "claude", configured: true, model: "claude-sonnet-5-5" },
			{ engine: "chatgpt", configured: false, model: "gpt-5" },
			{ engine: "perplexity", configured: false, model: "sonar" },
			{ engine: "gemini", configured: true, model: "gemini-3-pro" },
		],
		...over,
	};
}

export function aiRun(over: Partial<AiRun> = {}): AiRun {
	return {
		id: "r1",
		status: "completed",
		trigger: "manual",
		engines: ["claude", "gemini"],
		answers_total: 4,
		answers_done: 4,
		error: null,
		started_at: "2026-11-13T10:00:00Z",
		finished_at: "2026-11-13T10:02:00Z",
		created_at: "2026-11-13T09:59:00Z",
		...over,
	};
}

export function aiAnswer(over: Partial<AiAnswer> = {}): AiAnswer {
	return {
		id: "a1",
		prompt_id: "q1",
		prompt: "What is the best map maker?",
		engine: "claude",
		model: "claude-sonnet-5-5",
		mentioned: true,
		cited: false,
		citation_rank: null,
		cited_domains: [],
		competitor_mentions: [],
		error: null,
		...over,
	};
}

export function aiAnswerDetail(over: Partial<AiAnswerDetail> = {}): AiAnswerDetail {
	return {
		...aiAnswer(),
		answer_text: "Example makes good maps.\nSee the site.",
		citations: [{ url: "https://example.com/maps", title: "Example maps", domain: "example.com" }],
		notes: [],
		...over,
	};
}

export function checkRow(over: Partial<CheckRow> = {}): CheckRow {
	return {
		check_id: "title_missing",
		title: "Every page has a title",
		category: "technical",
		status: "passed",
		open: 0,
		reason: null,
		...over,
	};
}
