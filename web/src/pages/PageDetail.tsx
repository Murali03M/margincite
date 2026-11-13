import { Link, useParams } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";
import { useCrawl, usePage } from "../api/hooks";
import { NotFound } from "../ui/NotFound";
import { ErrorState, Loading } from "../ui/States";
import { PageFacts } from "./PageFacts";
import { PageFindings } from "./PageFindings";

function BackLink({ siteId, settled }: { siteId: string | null; settled: boolean }) {
	if (siteId) {
		return (
			<Link to={`/sites/${siteId}/pages`} className="font-semibold text-course-deep">
				← Back to pages
			</Link>
		);
	}
	if (!settled) return null;
	return (
		<Link to="/" className="font-semibold text-course-deep">
			← Back to your sites
		</Link>
	);
}

/** One crawled page: its facts, the findings against it, and the text that was read from it. */
export function PageDetail() {
	const { id = "" } = useParams();
	const page = usePage(id);
	const crawl = useCrawl(page.data?.crawl_id, { poll: false });

	if (page.isPending) return <Loading label="Loading the page…" />;
	if (page.isError) {
		if (page.error instanceof ApiError && page.error.status === 404) return <NotFound what="page" />;
		return <ErrorState message={errorMessage(page.error)} onRetry={() => void page.refetch()} />;
	}
	const data = page.data;
	const siteId = crawl.data?.site_id ?? null;

	return (
		<div className="grid gap-8">
			<BackLink siteId={siteId} settled={!crawl.isPending} />
			<h1 className="break-words">{data.facts?.title || "Untitled page"}</h1>
			<section className="grid gap-3">
				<h2>Facts</h2>
				<PageFacts page={data} />
				{!data.facts && <p>No details were read from this page.</p>}
			</section>
			<section className="grid gap-3">
				<h2>Findings</h2>
				<PageFindings pageId={id} siteId={siteId} />
			</section>
			<section className="grid gap-3">
				<h2>Text read from this page</h2>
				{data.text ? (
					<div
						role="region"
						aria-label="Text read from this page"
						tabIndex={0}
						className="max-h-96 overflow-auto whitespace-pre-wrap break-words border-2 border-ink p-4"
					>
						{data.text}
					</div>
				) : (
					<p>No text was stored for this page.</p>
				)}
			</section>
		</div>
	);
}
