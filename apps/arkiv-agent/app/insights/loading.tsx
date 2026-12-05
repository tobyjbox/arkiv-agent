import { Bar, PageLoading, Tiles } from "../../components/shell/page-loading";

/** Insights' loading state (T26, A27). */
export default function Loading() {
  return (
    <PageLoading page="insights" title="Insights" hasCaption frame="mx-auto max-w-[1280px] space-y-10 px-4 pb-16 pt-8 sm:px-6" block="h-[420px]">
      <Bar className="h-5 w-72 max-w-full" />
      <Tiles count={5} grid="grid grid-cols-2 gap-3 lg:grid-cols-5" height="h-[144px]" />
    </PageLoading>
  );
}
