import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Crawl, CreatedSite, Me, Site, SiteSummary } from "./types";

/** Query keys in one place, so screens can refresh each other's data. */
export const keys = {
	me: ["me"] as const,
	sites: ["sites"] as const,
	site: (id: string) => ["site", id] as const,
	summary: (id: string) => ["summary", id] as const,
	crawl: (id: string) => ["crawl", id] as const,
};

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
