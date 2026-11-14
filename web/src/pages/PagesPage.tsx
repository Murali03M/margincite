import { Link, useParams, useSearchParams } from "react-router-dom";
import { errorMessage } from "../api/client";
import { usePages, useSummary } from "../api/hooks";
import type { PageSummary } from "../api/types";
import { Pager } from "../ui/Pager";
import { Empty, ErrorState, Loading } from "../ui/States";
import { Table, type Column } from "../ui/Table";

function statusBadge(page: PageSummary) {
	if (page.status_code !== null) {
		const is2xx = page.status_code >= 200 && page.status_code < 300;
		const is3xx = page.status_code >= 300 && page.status_code < 400;
		const is4xx = page.status_code >= 400 && page.status_code < 500;
		const color = is2xx
			? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
			: is3xx
			? "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20"
			: is4xx
			? "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20"
			: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20";
		return (
			<span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${color}`}>
				{page.status_code}
			</span>
		);
	}
	return (
		<span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/20">
			{page.fetch_error ? `Not read: ${page.fetch_error}` : "Not read"}
		</span>
	);
}

const columns: Column<PageSummary>[] = [
	{
		header: "Address",
		cell: (page) => (
			<Link to={`/pages/${page.id}`} className="break-all font-semibold text-slate-900 hover:text-indigo-600 transition-colors">
				{page.url}
			</Link>
		),
	},
	{ header: "Status", cell: statusBadge },
	{
		header: "Depth",
		numeric: true,
		cell: (page) => <span className="font-mono text-xs text-slate-600">{page.depth}</span>,
	},
	{
		header: "In sitemap",
		cell: (page) => (
			<span className={`text-xs font-medium ${page.in_sitemap ? "text-emerald-700" : "text-slate-400"}`}>
				{page.in_sitemap ? "Yes" : "No"}
			</span>
		),
	},
	{
		header: "Needed JavaScript",
		cell: (page) => (
			<span className={`text-xs font-medium ${page.needed_javascript ? "text-amber-700" : "text-slate-400"}`}>
				{page.needed_javascript ? "Yes" : "No"}
			</span>
		),
	},
];

const NO_PAGES = (
	<Empty title="No pages yet">
		No pages were read. Crawl the site from the Overview tab, then look here for every page Margincite read.
	</Empty>
);

/** The pages of the site's latest crawl, as a paged table. */
export function PagesPage() {
	const { id = "" } = useParams();
	const [params, setParams] = useSearchParams();
	const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
	const summary = useSummary(id);
	const crawlId = summary.data?.latest_crawl?.id ?? null;
	const pages = usePages(crawlId, page);

	if (summary.isPending) return <Loading label="Loading the pages…" />;
	if (summary.isError) return <ErrorState message={errorMessage(summary.error)} onRetry={() => void summary.refetch()} />;
	if (!crawlId) return NO_PAGES;
	if (pages.isPending) return <Loading label="Loading the pages…" />;
	if (pages.isError) return <ErrorState message={errorMessage(pages.error)} onRetry={() => void pages.refetch()} />;
	if (pages.data.items.length === 0) return NO_PAGES;

	return (
		<div className="grid gap-6">
			<div className="flex flex-col gap-1">
				<h2 className="text-xl font-bold text-slate-900">Pages</h2>
				<p className="text-xs text-slate-500">Every URL indexed in the latest crawl with status and render requirements</p>
			</div>
			<div className="grid gap-4">
				<Table caption="Pages from the latest crawl" columns={columns} rows={pages.data.items} rowKey={(row) => row.id} />
				<Pager meta={pages.data.meta} onPage={(next) => setParams(next > 1 ? { page: String(next) } : {})} />
			</div>
		</div>
	);
}
