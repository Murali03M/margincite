import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, query } from "./client";
import type {
	Crawl,
	CreatedSite,
	Finding,
	ItemStatus,
	Me,
	Meta,
	PageDetail,
	PageSummary,
	Site,
	SiteSummary,
	SuggestionDetail,
	SuggestionOut,
} from "./types";

/** Query keys in one place, so screens can refresh each other's data. */
export const keys = {
	me: ["me"] as const,
	sites: ["sites"] as const,
	site: (id: string) => ["site", id] as const,
	summary: (id: string) => ["summary", id] as const,
	crawl: (id: string) => ["crawl", id] as const,
	suggestions: (siteId: string) => ["suggestions", siteId] as const,
	suggestion: (id: string) => ["suggestion", id] as const,
	pages: (crawlId: string) => ["pages", crawlId] as const,
	page: (id: string) => ["page", id] as const,
	findings: (pageId: string) => ["findings", pageId] as const,
};

/** A page of a list, with the server's paging figures. */
export type Paged<T> = { items: T[]; meta: Meta };

const EMPTY_META: Meta = { total: 0, page: 1, limit: 20 };

async function fetchPaged<T>(path: string): Promise<Paged<T>> {
	const { data, meta } = await api<T[]>(path);
	return { items: data, meta: meta ?? { ...EMPTY_META, total: data.length } };
}

/** How often a running crawl is asked for its progress. */
export const CRAWL_POLL_MS = 2000;

export const isCrawlActive = (crawl: Crawl | undefined): boolean =>
	crawl?.status === "queued" || crawl?.status === "running";

export async function fetchSites(): Promise<Site[]> {
	return (await api<Site[]>("/sites")).data;
}

/** The signed-in person. */
export function useMe() {
	return useQuery({ queryKey: keys.me, queryFn: async () => (await api<Me>("/me")).data });
}

export function useSites() {
	return useQuery({ queryKey: keys.sites, queryFn: fetchSites });
}

export function useSite(id: string) {
	return useQuery({ queryKey: keys.site(id), queryFn: async () => (await api<Site>(`/sites/${id}`)).data });
}

/** Score, counts, top suggestions and crawl facts for one site. */
export function useSummary(id: string) {
	return useQuery({
		queryKey: keys.summary(id),
		queryFn: async () => (await api<SiteSummary>(`/sites/${id}/summary`)).data,
	});
}

/**
 * One crawl. While it is queued or running it is asked again every two seconds, and it stops when it ends.
 * Pass `poll: false` to only read what another component already fetches.
 */
export function useCrawl(id: string | null | undefined, { poll = true }: { poll?: boolean } = {}) {
	return useQuery({
		queryKey: keys.crawl(id ?? ""),
		queryFn: async () => (await api<Crawl>(`/crawls/${id}`)).data,
		enabled: Boolean(id),
		refetchInterval: poll ? (query) => (isCrawlActive(query.state.data) ? CRAWL_POLL_MS : false) : false,
	});
}

export function useCreateSite() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (input: { url: string; name?: string }) =>
			(await api<CreatedSite>("/sites", { method: "POST", body: input })).data,
		onSuccess: () => client.invalidateQueries({ queryKey: keys.sites }),
	});
}

/** "Crawl again". Rejects with the server's own 409 and 429 messages. */
export function useStartCrawl(siteId: string) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async () => (await api<Crawl>(`/sites/${siteId}/crawls`, { method: "POST" })).data,
		onSuccess: () => client.invalidateQueries({ queryKey: keys.summary(siteId) }),
	});
}

export type SuggestionFilters = { status: string; category: string; page: number };

/** The ranked suggestions of a site, filtered and paged by the server. */
export function useSuggestions(siteId: string, { status, category, page }: SuggestionFilters) {
	return useQuery({
		queryKey: [...keys.suggestions(siteId), status, category, page],
		queryFn: () =>
			fetchPaged<SuggestionOut>(`/sites/${siteId}/suggestions${query({ status, category, page })}`),
	});
}

/** Items per request on the suggestion screen. */
export const ITEM_LIMIT = 100;

