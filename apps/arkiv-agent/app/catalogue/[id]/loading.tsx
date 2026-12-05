import { PageLoading } from "../../../components/shell/page-loading";

/** A dataset page's loading state (T26): its name isn't known until it arrives, so the heading is a bar. */
export default function Loading() {
  return <PageLoading page="dataset" frame="mx-auto max-w-[1280px] space-y-10 px-4 pb-10 pt-8 sm:px-6" block="h-[480px]" />;
}
