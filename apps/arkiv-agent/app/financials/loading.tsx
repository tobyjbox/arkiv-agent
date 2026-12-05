import { PageLoading } from "../../components/shell/page-loading";

/** Financials' loading state (T26, A27). */
export default function Loading() {
  return <PageLoading page="financials" title="Financials" hasCaption frame="mx-auto max-w-[1280px] space-y-10 px-4 pb-16 pt-8 sm:px-6" block="h-[420px]" />;
}
