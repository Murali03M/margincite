import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../api/client";
import { isCrawlActive, keys, useCrawl, useStartCrawl, useSummary } from "../api/hooks";
import type { SiteSummary } from "../api/types";
import { Button } from "../ui/Button";
import { categoryLabel, effortLabel, severityLabel } from "../ui/labels";
import { ErrorState, Loading } from "../ui/States";
import { StatusTag } from "../ui/StatusTag";
import { Table, type Column } from "../ui/Table";
import { CrawlStatus } from "./CrawlStatus";
import { endedSentence } from "./crawlText";

const SCORE_EXPLANATION = "100 minus the share of pages affected by each open check, weighted by how serious it is.";

function ScoreBlock({ summary, crawling }: { summary: SiteSummary; crawling: boolean }) {
	const { score, latest_crawl: latest } = summary;
	if (score !== null) {
		return (
			<div className="grid gap-2">
				<p className="flex items-baseline gap-3">
					<span className="font-[family-name:var(--font-display)] text-[7rem] leading-[0.85] text-course">
						{score}
					</span>
					<span className="text-xl text-ink-soft">out of 100</span>
				</p>
				<p className="max-w-[24rem] text-ink-soft">{SCORE_EXPLANATION}</p>
			</div>
		);
	}
	if (!latest) {
		return <p className="font-semibold">No score yet. Start a crawl to get one.</p>;
	}
	if (crawling || isCrawlActive(latest)) {
		return <p className="font-semibold">No score yet. It appears when the crawl finishes.</p>;
	}
	return (
		<div className="grid gap-2">
			<p className="text-2xl font-semibold">No score: no pages could be read.</p>
			<p>{endedSentence(latest)}</p>
			{latest.error && <p className="text-ink-soft">{latest.error}</p>}
		</div>
	);
}

function CrawlAgain({ siteId, busyWithCrawl, onStarted }: { siteId: string; busyWithCrawl: boolean; onStarted: (id: string) => void }) {
	const start = useStartCrawl(siteId);
	const [message, setMessage] = useState<string | null>(null);

	async function run() {
		setMessage(null);
		try {
			onStarted((await start.mutateAsync()).id);
		} catch (error) {
			setMessage(errorMessage(error));
		}
	}

	return (
		<div className="grid justify-items-start gap-3">
			<Button onClick={() => void run()} busy={start.isPending} disabled={busyWithCrawl}>
				{start.isPending ? "Starting…" : "Crawl again"}
			</Button>
			{message && (
				<p role="alert" className="notice">
					{message}
				</p>
			)}
		</div>
	);
}

function Facts({ info }: { info: SiteSummary["info"] }) {
	const found = (yes: boolean) => (yes ? "Found" : "Not found");
	return (
		<ul aria-label="Crawl facts" className="border-t-2 border-ink">
			<Fact label="Pages crawled" value={String(info.pages_crawled)} />
			<Fact label="Sitemap" value={found(info.sitemap_found)} />
			<Fact
				label="llms.txt"
				value={found(info.llms_txt_found)}
				note="For information only. Margincite does not count this as a problem."
			/>
		</ul>
	);
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
	return (
		<li className="border-b-2 border-ink">
			<div className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[10.5rem_1fr]">
				<span className="label text-course-deep">{label}</span>
				<span className="font-semibold">{value}</span>
				{note && <p className="text-ink-soft sm:col-start-2">{note}</p>}
			</div>
		</li>
	);
}

function Counts({ counts }: { counts: SiteSummary["counts"] }) {
	const rows = [
		["Open", counts.open],
		["Done", counts.done],
		["Dismissed", counts.dismissed],
	] as const;
	return (
		<ul aria-label="Suggestion counts" className="grid grid-cols-3 gap-4">
			{rows.map(([label, count]) => (
				<li key={label} className="border-t-2 border-ink pt-2">
					<div className="flex flex-col">
						<span className="label text-course-deep">{label}</span>
						<span className="text-3xl font-semibold">{count}</span>
					</div>
				</li>
			))}
		</ul>
	);
}

const categoryColumns: Column<SiteSummary["by_category"][number]>[] = [
	{ header: "Category", cell: (row) => categoryLabel(row.category) },
	{ header: "Open", numeric: true, cell: (row) => String(row.open) },
];

function TopSuggestions({ siteId, summary }: { siteId: string; summary: SiteSummary }) {
	if (summary.top.length === 0) {
		return (
			<p>
				{summary.score === null
					? "Suggestions appear once a crawl has read some pages."
					: "Nothing is open right now. Crawl again after you change the site to check it."}
			</p>
		);
	}
	return (
		<ol aria-label="Top suggestions" className="border-t-2 border-ink">
			{summary.top.map((item) => (
				<li key={item.id} className="border-b-2 border-ink py-3">
					<Link to={`/sites/${siteId}/suggestions/${item.id}`} className="font-semibold text-course-deep">
						{item.title}
					</Link>
					<p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
						<StatusTag tone={item.severity >= 3 ? "ink" : "line"}>{severityLabel(item.severity)}</StatusTag>
						<span>{effortLabel(item.effort)}</span>
						<span>{item.open} open</span>
					</p>
				</li>
			))}
		</ol>
	);
}

/** The overview tab: score, counts, the top five suggestions, crawl facts and Crawl again. */
export function SiteOverview() {
	const { id = "" } = useParams();
	const client = useQueryClient();
	const summary = useSummary(id);
	const [startedId, setStartedId] = useState<string | null>(null);

	const latest = summary.data?.latest_crawl ?? null;
	const shownId = startedId ?? (latest && isCrawlActive(latest) ? latest.id : null);
	const shown = useCrawl(shownId, { poll: false });
	const crawling = shownId !== null && !shown.isError && (shown.data ? isCrawlActive(shown.data) : true);

	const refresh = useCallback(() => void client.invalidateQueries({ queryKey: keys.summary(id) }), [client, id]);

	if (summary.isPending) return <Loading label="Loading the overview…" />;
	if (summary.isError) return <ErrorState message={errorMessage(summary.error)} onRetry={() => void summary.refetch()} />;
	const data = summary.data;

	return (
		<div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
			<div className="grid content-start gap-6">
				<ScoreBlock summary={data} crawling={crawling} />
				<CrawlAgain siteId={id} busyWithCrawl={crawling} onStarted={setStartedId} />
				{shownId && <CrawlStatus crawlId={shownId} onEnded={refresh} />}
				<section className="grid gap-3">
					<h2>Crawl facts</h2>
					<Facts info={data.info} />
				</section>
			</div>
			<div className="grid content-start gap-8">
				<section className="grid gap-3">
					<h2>Suggestions</h2>
					<Counts counts={data.counts} />
				</section>
				<section className="grid gap-3">
					<h2>Open by category</h2>
					<Table
						caption="Open suggestions by category"
						columns={categoryColumns}
						rows={data.by_category}
						rowKey={(row) => row.category}
					/>
				</section>
				<section className="grid gap-3">
					<h2>Fix these first</h2>
					<TopSuggestions siteId={id} summary={data} />
				</section>
			</div>
		</div>
	);
}
