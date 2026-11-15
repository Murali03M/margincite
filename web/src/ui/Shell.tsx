import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "../api/hooks";
import { clearToken } from "../auth/session";
import { Button } from "./Button";
import { Logo } from "./Logo";

/** The frame every signed-in screen sits in: sticky navbar, then a main region. */
export function Shell({ children }: { children: ReactNode }) {
	const client = useQueryClient();
	const me = useMe();

	function signOut() {
		clearToken();
		client.clear();
	}

	return (
		<div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
			<a href="#main" className="skip-link">
				Skip to the content
			</a>
			<header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
				<div className="wrap flex min-h-[4.25rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-8">
						<Link to="/" aria-label="Margincite, home" className="transition-opacity hover:opacity-90">
							<Logo />
						</Link>
						<nav aria-label="Main" className="flex items-center gap-1">
							<NavLink
								to="/"
								end
								className={({ isActive }) =>
									`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
										isActive
											? "bg-slate-100 text-indigo-600"
											: "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
									}`
								}
							>
								<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
									<path fillRule="evenodd" d="M9.293 2.293a1 1 0 0 1 1.414 0l7 7A1 1 0 0 1 17 11h-1v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6H3a1 1 0 0 1-.707-1.707l7-7Z" clipRule="evenodd" />
								</svg>
								Sites
							</NavLink>
							<NavLink
								to="/settings"
								className={({ isActive }) =>
									`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
										isActive
											? "bg-slate-100 text-indigo-600"
											: "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
									}`
								}
							>
								<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
									<path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 0 1-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 0 1 .947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 0 1 2.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 0 1 2.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 0 1 .947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 0 1-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 0 1-2.287-.947ZM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" clipRule="evenodd" />
								</svg>
								Settings
							</NavLink>
						</nav>
					</div>
					<div className="flex items-center gap-3">
						{me.data && (
							<div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-xs shadow-2xs">
								<span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 font-semibold text-white uppercase text-[11px]">
									{me.data.email.charAt(0)}
								</span>
								<span className="break-all font-medium text-slate-700">{me.data.email}</span>
							</div>
						)}
						<Button variant="line" compact onClick={signOut}>
							Sign out
						</Button>
					</div>
				</div>
			</header>
			<main id="main" className="wrap py-8 sm:py-10">
				{children}
			</main>
		</div>
	);
}
