import { type NextRequest, NextResponse } from "next/server";
import { isAllowedHost, isCrossSiteEmbed } from "./lib/guard";
import { DEFAULT_NETWORK, NETWORK_COOKIE, NETWORK_HEADER, NETWORK_PARAM, networkChoice, onNetwork, PATH_HEADER } from "./lib/network";

/** Routes another site mustn't make do heavy work: pages that aggregate the whole index, and the price history (outbound calls). */
const HEAVY = /^\/(insights|pulse|financials|cost|api\/glm-history)(\/|$)/;

/**
 * Every request, pages included: refuse host names that aren't local (DNS rebinding). The heavy pages
 * also refuse being loaded by another site as an embed, fetch or frame (T19 L1); following a link to
 * them is still fine. No page may be framed.
 *
 * Networks (design/08): the URL's `network` parameter is copied into a request header for the layout
 * (which can't read the query string). `/` goes to the catalogue on the remembered network; a page
 * URL that names the default network explicitly is redirected to its canonical form without it.
 */
export function middleware(request: NextRequest) {
  if (!isAllowedHost(request.headers.get("host"))) return new NextResponse("Unknown host.", { status: 421 });
  const { pathname, search } = request.nextUrl;
  if (HEAVY.test(pathname) && isCrossSiteEmbed(request.headers)) return new NextResponse("Open ArkivAgent directly.", { status: 403 });

  const raw = request.nextUrl.searchParams.get(NETWORK_PARAM);
  const choice = networkChoice(raw);
  const isPage = !pathname.startsWith("/api/");
  if (pathname === "/") {
    const remembered = networkChoice(request.cookies.get(NETWORK_COOKIE)?.value);
    const id = raw !== null ? choice : remembered;
    const target = id.kind === "known" ? onNetwork(`/catalogue${search}`, id.id) : `/catalogue${search}`;
    return frameless(NextResponse.redirect(new URL(target, request.url)));
  }
  if (isPage && raw !== null && choice.kind === "known" && choice.id === DEFAULT_NETWORK) {
    return frameless(NextResponse.redirect(new URL(onNetwork(`${pathname}${search}`, DEFAULT_NETWORK), request.url), 308));
  }
  const headers = new Headers(request.headers);
  headers.set(NETWORK_HEADER, raw ?? "");
  headers.set(PATH_HEADER, pathname);
  return frameless(NextResponse.next({ request: { headers } }));
}

function frameless(response: NextResponse) {
  response.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
  return response;
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
