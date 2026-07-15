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
    const body = await req.json().catch(() => ({}));
    const newMembershipType = body.membershipType; // Optional, DAILY | MONTHLY

    const member = await prisma.member.findUnique({
      where: { id },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Anggota tidak ditemukan." },
        { status: 404 }
      );
    }

    const membershipType = newMembershipType === "CUSTOM"
      ? "MONTHLY"
      : (newMembershipType || member.membershipType);
    const now = new Date();

    // Determine the base date from which renewal/extension starts
    const baseDate = (member.validUntil && new Date(member.validUntil) > now)
      ? new Date(member.validUntil)
      : now;

    // Set validFrom for the member. Keep original if extending in advance.
    const newValidFrom = (member.validUntil && new Date(member.validUntil) > now)
      ? (member.validFrom || now)
      : now;

    let validUntil = new Date(baseDate);
    let amount = 0;

    if (newMembershipType === "CUSTOM") {
      const customMonths = parseInt(body.customMonths, 10);
      if (isNaN(customMonths) || customMonths <= 0) {
        return NextResponse.json(
          { error: "Jumlah bulan kustom harus berupa angka lebih dari 0." },
          { status: 400 }
        );
      }
      validUntil.setDate(validUntil.getDate() + (customMonths * 30));
      amount = customMonths * getPrice(member.userType, "MONTHLY");
    } else if (membershipType === "DAILY") {
      validUntil.setDate(validUntil.getDate() + 1);
      amount = getPrice(member.userType, "DAILY");
    } else {
      validUntil.setDate(validUntil.getDate() + 30);
      amount = getPrice(member.userType, "MONTHLY");
    }

    const notes = body.notes || "Perpanjangan Keanggotaan";

    const { updatedMember } = await prisma.$transaction(async (tx) => {
      const updated = await tx.member.update({
        where: { id },
        data: {
          membershipType,
          status: "APPROVED",
          validFrom: newValidFrom,
          validUntil: validUntil,
        },
      });

      const payment = await tx.payment.create({
        data: {
          memberId: id,
          amount: amount,
          paymentMethod: "CASH",
          notes: notes,
          paidAt: now,
          createdAt: now,
        },
      });

      await tx.membershipRenewal.create({
        data: {
          memberId: id,
          paymentId: payment.id,
          previousValidFrom: member.validFrom,
          previousValidUntil: member.validUntil,
          newValidFrom: baseDate,
          newValidUntil: validUntil,
          membershipType: membershipType,
          renewalType: "RENEWAL",
          createdAt: now,
        },
      });

      return { updatedMember: updated };
    });

    return NextResponse.json({
      message: "Keanggotaan berhasil diperpanjang.",
      member: updatedMember,
    });
  } catch (error) {
    console.error("Error renewing membership:", error);
    return NextResponse.json(
      { error: "Gagal memperpanjang keanggotaan." },
      { status: 500 }
    );
  }
});
