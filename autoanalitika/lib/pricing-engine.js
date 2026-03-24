// Base price ranges by brand (fallback when no real data)
const BASE_PRICES = {
  "Volkswagen": { min: 3500, max: 45000 },
  "Mercedes-Benz": { min: 5000, max: 65000 },
  "BMW": { min: 5000, max: 60000 },
  "Audi": { min: 4500, max: 55000 },
  "Opel": { min: 2500, max: 30000 },
  "Renault": { min: 2000, max: 28000 },
  "Peugeot": { min: 2000, max: 32000 },
  "Toyota": { min: 3000, max: 50000 },
  "Škoda": { min: 3000, max: 35000 },
  "Ford": { min: 2500, max: 35000 },
  "Hyundai": { min: 3000, max: 38000 },
  "Kia": { min: 3000, max: 38000 },
  "Fiat": { min: 1500, max: 25000 },
  "Citroën": { min: 2000, max: 30000 },
  "Seat": { min: 3000, max: 32000 },
  "Dacia": { min: 2000, max: 22000 },
  "Nissan": { min: 2500, max: 35000 },
  "Mazda": { min: 3500, max: 38000 },
};

const FUEL_MOD = { diesel: 1.08, petrol: 1.0, hybrid: 1.15, electric: 1.2, lpg: 0.92 };
const BODY_MOD = { suv: 1.12, wagon: 1.04, coupe: 1.08, cabrio: 1.1, sedan: 1.0, hatch: 0.96, minivan: 0.98 };
const ORIGIN_MOD = { de: 1.05, ch: 1.08, nl: 1.03, it: 0.97, fr: 1.0, mk: 0.95, other: 0.98 };

// Formula-based estimation (fallback)
function formulaEstimate(make, year, mileage, fuel, transmission, body, origin) {
  const brand = BASE_PRICES[make];
  if (!brand) return null;

  const age = 2025 - parseInt(year);
  const km = parseInt(mileage) || 0;

  let base = brand.max - (age * (brand.max - brand.min) / 20);
  base = Math.max(base, brand.min);
  base *= Math.max(0.4, 1 - (km / 500000));
  base *= (FUEL_MOD[fuel] || 1);
  if (transmission === 'auto') base *= 1.06;
  base *= (BODY_MOD[body] || 1);
  base *= (ORIGIN_MOD[origin] || 1);

  const estimated = Math.round(base / 50) * 50;
  return {
    low: Math.round(estimated * 0.88 / 50) * 50,
    estimated,
    high: Math.round(estimated * 1.12 / 50) * 50,
    dataPoints: 0,
    method: 'formula',
  };
}

// Data-driven estimation (uses real database records)
export function dataEstimate(stats, fallbackArgs) {
  if (!stats || stats.count < 3) {
    return formulaEstimate(...fallbackArgs);
  }

  const estimated = Math.round(stats.avg_price / 50) * 50;
  const range = stats.max_price - stats.min_price;
  const low = Math.round((estimated - range * 0.3) / 50) * 50;
  const high = Math.round((estimated + range * 0.3) / 50) * 50;

  return {
    low: Math.max(low, Math.round(stats.min_price * 0.9 / 50) * 50),
    estimated,
    high: Math.min(high, Math.round(stats.max_price * 1.1 / 50) * 50),
    dataPoints: Number(stats.count),
    avgSalePrice: stats.avg_sale_price ? Math.round(stats.avg_sale_price / 50) * 50 : null,
    soldCount: Number(stats.sold_count),
    method: 'data',
  };
}

export { formulaEstimate };
