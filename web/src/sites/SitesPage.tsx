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
	if (summary.isPending) return <span className="text-slate-400">…</span>;
	if (summary.isError) return <span className="text-slate-400">Not loaded</span>;
	return <>{show(summary.data)}</>;
}

const columns: Column<Site>[] = [
	{
		header: "Site",
		cell: (site) => (
			<div className="flex items-center gap-2.5">
				<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/50">
					<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
						<path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM9.555 3.036A6.5 6.5 0 0 0 3.036 9.555 2.001 2.001 0 0 0 4.5 11h.878a1.5 1.5 0 0 1 1.06.44l.804.804a1 1 0 0 0 .708.293h.308a2 2 0 0 1 1.838 1.218 2 2 0 0 0 1.942 1.245H12a2 2 0 0 0 2-2v-.414a2 2 0 0 0-.586-1.414l-.707-.707a2 2 0 0 1-.586-1.414V8a2 2 0 0 0-2-2h-.414a2 2 0 0 0-1.414.586l-.707.707A1.5 1.5 0 0 1 7.32 8H7a1 1 0 0 1-1-1v-.293a1 1 0 0 1 .293-.707l.804-.804a1.5 1.5 0 0 0 .44-1.06V4a2 2 0 0 0-1.245-1.854 2 2 0 0 1-.737-1.11Z" clipRule="evenodd" />
					</svg>
				</div>
				<Link to={`/sites/${site.id}`} className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors break-all">
					{site.host}
				</Link>
			</div>
		),
	},
	{
		header: "Score",
		cell: (site) => (
			<span className="font-semibold text-slate-800">
				<SummaryCell siteId={site.id} show={(s) => (s.score === null ? "No score yet" : `${s.score} / 100`)} />
			</span>
		),
	},
	{
		header: "Open suggestions",
		numeric: true,
		cell: (site) => (
			<span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
				<SummaryCell siteId={site.id} show={(s) => String(s.counts.open)} />
			</span>
		),
	},
	{
		header: "Last crawl",
		cell: (site) => (
			<span className="text-xs text-slate-600">
				<SummaryCell siteId={site.id} show={(s) => crawlWord(s.latest_crawl)} />
			</span>
		),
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
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-bold tracking-tight text-slate-900">Your sites</h1>
					<p className="text-xs text-slate-500 mt-1">Websites monitored for classic SEO and AI answer engine (GEO) readiness</p>
				</div>
				<ButtonLink to="/sites/new">
					<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
						<path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
					</svg>
					Add a site
				</ButtonLink>
			</div>
			<Table caption="Your sites" columns={columns} rows={sites.data} rowKey={(site) => site.id} />
		</div>
	);
}
