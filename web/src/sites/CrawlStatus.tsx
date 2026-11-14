import { useEffect, useRef } from "react";
import { errorMessage } from "../api/client";
import { isCrawlActive, useCrawl } from "../api/hooks";
import { ErrorState, Loading } from "../ui/States";
import { endedSentence, pagesText } from "./crawlText";

type Props = {
	crawlId: string;
	/** Called once, when the crawl ends, so the screen can refresh its numbers. */
	onEnded?: () => void;
};

/** Progress of one crawl: polls while it runs, then says in one sentence how it ended. */
export function CrawlStatus({ crawlId, onEnded }: Props) {
	const crawl = useCrawl(crawlId);
	const data = crawl.data;
	const ended = Boolean(data) && !isCrawlActive(data);
	const told = useRef(false);

	useEffect(() => {
		if (ended && !told.current) {
			told.current = true;
			onEnded?.();
		}
	}, [ended, onEnded]);

	if (crawl.isPending) return <Loading label="Loading the crawl…" />;
	if (crawl.isError) return <ErrorState message={errorMessage(crawl.error)} onRetry={() => void crawl.refetch()} />;
	if (!data) return null;

	const isRunning = data.status === "running" || data.status === "queued";

	return (
		<div
			role="status"
			className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
				isRunning
					? "border border-indigo-100 bg-indigo-50/60 text-indigo-900"
					: data.error
					? "border border-rose-200 bg-rose-50/60 text-rose-900"
					: "border border-emerald-100 bg-emerald-50/60 text-emerald-900"
			}`}
		>
			{isRunning ? (
				<svg className="h-5 w-5 animate-spin text-indigo-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" aria-hidden>
					<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
					<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
				</svg>
			) : (
				<svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden>
					<path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clipRule="evenodd" />
				</svg>
			)}
			<div className="grid gap-1">
				{data.status === "queued" && <p className="font-semibold">Waiting to start.</p>}
				{data.status === "running" && (
					<p className="font-semibold">{pagesText(data.pages_crawled)} crawled so far.</p>
				)}
				{ended && (
					<>
						<p className="font-semibold">{endedSentence(data)}</p>
						<p className="text-xs text-slate-600">{pagesText(data.pages_crawled)} crawled.</p>
						{data.error && <p className="text-xs text-rose-600 mt-1">{data.error}</p>}
					</>
				)}
			</div>
		</div>
	);
}
