import { Empty } from "./States";

/** Stands in for a tab whose screen is not built yet. Replace its route in App.tsx. */
export function NotBuilt() {
	return <Empty title="Coming soon">This screen is not built yet.</Empty>;
}
