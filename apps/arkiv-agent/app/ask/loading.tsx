import { PageLoading } from "../../components/shell/page-loading";

/** Ask Arkiv's loading state (T26, A27): its centred header, then the question box. */
export default function Loading() {
  return (
    <div className="hero-glow">
      <PageLoading page="ask" title="Ask Arkiv" isHero hasCaption frame="mx-auto max-w-[1280px] space-y-8 px-4 pb-16 pt-10 sm:px-6" block="h-[240px]" />
    </div>
  );
}
