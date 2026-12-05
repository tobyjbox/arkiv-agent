import { PageLoading, Tiles } from "../../components/shell/page-loading";

/** Arkiv-Decode's loading state (T26, A27). Its description takes two lines below 1280 px wide, so the loading line keeps that height. */
export default function Loading() {
  return (
    <PageLoading page="decode" title="Arkiv-Decode" lineClass="min-h-[44px] xl:min-h-0" frame="mx-auto max-w-[1280px] space-y-8 px-4 pb-16 pt-8 sm:px-6" block="h-[420px]">
      <Tiles count={5} grid="grid grid-cols-2 gap-3 lg:grid-cols-5" height="h-[132px]" />
    </PageLoading>
  );
}
