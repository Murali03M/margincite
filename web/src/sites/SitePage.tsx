import { NavLink, Outlet, useParams } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";
import { useSite } from "../api/hooks";
import { NotFound } from "../ui/NotFound";
import { ErrorState, Loading } from "../ui/States";
import { TABS } from "./tabs";



/**
 * The frame of one site: its name, the tabs, and the tab's screen in the Outlet.
 */
export function SitePage() {
	const { id = "" } = useParams();
	const site = useSite(id);

	if (site.isPending) return <Loading label="Loading the site…" />;
	if (site.isError) {
		if (site.error instanceof ApiError && site.error.status === 404) return <NotFound what="site" />;
		return <ErrorState message={errorMessage(site.error)} onRetry={() => void site.refetch()} />;
	}

	const host = site.data.host;
	const externalUrl = site.data.root_url || `https://${host}`;

	return (
		<div className="grid grid-cols-[minmax(0,1fr)] gap-8">
			<div className="flex flex-col gap-5 border-b border-slate-200/80 pb-6">
				<div className="flex items-center gap-3">
					<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-600 ring-1 ring-indigo-200/50 shadow-xs">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden>
							<circle cx="12" cy="12" r="10" />
							<path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
							<path d="M2 12h20" />
						</svg>
					</div>
					<div>
						<div className="flex items-center gap-2.5">
							<h1 className="break-all text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
								{host}
							</h1>
							<a
								href={externalUrl}
								target="_blank"
								rel="noreferrer noopener"
								className="inline-flex items-center justify-center rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
								title={`Visit ${host}`}
								aria-label={`Visit ${host} in a new tab`}
							>
								<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
									<path fillRule="evenodd" d="M4.25 5.5a.75.75 0 0 0-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 0 0 .75-.75v-4a.75.75 0 0 1 1.5 0v4A2.25 2.25 0 0 1 12.75 17h-8.5A2.25 2.25 0 0 1 2 14.75v-8.5A2.25 2.25 0 0 1 4.25 4h4a.75.75 0 0 1 0 1.5h-4Z" clipRule="evenodd" />
									<path fillRule="evenodd" d="M6.194 12.753a.75.75 0 0 0 1.06 1.06L14.5 6.56v3.19a.75.75 0 0 0 1.5 0v-5a.75.75 0 0 0-.75-.75h-5a.75.75 0 0 0 0 1.5h3.19l-7.246 7.253Z" clipRule="evenodd" />
								</svg>
							</a>
						</div>
						<p className="text-xs text-slate-500 font-medium mt-0.5">Website SEO & GEO Analysis</p>
					</div>
				</div>
				<nav
					aria-label="Site sections"
					data-scroll
					className="flex w-full max-w-full overflow-x-auto rounded-xl border border-slate-200/70 bg-slate-100/90 p-1 shadow-2xs"
				>
					<ul className="flex flex-nowrap items-center gap-1">
						{TABS.map((tab) => (
							<li key={tab.label} className="shrink-0">
								<NavLink
									to={tab.to ? `/sites/${id}/${tab.to}` : `/sites/${id}`}
									end={tab.to === ""}
									className="tab label flex items-center gap-1.5 whitespace-nowrap"
								>
									{tab.icon}
									<span>{tab.label}</span>
								</NavLink>
							</li>
						))}
					</ul>
				</nav>
			</div>
			<Outlet />
		</div>
	);
}