export function useSuggestion(id: string, page: number) {
	return useQuery({
		queryKey: [...keys.suggestion(id), page],
		queryFn: async () => {
			const { data, meta } = await api<SuggestionDetail>(`/suggestions/${id}${query({ page, limit: ITEM_LIMIT })}`);
			return { detail: data, meta: meta ?? { ...EMPTY_META, limit: ITEM_LIMIT, total: data.items.length } };
		},
	});
}

export type StatusChange = { status: ItemStatus; targets?: string[] };

type Cached = { detail: SuggestionDetail; meta: Meta };

/** The detail with `change` applied: the matching items and the three counts move together. */
export function applyChange(detail: SuggestionDetail, change: StatusChange): SuggestionDetail {
	const hit = (target: string) => !change.targets || change.targets.includes(target);
	const moved = detail.items.filter((item) => hit(item.target) && item.status !== change.status);
	const count = (status: ItemStatus) => moved.filter((item) => item.status === status).length;
	const s = detail.suggestion;
	const gained = moved.length;
	return {
		...detail,
		items: detail.items.map((item) => (hit(item.target) ? { ...item, status: change.status } : item)),
		suggestion: {
			...s,
			open: s.open - count("open") + (change.status === "open" ? gained : 0),
			done: s.done - count("done") + (change.status === "done" ? gained : 0),
			dismissed: s.dismissed - count("dismissed") + (change.status === "dismissed" ? gained : 0),
		},
	};
}

/**
 * Done, Dismiss and Reopen. The screen changes at once; if the server refuses, the previous
 * data is put back and the mutation's error carries the server's message.
 */
export function useChangeStatus(id: string) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (change: StatusChange) =>
			(await api<{ changed: number }>(`/suggestions/${id}`, { method: "PATCH", body: change })).data,
		onMutate: async (change) => {
			await client.cancelQueries({ queryKey: keys.suggestion(id) });
			const before = client.getQueriesData<Cached>({ queryKey: keys.suggestion(id) });
			for (const [key, cached] of before) {
				if (cached) client.setQueryData<Cached>(key, { ...cached, detail: applyChange(cached.detail, change) });
			}
			return { before };
		},
		onError: (_error, _change, context) => {
			for (const [key, cached] of context?.before ?? []) client.setQueryData(key, cached);
		},
		onSettled: () => {
			void client.invalidateQueries({ queryKey: keys.suggestion(id) });
			void client.invalidateQueries({ queryKey: ["suggestions"] });
			void client.invalidateQueries({ queryKey: ["summary"] });
		},
	});
}

/** The pages of one crawl. Pass null to wait until the crawl is known. */
export function usePages(crawlId: string | null, page: number) {
	return useQuery({
		queryKey: [...keys.pages(crawlId ?? ""), page],
		queryFn: () => fetchPaged<PageSummary>(`/crawls/${crawlId}/pages${query({ page })}`),
		enabled: Boolean(crawlId),
	});
}

export function usePage(id: string) {
	return useQuery({ queryKey: keys.page(id), queryFn: async () => (await api<PageDetail>(`/pages/${id}`)).data });
}

export function usePageFindings(id: string) {
	return useQuery({
		queryKey: keys.findings(id),
		queryFn: async () => (await api<Finding[]>(`/pages/${id}/findings`)).data,
	});
}

/** Every suggestion of a site, to link a finding to its suggestion. Waits for a site id. */
export function useAllSuggestions(siteId: string | null | undefined) {
	return useQuery({
		queryKey: [...keys.suggestions(siteId ?? ""), "all"],
		queryFn: async () => (await api<SuggestionOut[]>(`/sites/${siteId}/suggestions?status=all&limit=100`)).data,
		enabled: Boolean(siteId),
	});
}

export function useDeleteSite(id: string) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async () => (await api<{ deleted: boolean }>(`/sites/${id}`, { method: "DELETE" })).data,
		onSuccess: () => {
			client.removeQueries({ queryKey: keys.site(id) });
			return client.invalidateQueries({ queryKey: keys.sites });
		},
	});
}
