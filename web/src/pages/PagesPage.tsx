import { Link, useParams, useSearchParams } from "react-router-dom";
import { errorMessage } from "../api/client";
import { usePages, useSummary } from "../api/hooks";
import type { PageSummary } from "../api/types";
import { Pager } from "../ui/Pager";
import { Empty, ErrorState, Loading } from "../ui/States";
import { Table, type Column } from "../ui/Table";

function statusText(page: PageSummary): string {
	if (page.status_code !== null) return String(page.status_code);
	return page.fetch_error ? `Not read: ${page.fetch_error}` : "Not read";
}

const columns: Column<PageSummary>[] = [
	{
		header: "Address",
		cell: (page) => (
			<Link to={`/pages/${page.id}`} className="break-all font-semibold text-course-deep">
				{page.url}
			</Link>
		),
	},
	{ header: "Status", cell: statusText },
	{ header: "Depth", numeric: true, cell: (page) => String(page.depth) },
	{ header: "In sitemap", cell: (page) => (page.in_sitemap ? "Yes" : "No") },
	{ header: "Needed JavaScript", cell: (page) => (page.needed_javascript ? "Yes" : "No") },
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
			<h2>Pages</h2>
			<Table caption="Pages from the latest crawl" columns={columns} rows={pages.data.items} rowKey={(row) => row.id} />
			<Pager meta={pages.data.meta} onPage={(next) => setParams(next > 1 ? { page: String(next) } : {})} />
		</div>
	);
}
