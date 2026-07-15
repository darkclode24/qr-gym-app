import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// Helper function to sync member validity based on renewals
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function syncMemberValidity(tx: any, memberId: string) {
  // Find the latest approved/valid renewal
  const renewals = await tx.membershipRenewal.findMany({
    where: { memberId },
    orderBy: { newValidUntil: "desc" },
    take: 1,
  });

  if (renewals.length > 0) {
    const latest = renewals[0];
    // Find the earliest validFrom to set as validFrom
    const earliest = await tx.membershipRenewal.findFirst({
      where: { memberId },
      orderBy: { newValidFrom: "asc" },
    });

    await tx.member.update({
      where: { id: memberId },
      data: {
        validFrom: earliest?.newValidFrom || latest.newValidFrom,
        validUntil: latest.newValidUntil,
      },
    });
  } else {
    // If no renewals are left, clear member validity
    await tx.member.update({
      where: { id: memberId },
      data: {
        validFrom: null,
        validUntil: null,
        status: "PENDING", // Optionally reset status
      },
    });
  }
}

export const GET = auth(async (req) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const page = pageParam ? parseInt(pageParam, 10) : 1;
    const limit = limitParam ? parseInt(limitParam, 10) : 15;
    const skip = (page - 1) * limit;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {};

    if (search) {
      whereClause.member = {
        OR: [
          { name: { contains: search } },
          { memberId: { contains: search } },
        ],
      };
    }

    const [total, renewals] = await prisma.$transaction([
      prisma.membershipRenewal.count({ where: whereClause }),
      prisma.membershipRenewal.findMany({
        where: whereClause,
        include: {
          member: {
            select: {
              name: true,
              memberId: true,
              userType: true,
            },
          },
          payment: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      renewals,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Error fetching renewals:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data perpanjangan." },
      { status: 500 }
    );
  }
});

export const POST = auth(async (req) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { memberId, membershipType, newValidFrom, newValidUntil, amount, notes } = body;

    if (!memberId || !membershipType || !newValidFrom || !newValidUntil) {
      return NextResponse.json(
        { error: "Mohon lengkapi data memberId, tipe, tanggal mulai, dan tanggal selesai." },
        { status: 400 }
      );
    }

    const member = await prisma.member.findUnique({
      where: { id: memberId },
    });

    if (!member) {
      return NextResponse.json({ error: "Anggota tidak ditemukan." }, { status: 404 });
    }

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Payment record if amount is provided
      let paymentId: string | undefined;
      if (amount !== undefined && amount > 0) {
        const payment = await tx.payment.create({
          data: {
            memberId,
            amount: parseFloat(amount),
            paymentMethod: "CASH",
            notes: notes || "Pembuatan manual perpanjangan",
            paidAt: now,
          },
        });
        paymentId = payment.id;
      }

      // 2. Create MembershipRenewal record
      const renewal = await tx.membershipRenewal.create({
        data: {
          memberId,
          paymentId,
          previousValidFrom: member.validFrom,
          previousValidUntil: member.validUntil,
          newValidFrom: new Date(newValidFrom),
          newValidUntil: new Date(newValidUntil),
          membershipType,
          renewalType: "RENEWAL",
        },
      });

      // 3. Sync Member Validity range
      await syncMemberValidity(tx, memberId);

      return renewal;
    });

    return NextResponse.json({
      message: "Data perpanjangan berhasil dibuat.",
      renewal: result,
    });
  } catch (error) {
    console.error("Error creating renewal:", error);
    return NextResponse.json(
      { error: "Gagal membuat data perpanjangan." },
      { status: 500 }
    );
  }
});
