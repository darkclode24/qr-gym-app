import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getPrice } from "@/lib/pricing";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export const POST = auth(async (req, ctx) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await (ctx as RouteParams).params;

    const member = await prisma.member.findUnique({
      where: { id },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Anggota tidak ditemukan." },
        { status: 404 }
      );
    }

    const now = new Date();
    let validUntil = new Date(now);

    if (member.membershipType === "DAILY") {
      // 1 calendar day (24 hours from approval)
      validUntil.setDate(validUntil.getDate() + 1);
    } else {
      // 30 calendar days from approval
      validUntil.setDate(validUntil.getDate() + 30);
    }

    const amount = getPrice(member.userType, member.membershipType);

    const { updatedMember } = await prisma.$transaction(async (tx) => {
      const updated = await tx.member.update({
        where: { id },
        data: {
          status: "APPROVED",
          validFrom: now,
          validUntil: validUntil,
        },
      });

      const payment = await tx.payment.create({
        data: {
          memberId: id,
          amount: amount,
          paymentMethod: "CASH",
          notes: "Pendaftaran disetujui (Sistem)",
          paidAt: now,
          createdAt: now,
        },
      });

      await tx.membershipRenewal.create({
        data: {
          memberId: id,
          paymentId: payment.id,
          previousValidFrom: null,
          previousValidUntil: null,
          newValidFrom: now,
          newValidUntil: validUntil,
          membershipType: member.membershipType,
          renewalType: "INITIAL",
          createdAt: now,
        },
      });

      return { updatedMember: updated };
    });

    return NextResponse.json({
      message: "Pendaftaran anggota berhasil disetujui.",
      member: updatedMember,
    });
  } catch (error) {
    console.error("Error approving member:", error);
    return NextResponse.json(
      { error: "Gagal menyetujui pendaftaran anggota." },
      { status: 500 }
    );
  }
});
