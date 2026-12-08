import { NextRequest, NextResponse, after } from "next/server";
import { actorOf, recordActivity } from "@/lib/activity";
import { STAFF_AREAS } from "@/lib/staff";

const areaNames = (areas: string[]) => STAFF_AREAS.filter((a) => areas.includes(a.key)).map((a) => a.label).join(", ");
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { staffFor } from "@/lib/staff";
import { staffCreateSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

// Owner only: add a staff member. A new email gets a new account with the
// given password; an existing customer account is promoted (its password is
// kept). The owner account itself can never be changed here.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const owner = await staffFor("owner");
    if (!owner) return jsonError("Only the store owner can manage staff.", 403);

    const parsed = staffCreateSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { name, email, password, areas } = parsed.data;

    const existing = await db.user.findUnique({ where: { email }, select: { id: true, role: true } });
    if (existing?.role === "ADMIN") return jsonError("That's the owner account; it already has full access.", 400);

    const select = { id: true, name: true, email: true, permissions: true, createdAt: true } as const;
    after(() =>
      recordActivity({
        area: "general",
        kind: "STAFF_NEW",
        notify: "store",
        title: `Team member added: ${name || email}`,
        body: `Can open: ${areaNames(areas)}`,
        href: "/admin/staff",
        actor: actorOf(owner),
      })
    );
    if (existing) {
      const staff = await db.user.update({ where: { id: existing.id }, data: { role: "STAFF", permissions: areas }, select });
      return NextResponse.json({ staff, promoted: true });
    }

    if (!password) return jsonError("Set a password (at least 10 characters) for the new account.", 400);
    const staff = await db.user.create({
      data: { name, email, passwordHash: await hashPassword(password), role: "STAFF", permissions: areas },
      select,
    });
    return NextResponse.json({ staff, promoted: false }, { status: 201 });
  } catch (error) {
    console.error("staff create failed:", error);
    return jsonError("Could not add the staff member.", 500);
  }
}
