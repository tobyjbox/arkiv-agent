import type { Metadata } from "next";
import { requestNetwork } from "./db";
import { DEFAULT_NETWORK, pageTitle } from "./network";

/** A page's title with its network, so two tabs on different networks stay distinguishable (design/08). */
export async function titled(page: string | null): Promise<Metadata> {
  const choice = await requestNetwork();
  return { title: pageTitle(page, choice.kind === "known" ? choice.id : DEFAULT_NETWORK) };
}
