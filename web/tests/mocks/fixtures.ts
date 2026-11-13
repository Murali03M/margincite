/** Builders for the API's response shapes. Each takes overrides. */
import type {
	Crawl,
	Finding,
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
