// Display: 150000 kobo -> "₦1,500"
export function formatNaira(kobo: number): string {
  return (
    "₦" +
    (kobo / 100).toLocaleString("en-NG", {
      minimumFractionDigits: kobo % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

// Input: what the user types ("1,500") -> kobo (150000), or null if invalid
export function nairaToKobo(input: string): number | null {
  const n = Number(input.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
