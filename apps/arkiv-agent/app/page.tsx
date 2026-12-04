import { redirect } from "next/navigation";

/** The middleware sends `/` to the catalogue on the remembered network; this is the fallback. */
export default function Home() {
  redirect("/catalogue");
}
