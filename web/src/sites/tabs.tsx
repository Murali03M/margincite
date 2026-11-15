import type { ReactNode } from "react";

const icon = (paths: string[], evenOdd: boolean): ReactNode => (
	<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden>
		{paths.map((d) => (
			<path key={d} d={d} fillRule={evenOdd ? "evenodd" : undefined} clipRule={evenOdd ? "evenodd" : undefined} />
		))}
	</svg>
);

/** The tabs of a site page, in order. `to` is the path under /sites/:id. */
export const TABS = [
	{ to: "", label: "Overview", icon: icon(["M2 10a8 8 0 0 1 8-8v8h8a8 8 0 1 1-16 0Z", "M12 2.252A8.014 8.014 0 0 1 17.748 8H12V2.252Z"], false) },
	{ to: "suggestions", label: "Suggestions", icon: icon(["M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"], true) },
	{ to: "checks", label: "Checks", icon: icon(["M6 3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H6Zm1 3h6v1.5H7V6Zm0 3.5h6V11H7V9.5Zm0 3.5h4v1.5H7V13Z"], false) },
	{ to: "keywords", label: "Keywords", icon: icon(["M4.5 2A2.5 2.5 0 0 0 2 4.5v3.879a2.5 2.5 0 0 0 .732 1.767l7.5 7.5a2.5 2.5 0 0 0 3.536 0l3.878-3.878a2.5 2.5 0 0 0 0-3.536l-7.5-7.5A2.5 2.5 0 0 0 8.38 2H4.5ZM5 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"], true) },
	{ to: "rankings", label: "Rankings", icon: icon(["M3 17a1 1 0 0 1 1-1h12a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm2-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1H5v-1Zm5-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5h-4V9Zm5-5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v10h-3V4Z"], false) },
	{ to: "ai", label: "AI Visibility", icon: icon(["M10 2l1.8 4.9L17 8.5l-4.2 3.2L14.3 17 10 14l-4.3 3 1.5-5.3L3 8.5l5.2-1.6L10 2Z"], false) },
	{ to: "search", label: "Search", icon: icon(["M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"], true) },
	{ to: "backlinks", label: "Backlinks", icon: icon(["M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 .225 5.865.75.75 0 0 0 .977-1.138 2.5 2.5 0 0 1-.142-3.667l3-3Z", "M11.603 7.963a.75.75 0 0 0-.977 1.138 2.5 2.5 0 0 1 .142 3.667l-3 3a2.5 2.5 0 0 1-3.536-3.536l1.225-1.224a.75.75 0 0 0-1.061-1.06l-1.224 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0-.225-5.865Z"], false) },
	{ to: "pages", label: "Pages", icon: icon(["M3 3.5A1.5 1.5 0 0 1 4.5 2h6.879a1.5 1.5 0 0 1 1.06.44l4.122 4.12A1.5 1.5 0 0 1 17 7.622V16.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 16.5v-13Z"], false) },
	{ to: "connections", label: "Connections", icon: icon(["M7 2a1 1 0 0 1 1 1v3h4V3a1 1 0 1 1 2 0v3h1a1 1 0 0 1 1 1v3a5 5 0 0 1-4 4.9V18a1 1 0 1 1-2 0v-3.1A5 5 0 0 1 5 10V7a1 1 0 0 1 1-1h1V3a1 1 0 0 1 1-1Z"], false) },
	{ to: "settings", label: "Settings", icon: icon(["M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 0 1-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 0 1 .947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 0 1 2.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 0 1 2.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 0 1 .947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 0 1-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 0 1-2.287-.947ZM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"], true) },
] as const;
