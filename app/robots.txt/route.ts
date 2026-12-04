export const revalidate = 86400;
import {absoluteUrl,site} from "@/lib/site";
export function GET(){const body=site.indexing?`User-agent: *\nAllow: /\nSitemap: ${absoluteUrl("/sitemap.xml")}`:"User-agent: *\nDisallow: /";return new Response(body,{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"}})}

