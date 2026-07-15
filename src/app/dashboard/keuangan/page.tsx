"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/pricing";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";

interface SummaryData {
  totalAllTime: number;
  thisMonth: number;
  lastMonth: number;
  thisWeek: number;
  today: number;
  totalTransactions: number;
  averagePerTransaction: number;
}

interface MonthlyEarning {
  month: string;
  label: string;
  total: number;
  count: number;
}

interface DailyEarning {
  date: string;
  day: number;
  total: number;
  count: number;
}

interface CategoryBreakdown {
  total: number;
  count: number;
}

interface FinanceStats {
  summary: SummaryData;
  monthlyEarnings: MonthlyEarning[];
  dailyEarnings: DailyEarning[];
  earningsByCategory: Record<string, CategoryBreakdown>;
  earningsByType: Record<string, CategoryBreakdown>;
}

export default function KeuanganDashboard() {
  const [data, setData] = useState<FinanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");

  const now = new Date();
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];
  const months = [
    { value: "1", label: "Januari" },
    { value: "2", label: "Februari" },
    { value: "3", label: "Maret" },
    { value: "4", label: "April" },
    { value: "5", label: "Mei" },
    { value: "6", label: "Juni" },
    { value: "7", label: "Juli" },
    { value: "8", label: "Agustus" },
    { value: "9", label: "September" },
    { value: "10", label: "Oktober" },
    { value: "11", label: "November" },
    { value: "12", label: "Desember" },
  ];

  const fetchStats = async () => {
    setLoading(true);
    try {
      const year = selectedYear || now.getFullYear().toString();
      const month = selectedMonth || (now.getMonth() + 1).toString();
      const params = new URLSearchParams({ year, month });
      const res = await fetch(`/api/payments/stats?${params.toString()}`);
      const stats = await res.json();
      if (res.ok) {
        setData(stats);
      }
    } catch (err) {
      console.error("Gagal mengambil data statistik:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedYear(now.getFullYear().toString());
    setSelectedMonth((now.getMonth() + 1).toString());
  }, []);

  useEffect(() => {
    if (selectedYear && selectedMonth) {
      fetchStats();
    }
  }, [selectedYear, selectedMonth]);

  if (loading && !data) {
    return (
      <div className="flex justify-center py-40">
        <svg className="animate-spin h-8 w-8 text-[#f5b731]" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
    );
  }

  const summary = data?.summary;
  const monthlyEarnings = data?.monthlyEarnings || [];
  const dailyEarnings = data?.dailyEarnings || [];
  const earningsByCategory = data?.earningsByCategory;
  const earningsByType = data?.earningsByType;

  // Prepare Pie Chart data
  const pieData = [
    { name: "Mahasiswa", value: earningsByCategory?.STUDENT?.total || 0, color: "#f5b731" },
    { name: "Staff", value: earningsByCategory?.STAFF?.total || 0, color: "#3b82f6" },
    { name: "Umum", value: earningsByCategory?.PUBLIC?.total || 0, color: "#10b981" },
  ].filter(item => item.value > 0);

  // Custom tooltips
  const formatTooltipValue = (value: any) => [formatRupiah(Number(value) || 0), "Pendapatan"];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white font-sans">Laporan & Analisis Keuangan</h2>
          <p className="text-xs text-gray-400 mt-1">Dashboard ringkasan pendapatan, visualisasi tren, dan breakdown data.</p>
        </div>

        <div className="flex gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2.5 bg-[#161616] border border-[#222] rounded-xl text-xs text-white focus:outline-none focus:border-[#f5b731] cursor-pointer font-bold"
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-4 py-2.5 bg-[#161616] border border-[#222] rounded-xl text-xs text-white focus:outline-none focus:border-[#f5b731] cursor-pointer font-bold"
          >
            {years.map((y) => (
              <option key={y} value={y.toString()}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 font-extrabold tracking-wider uppercase block">Total Pendapatan</span>
              <h3 className="text-xl font-black text-white">{formatRupiah(summary.totalAllTime)}</h3>
              <span className="text-[10px] text-gray-500 font-bold block">{summary.totalTransactions} transaksi terkumpul</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f5b731]/10 text-[#f5b731] flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M12 16V17" />
              </svg>
            </div>
          </div>

          <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 font-extrabold tracking-wider uppercase block">Bulan Ini</span>
              <h3 className="text-xl font-black text-white">{formatRupiah(summary.thisMonth)}</h3>
              <span className="text-[10px] text-zinc-400 font-bold block">
                Hari ini: <strong className="text-emerald-500">{formatRupiah(summary.today)}</strong>
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 font-extrabold tracking-wider uppercase block">Bulan Lalu</span>
              <h3 className="text-xl font-black text-white">{formatRupiah(summary.lastMonth)}</h3>
              <span className="text-[10px] text-gray-500 font-bold block">Sebagai pembanding periode</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>

          <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 font-extrabold tracking-wider uppercase block">Rata-rata Transaksi</span>
              <h3 className="text-xl font-black text-white">{formatRupiah(summary.averagePerTransaction)}</h3>
              <span className="text-[10px] text-gray-500 font-bold block">Nilai per pembayaran masuk</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f5b731]/10 text-[#f5b731] flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Monthly Earnings Bar Chart */}
        <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 lg:col-span-2 space-y-4">
          <h3 className="font-extrabold text-sm tracking-wider uppercase text-gray-400">Tren Pendapatan Bulanan</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyEarnings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="label" stroke="#666" fontSize={10} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} tickFormatter={(val) => `Rp ${val / 1000}k`} />
                <Tooltip
                  formatter={formatTooltipValue}
                  contentStyle={{ backgroundColor: "#1f1f1f", borderColor: "#2b2b2b", borderRadius: "12px" }}
                  labelStyle={{ color: "#fff", fontWeight: "bold" }}
                />
                <Bar dataKey="total" fill="#f5b731" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category breakdown pie chart */}
        <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 space-y-4 flex flex-col justify-between">
          <h3 className="font-extrabold text-sm tracking-wider uppercase text-gray-400">Proporsi Kategori Anggota</h3>
          
          {pieData.length > 0 ? (
            <>
              <div className="h-[200px] w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => formatRupiah(Number(val) || 0)}
                      contentStyle={{ backgroundColor: "#1f1f1f", borderColor: "#2b2b2b", borderRadius: "12px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute text-center">
                  <span className="text-[10px] text-gray-500 font-extrabold uppercase block leading-none">Total</span>
                  <span className="text-base font-black text-white block mt-0.5">
                    {formatRupiah(pieData.reduce((acc, curr) => acc + curr.value, 0))}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#222] text-xs font-bold">
                {pieData.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-gray-400">{item.name}</span>
                    </div>
                    <span className="text-white">{formatRupiah(item.value)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-zinc-650 text-xs font-semibold py-20 text-center">Tidak ada data untuk diagram kategori.</p>
          )}
        </div>
      </div>

      {/* Daily line chart & Type breakdown split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Daily chart of selected month */}
        <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 lg:col-span-2 space-y-4">
          <h3 className="font-extrabold text-sm tracking-wider uppercase text-gray-400">
            Detail Pendapatan Harian ({months.find(m => m.value === selectedMonth)?.label} {selectedYear})
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyEarnings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="day" stroke="#666" fontSize={10} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} tickFormatter={(val) => `Rp ${val / 1000}k`} />
                <Tooltip
                  formatter={formatTooltipValue}
                  contentStyle={{ backgroundColor: "#1f1f1f", borderColor: "#2b2b2b", borderRadius: "12px" }}
                />
                <Line type="monotone" dataKey="total" stroke="#f5b731" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick info breakdown by membership type */}
        <div className="bg-[#161616] border border-[#222] rounded-3xl p-6 space-y-5">
          <h3 className="font-extrabold text-sm tracking-wider uppercase text-gray-400">Breakdown Tipe Langganan</h3>
          
          <div className="space-y-4 text-xs font-bold">
            <div className="p-4 bg-[#1f1f1f] border border-[#2b2b2b] rounded-2xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Harian (DAILY)</span>
                <span className="text-[#f5b731] font-black">{formatRupiah(earningsByType?.DAILY?.total || 0)}</span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-gray-500 pt-2 border-t border-[#2b2b2b]">
                <span>Frekuensi Transaksi</span>
                <span>{earningsByType?.DAILY?.count || 0} Kali</span>
              </div>
            </div>

            <div className="p-4 bg-[#1f1f1f] border border-[#2b2b2b] rounded-2xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Bulanan (MONTHLY)</span>
                <span className="text-[#f5b731] font-black">{formatRupiah(earningsByType?.MONTHLY?.total || 0)}</span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-gray-500 pt-2 border-t border-[#2b2b2b]">
                <span>Frekuensi Transaksi</span>
                <span>{earningsByType?.MONTHLY?.count || 0} Kali</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/dashboard/pembayaran"
                className="w-full py-3.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-center flex items-center justify-center gap-2 transition"
              >
                Lihat Seluruh Riwayat Pembayaran
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
