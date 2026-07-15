export const PRICING: Record<string, Record<string, number>> = {
  STUDENT: {
    DAILY: 10000,
    MONTHLY: 100000,
  },
  STAFF: {
    DAILY: 15000,
    MONTHLY: 150000,
  },
  PUBLIC: {
    DAILY: 20000,
    MONTHLY: 200000,
  },
};

export function getPrice(userType: string, membershipType: string): number {
  return PRICING[userType]?.[membershipType] ?? 0;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
