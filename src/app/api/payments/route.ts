import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export const GET = auth(async (req) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const page = pageParam ? parseInt(pageParam, 10) : 1;
    const limit = limitParam ? parseInt(limitParam, 10) : 20;
    const skip = (page - 1) * limit;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {};

    if (search) {
      whereClause.member = {
        OR: [
          { name: { contains: search } },
          { memberId: { contains: search } },
          { phone: { contains: search } },
        ],
      };
    }

    if (dateFrom || dateTo) {
      whereClause.paidAt = {};
      if (dateFrom) {
        whereClause.paidAt.gte = new Date(dateFrom);
      }
      if (dateTo) {
        const endOfDay = new Date(dateTo);
        endOfDay.setHours(23, 59, 59, 999);
        whereClause.paidAt.lte = endOfDay;
      }
    }

    const [total, payments] = await prisma.$transaction([
      prisma.payment.count({ where: whereClause }),
      prisma.payment.findMany({
        where: whereClause,
        include: {
          member: {
            select: {
              name: true,
              memberId: true,
              userType: true,
            },
          },
          renewal: true,
        },
        orderBy: { paidAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      payments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Error fetching payments:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data pembayaran." },
      { status: 500 }
    );
  }
});
