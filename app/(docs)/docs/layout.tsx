import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { UPSTREAM_BASE } from "@/lib/api/client";
import {
  AUTH_EXPIRES_COOKIE,
  AUTH_TOKEN_COOKIE,
} from "@/lib/server/cookie-constants";
import { userHasRole } from "@/lib/utils/roles";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DocsSidebarNav } from "@/components/docs/sidebar-nav";

export const dynamic = "force-dynamic";

interface DocsLayoutProps {
  children: React.ReactNode;
}

export default async function DocsLayout({ children }: DocsLayoutProps) {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_TOKEN_COOKIE)?.value;
  const expiresStr = cookieStore.get(AUTH_EXPIRES_COOKIE)?.value;
  const expiresAt = expiresStr ? parseInt(expiresStr, 10) : 0;

  if (!token || (expiresAt && Date.now() >= expiresAt)) {
    notFound();
  }

  let isSuperAdmin = false;
  try {
    const res = await fetch(`${UPSTREAM_BASE}/profile`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      isSuperAdmin = userHasRole(data?.content?.user, "superadmin");
    }
  } catch {
    isSuperAdmin = false;
  }

  if (!isSuperAdmin) {
    notFound();
  }

  return (
    <div className="flex-1 items-start md:grid md:grid-cols-[220px_minmax(0,1fr)] md:gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
      <aside className="fixed top-14 -ml-2 hidden h-[calc(100vh-3.5rem)] w-full shrink-0 md:sticky md:block">
        <ScrollArea className="h-full py-6 pr-6 lg:py-8">
          <DocsSidebarNav />
        </ScrollArea>
      </aside>
      {children}
    </div>
  );
}
