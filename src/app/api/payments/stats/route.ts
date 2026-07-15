import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export const GET = auth(async (req) => {
  if (!req.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const yearParam = searchParams.get("year");
    const monthParam = searchParams.get("month");

    const now = new Date();
    const currentYear = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
    const currentMonth = monthParam ? parseInt(monthParam, 10) : now.getMonth() + 1; // 1-indexed

    // Calculate dates for summaries
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    // This week (Monday to Sunday)
    const dayOfWeek = now.getDay();
    const distanceToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - distanceToMonday);
    const endOfWeek = new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);

    // This month
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Last month
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    // Fetch all payments
    const payments = await prisma.payment.findMany({
      include: {
        member: {
          select: {
            userType: true,
          },
        },
        renewal: {
          select: {
            membershipType: true,
          },
        },
      },
      orderBy: { paidAt: "desc" },
    });

    // Calculations
    let totalAllTime = 0;
    let thisMonthTotal = 0;
    let lastMonthTotal = 0;
    let thisWeekTotal = 0;
    let todayTotal = 0;
    const totalTransactions = payments.length;

    const earningsByCategory: Record<string, { total: number; count: number }> = {
      STUDENT: { total: 0, count: 0 },
      STAFF: { total: 0, count: 0 },
      PUBLIC: { total: 0, count: 0 },
    };

    const earningsByType: Record<string, { total: number; count: number }> = {
      DAILY: { total: 0, count: 0 },
      MONTHLY: { total: 0, count: 0 },
    };

    // For Monthly Chart (past 12 months)
    const monthlyMap = new Map<string, { total: number; count: number }>();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, { total: 0, count: 0 });
    }

    // For Daily Chart (of selected month)
    const dailyMap = new Map<string, { total: number; count: number }>();
    const daysInSelectedMonth = new Date(currentYear, currentMonth, 0).getDate();
    for (let d = 1; d <= daysInSelectedMonth; d++) {
      const key = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      dailyMap.set(key, { total: 0, count: 0 });
    }

    for (const payment of payments) {
      const amount = payment.amount;
      const paidDate = new Date(payment.paidAt);
      const paidTime = paidDate.getTime();

      totalAllTime += amount;

      // Check date bounds
      if (paidTime >= startOfToday.getTime() && paidTime <= endOfToday.getTime()) {
        todayTotal += amount;
      }
      if (paidTime >= startOfWeek.getTime() && paidTime <= endOfWeek.getTime()) {
        thisWeekTotal += amount;
      }
      if (paidTime >= startOfThisMonth.getTime() && paidTime <= endOfThisMonth.getTime()) {
        thisMonthTotal += amount;
      }
      if (paidTime >= startOfLastMonth.getTime() && paidTime <= endOfLastMonth.getTime()) {
        lastMonthTotal += amount;
      }

      // Categories
      const cat = payment.member?.userType || "PUBLIC";
      if (earningsByCategory[cat]) {
        earningsByCategory[cat].total += amount;
        earningsByCategory[cat].count += 1;
      }

      // Membership types
      const type = payment.renewal?.membershipType || "DAILY";
      if (earningsByType[type]) {
        earningsByType[type].total += amount;
        earningsByType[type].count += 1;
      }

      // Monthly map accumulation
      const monthKey = `${paidDate.getFullYear()}-${String(paidDate.getMonth() + 1).padStart(2, "0")}`;
      if (monthlyMap.has(monthKey)) {
        const val = monthlyMap.get(monthKey)!;
        val.total += amount;
        val.count += 1;
      }

      // Daily map accumulation
      const dailyKey = `${paidDate.getFullYear()}-${String(paidDate.getMonth() + 1).padStart(2, "0")}-${String(paidDate.getDate()).padStart(2, "0")}`;
      if (dailyMap.has(dailyKey)) {
        const val = dailyMap.get(dailyKey)!;
        val.total += amount;
        val.count += 1;
      }
    }

    const monthlyEarnings = Array.from(monthlyMap.entries()).map(([month, data]) => {
      const [y, m] = month.split("-");
      const d = new Date(parseInt(y), parseInt(m) - 1, 1);
      return {
        month,
        label: d.toLocaleString("id-ID", { month: "short", year: "2-digit" }),
        total: data.total,
        count: data.count,
      };
    });

    const dailyEarnings = Array.from(dailyMap.entries()).map(([date, data]) => {
      const [, , day] = date.split("-");
      return {
        date,
        day: parseInt(day),
        total: data.total,
        count: data.count,
      };
    });

    const averagePerTransaction = totalTransactions > 0 ? Math.round(totalAllTime / totalTransactions) : 0;

    return NextResponse.json({
      summary: {
        totalAllTime,
        thisMonth: thisMonthTotal,
        lastMonth: lastMonthTotal,
        thisWeek: thisWeekTotal,
        today: todayTotal,
        totalTransactions,
        averagePerTransaction,
      },
      monthlyEarnings,
      dailyEarnings,
      earningsByCategory,
      earningsByType,
    });
  } catch (error) {
    console.error("Error fetching financial stats:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data statistik keuangan." },
      { status: 500 }
    );
  }
});
