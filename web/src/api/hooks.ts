import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { Me } from "./types";

/** The signed-in person. */
export function useMe() {
	return useQuery({ queryKey: ["me"], queryFn: async () => (await api<Me>("/me")).data });
}
