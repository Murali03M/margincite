import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useSites, useSummary } from "../api/hooks";
import type { Site } from "../api/types";
import { ButtonLink } from "../ui/Button";
import { Empty, ErrorState, Loading } from "../ui/States";
import { Table, type Column } from "../ui/Table";
import { crawlWord } from "./crawlText";

/** A cell that reads the site's summary. Every cell of a row shares one request. */
function SummaryCell({ siteId, show }: { siteId: string; show: (summary: NonNullable<ReturnType<typeof useSummary>["data"]>) => string }) {
	const summary = useSummary(siteId);
	if (summary.isPending) return <span className="text-ink-soft">…</span>;
	if (summary.isError) return <span className="text-ink-soft">Not loaded</span>;
	return <>{show(summary.data)}</>;
}

const columns: Column<Site>[] = [
	{
		header: "Site",
		cell: (site) => (
			<Link to={`/sites/${site.id}`} className="font-semibold text-course-deep break-all">
				{site.host}
			</Link>
		),
	},
	{
		header: "Score",
		cell: (site) => (
			<SummaryCell siteId={site.id} show={(s) => (s.score === null ? "No score yet" : `${s.score} / 100`)} />
		),
	},
	{
		header: "Open suggestions",
		numeric: true,
		cell: (site) => <SummaryCell siteId={site.id} show={(s) => String(s.counts.open)} />,
	},
	{
		header: "Last crawl",
		cell: (site) => <SummaryCell siteId={site.id} show={(s) => crawlWord(s.latest_crawl)} />,
	},
];

/** The home screen: every site as a ruled row. */
export function SitesPage() {
	const sites = useSites();

	if (sites.isPending) return <Loading label="Loading your sites…" />;
	if (sites.isError) return <ErrorState message={errorMessage(sites.error)} onRetry={() => void sites.refetch()} />;

	if (sites.data.length === 0) {
		return (
			<Empty
				title="Add your first site"
				action={<ButtonLink to="/sites/new">Add a site</ButtonLink>}
			>
				Margincite reads your site, then lists what to fix, in order. Add the address of your website to start
				the first crawl.
			</Empty>
		);
	}

	return (
		<div className="grid gap-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<h1>Your sites</h1>
				<ButtonLink to="/sites/new">Add a site</ButtonLink>
			</div>
			<Table caption="Your sites" columns={columns} rows={sites.data} rowKey={(site) => site.id} />
		</div>
	);
}
