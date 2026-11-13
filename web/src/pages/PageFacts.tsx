import type { ReactNode } from "react";
import type { PageDetail } from "../api/types";
import { CrawledLink } from "../ui/CrawledLink";

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<li className="border-b-2 border-ink">
			<div className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[12rem_1fr]">
				<span className="label text-course-deep">{label}</span>
				<div className="break-words">{children}</div>
			</div>
		</li>
	);
}

const yesNo = (value: boolean) => (value ? "Yes" : "No");

/** The @type names of the structured data blocks, when they have one. */
function structuredTypes(blocks: unknown[]): string[] {
	return blocks.flatMap((block) => {
		const type = (block as { "@type"?: unknown } | null)?.["@type"];
		return typeof type === "string" ? [type] : [];
	});
}

function StructuredData({ blocks }: { blocks: unknown[] }) {
	if (blocks.length === 0) return <>None found</>;
	const types = structuredTypes(blocks);
	const count = `${blocks.length} ${blocks.length === 1 ? "block" : "blocks"}`;
	return <>{types.length > 0 ? `${count}: ${types.join(", ")}` : count}</>;
}

/** Everything the crawl recorded about one page, as ruled rows of plain text. */
export function PageFacts({ page }: { page: PageDetail }) {
	const facts = page.facts;
	return (
		<ul aria-label="Page facts" className="border-t-2 border-ink">
			<Fact label="Address">
				<CrawledLink url={page.url} />
			</Fact>
			<Fact label="Status">
				{page.status_code ?? "Not read"}
				{page.fetch_error ? `. ${page.fetch_error}` : ""}
			</Fact>
			<Fact label="Response time">{page.response_ms === null ? "Unknown" : `${page.response_ms} ms`}</Fact>
			<Fact label="Needed JavaScript">{yesNo(page.needed_javascript)}</Fact>
			{facts && (
				<>
					<Fact label="Title">{facts.title ?? "None"}</Fact>
					<Fact label="Description">{facts.meta_description ?? "None"}</Fact>
					<Fact label="Canonical">{facts.canonical ? <CrawledLink url={facts.canonical} /> : "None"}</Fact>
					<Fact label="Word count">{facts.word_count}</Fact>
					<Fact label="Structured data">
						<StructuredData blocks={facts.structured_data} />
					</Fact>
					<Fact label="Headings">
						{facts.headings.length === 0 ? (
							"None"
						) : (
							<ul>
								{facts.headings.map((heading, index) => (
									<li key={`${index}-${heading.text}`}>{`H${heading.level} ${heading.text}`}</li>
								))}
							</ul>
						)}
					</Fact>
				</>
			)}
		</ul>
	);
}
