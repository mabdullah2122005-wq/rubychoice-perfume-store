import { NextRequest, NextResponse, after } from "next/server";
import { actorOf, recordActivity } from "@/lib/activity";
import { STAFF_AREAS } from "@/lib/staff";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { staffUpdateSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

async function findStaff(id: string) {
  const user = await db.user.findUnique({ where: { id }, select: { id: true, role: true, name: true, email: true } });
  return user?.role === "STAFF" ? user : null;
}

// Owner only: change which areas a staff member can open.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const owner = await staffFor("owner");
    if (!owner) return jsonError("Only the store owner can manage staff.", 403);

    const { id } = await params;
    const parsed = staffUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const member = await findStaff(id);
    if (!member) return jsonError("Staff member not found.", 404);

    await db.user.update({ where: { id }, data: { permissions: parsed.data.areas } });
    after(() =>
      recordActivity({
        area: "general",
        kind: "STAFF_ACCESS",
        notify: "store",
        quiet: true,
        title: `Access changed for ${member.name || member.email}`,
        body: `Can open: ${STAFF_AREAS.filter((a) => parsed.data.areas.includes(a.key)).map((a) => a.label).join(", ")}`,
        href: "/admin/staff",
        actor: actorOf(owner),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("staff update failed:", error);
    return jsonError("Could not save.", 500);
  }
}

// Owner only: remove back-office access. The account stays as a normal
// customer account (their order history is kept); access ends immediately
// because every request re-reads the role from the database.
export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const owner = await staffFor("owner");
    if (!owner) return jsonError("Only the store owner can manage staff.", 403);

    const { id } = await params;
    const member = await findStaff(id);
    if (!member) return jsonError("Staff member not found.", 404);

    await db.user.update({ where: { id }, data: { role: "CUSTOMER", permissions: Prisma.DbNull } });
    after(() =>
      recordActivity({
        area: "general",
        kind: "STAFF_REMOVE",
        notify: "store",
        title: `Admin access removed for ${member.name || member.email}`,
        href: "/admin/staff",
        actor: actorOf(owner),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("staff remove failed:", error);
    return jsonError("Could not remove access.", 500);
  }
}
