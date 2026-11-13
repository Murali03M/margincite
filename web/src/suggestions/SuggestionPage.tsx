import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";
import { useChangeStatus, useSuggestion } from "../api/hooks";
import type { ItemStatus, SuggestionDetail } from "../api/types";
import { Button } from "../ui/Button";
import { categoryLabel, effortLabel, severityLabel } from "../ui/labels";
import { NotFound } from "../ui/NotFound";
import { Pager } from "../ui/Pager";
import { Empty, ErrorState, Loading } from "../ui/States";
import { StatusTag } from "../ui/StatusTag";
import { ItemsTable } from "./ItemsTable";

const SITE_ID = /^[A-Za-z0-9_-]+$/;

/** Back to the site's suggestions when the address names the site, otherwise to the sites list. */
function BackLink({ siteId }: { siteId: string | null }) {
	return (
		<Link to={siteId ? `/sites/${siteId}/suggestions` : "/"} className="font-semibold text-course-deep">
			{siteId ? "← Back to suggestions" : "← Back to your sites"}
		</Link>
	);
}

function Counts({ detail }: { detail: SuggestionDetail }) {
	const { open, done, dismissed } = detail.suggestion;
	return (
		<p className="flex flex-wrap items-center gap-x-4 gap-y-2">
			<StatusTag tone={detail.suggestion.severity >= 3 ? "ink" : "line"}>{severityLabel(detail.suggestion.severity)}</StatusTag>
			<span>{categoryLabel(detail.suggestion.category)}</span>
			<span>{effortLabel(detail.suggestion.effort)}</span>
			<span>
				{open} open, {done} done, {dismissed} dismissed
			</span>
		</p>
	);
}

type WholeProps = { count: number; onChange: (status: ItemStatus) => void };

/** Done, Dismiss and Reopen for every item at once. Dismissing everything asks first. */
function WholeSuggestion({ count, onChange }: WholeProps) {
	const [asking, setAsking] = useState(false);
	if (asking) {
		return (
			<div role="group" aria-label="Confirm dismissing all" className="grid justify-items-start gap-3 border-2 border-ink p-4">
				<p className="font-semibold">Dismiss all {count} items? They stay dismissed on later crawls.</p>
				<div className="flex flex-wrap gap-3">
					<Button
						onClick={() => {
							setAsking(false);
							onChange("dismissed");
						}}
					>
						Yes, dismiss all
					</Button>
					<Button variant="line" onClick={() => setAsking(false)}>
						Keep them
					</Button>
				</div>
			</div>
		);
	}
	return (
		<div className="flex flex-wrap gap-3">
			<Button onClick={() => onChange("done")}>Mark all done</Button>
			<Button variant="line" onClick={() => setAsking(true)}>
				Dismiss all
			</Button>
			<Button variant="line" onClick={() => onChange("open")}>
				Reopen all
			</Button>
		</div>
	);
}

/** One suggestion: why it matters, how to fix it, and each affected item. */
export function SuggestionPage() {
	const { id = "" } = useParams();
	const [params, setParams] = useSearchParams();
	const siteParam = params.get("site");
	const siteId = siteParam && SITE_ID.test(siteParam) ? siteParam : null;
	const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
	const result = useSuggestion(id, page);
	const change = useChangeStatus(id);

	if (result.isPending) return <Loading label="Loading the suggestion…" />;
	if (result.isError) {
		if (result.error instanceof ApiError && result.error.status === 404) return <NotFound what="suggestion" />;
		return <ErrorState message={errorMessage(result.error)} onRetry={() => void result.refetch()} />;
	}
	const { detail, meta } = result.data;

	function goToPage(next: number) {
		const search = new URLSearchParams(params);
		search.set("page", String(next));
		setParams(search);
	}

	return (
		<div className="grid gap-8">
			<BackLink siteId={siteId} />
			<div className="grid gap-4">
				<h1>{detail.suggestion.title}</h1>
				<Counts detail={detail} />
			</div>
			<div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
				<section className="grid content-start gap-2">
					<h2>Why it matters</h2>
					<p>{detail.why}</p>
				</section>
				<section className="grid content-start gap-2">
					<h2>How to fix it</h2>
					<p>{detail.fix}</p>
				</section>
			</div>
			<section className="grid gap-4">
				<h2>Affected items</h2>
				{detail.items.length > 0 && <WholeSuggestion count={meta.total} onChange={(status) => change.mutate({ status })} />}
				{change.isError && (
					<p role="alert" className="notice">
						That change was not saved, and the list is back as it was. {errorMessage(change.error)}
					</p>
				)}
				{detail.items.length === 0 ? (
					<Empty title="Nothing here">There are no items to show for this suggestion.</Empty>
				) : (
					<ItemsTable items={detail.items} onChange={(status, target) => change.mutate({ status, targets: [target] })} />
				)}
				<Pager meta={meta} onPage={goToPage} />
			</section>
		</div>
	);
}
