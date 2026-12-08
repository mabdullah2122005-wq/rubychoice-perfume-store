import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBackOfficeUser } from "@/lib/staff";
import { actorOf, visibleAreas } from "@/lib/activity";
import { csrfGuard, jsonError } from "@/lib/http";

// The admin bell: latest events this person may see, and how many are new
// since they last opened it (their own actions don't count as new).
export async function GET() {
  const user = await getBackOfficeUser();
  if (!user) return jsonError("Not signed in.", 401);
  const me = await db.user.findUnique({ where: { id: user.id }, select: { notificationsSeenAt: true } });
  const where = { area: { in: await visibleAreas(user) } };
  const seen = me?.notificationsSeenAt ?? new Date(0);
  const [events, unread] = await Promise.all([
    db.activityEvent.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, area: true, kind: true, title: true, body: true, href: true, actor: true, createdAt: true },
    }),
    db.activityEvent.count({ where: { ...where, createdAt: { gt: seen }, actor: { notIn: [actorOf(user), user.email] } } }),
  ]);
  return NextResponse.json(
    { unread, seenAt: seen.toISOString(), events: events.map((e) => ({ ...e, body: e.body.slice(0, 240) })) },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

// Mark everything as read.
export async function POST(request: NextRequest) {
  const csrf = csrfGuard(request);
  if (csrf) return csrf;
  const user = await getBackOfficeUser();
  if (!user) return jsonError("Not signed in.", 401);
  await db.user.update({ where: { id: user.id }, data: { notificationsSeenAt: new Date() } });
  return NextResponse.json({ ok: true });
}
