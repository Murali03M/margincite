/** Response shapes, copied from backend/API.md. Times are RFC 3339 strings. */

export type Meta = { total: number; page: number; limit: number };

export type Me = { user_id: string; workspace_id: string; email: string };

export type Site = {
	id: string;
	root_url: string;
	host: string;
	path_prefix: string;
	display_name: string;
	page_cap: number;
};
export type CreatedSite = Site & { first_crawl_id: string };

export type CrawlStatus = "queued" | "running" | "completed" | "failed";
export type StopReason = "finished" | "page_cap" | "robots_blocked" | "site_unreachable" | "time_limit";

export type Crawl = {
	id: string;
	site_id: string;
	status: CrawlStatus;
	trigger: "manual" | "scheduled" | "first";
	stop_reason: StopReason | null;
	robots_txt_found: boolean;
	sitemap_found: boolean;
	llms_txt_found: boolean;
	pages_crawled: number;
	pages_failed: number;
	error: string | null;
	score: number | null;
	html_pages: number;
};

export type PageSummary = {
	id: string;
	crawl_id: string;
	url: string;
	depth: number;
	in_sitemap: boolean;
	status_code: number | null;
	content_type: string | null;
	fetch_error: string | null;
	needed_javascript: boolean;
};

export type PageFacts = {
	title: string | null;
	meta_description: string | null;
	h1s: string[];
	headings: { level: number; text: string }[];
	canonical: string | null;
	robots_meta: string | null;
	has_viewport: boolean;
	word_count: number;
	structured_data: unknown[];
	structured_data_errors: unknown;
	links: { url: string; text: string; nofollow: boolean }[];
	images: { src: string; alt: string | null }[];
	has_scripts: boolean;
	published: string | null;
	modified: string | null;
	author: string | null;
};

export type PageDetail = PageSummary & {
	response_ms: number | null;
	bytes: number | null;
	is_https: boolean;
	x_robots_tag: string | null;
	text: string | null;
	facts: PageFacts | null;
};

export type Finding = {
	check_id: string;
	category: Category;
	severity: number;
	title: string;
	evidence: unknown;
};

export type Category = "technical" | "ai_readiness" | "content";
export type ItemStatus = "open" | "done" | "dismissed";

export type SuggestionOut = {
	id: string;
	check_id: string;
	category: Category;
	severity: number;
	effort: number;
	title: string;
	open: number;
	done: number;
	dismissed: number;
	priority: number;
};

export type SiteSummary = {
	site: Site;
	latest_crawl: Crawl | null;
	score: number | null;
	counts: { open: number; done: number; dismissed: number };
	by_category: { category: Category; open: number }[];
	top: SuggestionOut[];
	info: {
		pages_crawled: number;
		html_pages: number;
		sitemap_found: boolean;
		llms_txt_found: boolean;
		reach_basis: "pages";
	};
};

export type SuggestionItem = {
	target: string;
	target_kind: "page" | "site";
	status: ItemStatus;
	evidence: Record<string, unknown>;
	first_seen: string;
	last_seen: string;
	resolved_at: string | null;
};

export type SuggestionDetail = {
	suggestion: SuggestionOut;
	why: string;
	fix: string;
	items: SuggestionItem[];
};
