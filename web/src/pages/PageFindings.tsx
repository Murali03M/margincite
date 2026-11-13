import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useAllSuggestions, usePageFindings } from "../api/hooks";
import { evidenceLines } from "../suggestions/evidence";
import { categoryLabel, severityLabel } from "../ui/labels";
import { ErrorState, Loading } from "../ui/States";
import { StatusTag } from "../ui/StatusTag";

function evidenceOf(evidence: unknown): string[] {
	return evidence && typeof evidence === "object" && !Array.isArray(evidence)
		? evidenceLines(evidence as Record<string, unknown>)
		: [];
}

/** What the checks found on one page, each with a link to its suggestion when there is one. */
export function PageFindings({ pageId, siteId }: { pageId: string; siteId: string | null }) {
	const findings = usePageFindings(pageId);
	const suggestions = useAllSuggestions(siteId);

	if (findings.isPending) return <Loading label="Loading the findings…" />;
	if (findings.isError) return <ErrorState message={errorMessage(findings.error)} onRetry={() => void findings.refetch()} />;
	if (findings.data.length === 0) return <p>No findings against this page.</p>;

	const idByCheck = new Map((suggestions.data ?? []).map((item) => [item.check_id, item.id]));
	return (
		<ul aria-label="Findings on this page" className="border-t-2 border-ink">
			{findings.data.map((finding, index) => {
				const suggestionId = idByCheck.get(finding.check_id);
				return (
					<li key={`${finding.check_id}-${index}`} className="grid gap-2 border-b-2 border-ink py-3">
						<p className="font-semibold">{finding.title}</p>
						<p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
							<StatusTag tone={finding.severity >= 3 ? "ink" : "line"}>{severityLabel(finding.severity)}</StatusTag>
							<span>{categoryLabel(finding.category)}</span>
						</p>
						{evidenceOf(finding.evidence).length > 0 && (
							<ul>
								{evidenceOf(finding.evidence).map((line, lineIndex) => (
									<li key={`${lineIndex}-${line}`}>{line}</li>
								))}
							</ul>
						)}
						{suggestionId && (
							<Link to={`/suggestions/${suggestionId}${siteId ? `?site=${siteId}` : ""}`} className="font-semibold text-course-deep">
								See the suggestion
							</Link>
						)}
					</li>
				);
			})}
		</ul>
	);
}
