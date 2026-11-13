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

	return (
		<div role="status" className="grid gap-1 border-y-2 border-ink py-4">
			{data.status === "queued" && <p className="font-semibold">Waiting to start.</p>}
			{data.status === "running" && (
				<p className="font-semibold">{pagesText(data.pages_crawled)} crawled so far.</p>
			)}
			{ended && (
				<>
					<p className="font-semibold">{endedSentence(data)}</p>
					<p>{pagesText(data.pages_crawled)} crawled.</p>
					{data.error && <p className="text-ink-soft">{data.error}</p>}
				</>
			)}
		</div>
	);
}
