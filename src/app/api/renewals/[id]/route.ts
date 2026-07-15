import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { syncMemberValidity } from "../route";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export const GET = auth(async (req, ctx) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await (ctx as RouteParams).params;

    const renewal = await prisma.membershipRenewal.findUnique({
      where: { id },
      include: {
        member: {
          select: {
            id: true,
            name: true,
            memberId: true,
            userType: true,
          },
        },
        payment: true,
      },
    });

    if (!renewal) {
      return NextResponse.json({ error: "Data perpanjangan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ renewal });
  } catch (error) {
    console.error("Error fetching renewal details:", error);
    return NextResponse.json(
      { error: "Gagal mengambil detail perpanjangan." },
      { status: 500 }
    );
  }
});

export const PUT = auth(async (req, ctx) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await (ctx as RouteParams).params;
    const body = await req.json().catch(() => ({}));
    const { membershipType, newValidFrom, newValidUntil, amount, notes } = body;

    if (!membershipType || !newValidFrom || !newValidUntil) {
      return NextResponse.json(
        { error: "Mohon lengkapi data tipe, tanggal mulai, dan tanggal selesai." },
        { status: 400 }
      );
    }

    const existingRenewal = await prisma.membershipRenewal.findUnique({
      where: { id },
    });

    if (!existingRenewal) {
      return NextResponse.json({ error: "Data perpanjangan tidak ditemukan." }, { status: 404 });
    }

    const memberId = existingRenewal.memberId;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update Payment if exists and amount is provided
      if (existingRenewal.paymentId && amount !== undefined) {
        await tx.payment.update({
          where: { id: existingRenewal.paymentId },
          data: {
            amount: parseFloat(amount),
            notes: notes || undefined,
          },
        });
      }

      // 2. Update MembershipRenewal
      const updated = await tx.membershipRenewal.update({
        where: { id },
        data: {
          membershipType,
          newValidFrom: new Date(newValidFrom),
          newValidUntil: new Date(newValidUntil),
        },
      });

      // 3. Sync Member validity
      await syncMemberValidity(tx, memberId);

      return updated;
    });

    return NextResponse.json({
      message: "Data perpanjangan berhasil diperbarui.",
      renewal: result,
    });
  } catch (error) {
    console.error("Error updating renewal:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data perpanjangan." },
      { status: 500 }
    );
  }
});

export const DELETE = auth(async (req, ctx) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await (ctx as RouteParams).params;

    const existingRenewal = await prisma.membershipRenewal.findUnique({
      where: { id },
    });

    if (!existingRenewal) {
      return NextResponse.json({ error: "Data perpanjangan tidak ditemukan." }, { status: 404 });
    }

    const memberId = existingRenewal.memberId;

    await prisma.$transaction(async (tx) => {
      // 1. Delete associated payment if exists
      if (existingRenewal.paymentId) {
        await tx.payment.delete({
          where: { id: existingRenewal.paymentId },
        });
      }

      // 2. Delete the renewal record itself
      await tx.membershipRenewal.delete({
        where: { id },
      });

      // 3. Sync Member validity
      await syncMemberValidity(tx, memberId);
    });

    return NextResponse.json({
      message: "Data perpanjangan berhasil dihapus.",
    });
  } catch (error) {
    console.error("Error deleting renewal:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data perpanjangan." },
      { status: 500 }
    );
  }
});
