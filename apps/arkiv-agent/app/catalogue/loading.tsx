import { Bar, PageLoading, Tiles } from "../../components/shell/page-loading";

/** The catalogue's loading state: on Rabdi the full catalogue takes seconds to arrive (T26, A27). */
export default function Loading() {
  return (
    <PageLoading page="catalogue" title="Data catalogue" frame="mx-auto max-w-[1280px] space-y-8 px-4 pb-10 pt-10 sm:px-6" block="h-[560px]">
      <div className="space-y-6">
        <Tiles count={4} grid="grid grid-cols-2 gap-4 lg:grid-cols-4" height="h-[136px]" />
        <Bar className="h-10" />
      </div>
    </PageLoading>
  );
}
