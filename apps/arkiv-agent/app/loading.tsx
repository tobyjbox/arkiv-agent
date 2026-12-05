import { PageLoading, Tiles } from "../components/shell/page-loading";

/**
 * Shown the moment a link is followed, while the server works the page out and streams it in. Each
 * top-bar tab has its own (T26); this one covers the rest. Next prefetches it with each link.
 */
export default function Loading() {
  return (
    <PageLoading page="page" frame="mx-auto max-w-[1280px] space-y-8 px-4 pb-16 pt-8 sm:px-6" block="h-[420px]">
      <Tiles count={5} grid="grid grid-cols-2 gap-3 lg:grid-cols-5" height="h-[104px]" />
    </PageLoading>
  );
}
