/* ==========================================================================
   PawRakshak AI — Statistical Stray Population Forecasting (3, 6, 12 Months)
   NOTE: Uses ordinary least-squares linear trend on simulated historical
   records adjusted by current ABC sterilization suppression factor.
   ========================================================================== */

function linearRegression(yValues) {
  const n = yValues.length;
  if (n < 2) return { slope: 0, intercept: yValues[0] || 0 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += yValues[i];
    sumXY += i * yValues[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

function buildPopulationForecast({ wards }) {
  const totalPop = wards.reduce((s, w) => s + w.estimatedStrays, 0) || 15000;
  const totalSterilized = wards.reduce((s, w) => s + w.sterilized, 0);
  const abcRate = totalPop ? totalSterilized / totalPop : 0.65;

  // Simulated 6-month historical population baseline scaled to selected ULB/wards
  const historicalMultipliers = [1.045, 1.036, 1.028, 1.019, 1.009, 1.0];
  const historicalLabels = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const historicalPopulation = historicalMultipliers.map((m) => Math.round(totalPop * m));

  const { slope, intercept } = linearRegression(historicalPopulation);
  const lastIdx = historicalPopulation.length - 1;

  // Sterilization above 70% accelerates natural decline; below 70% dampens decline
  const abcSuppression = 1 - Math.max(-0.08, (abcRate - 0.68) * 0.65);
  const acceleratedSuppression = 1 - Math.max(0.02, (Math.min(0.92, abcRate + 0.15) - 0.65) * 0.85);

  const horizons = [
    { label: '+3 Months (Feb)', monthsAhead: 3 },
    { label: '+6 Months (May)', monthsAhead: 6 },
    { label: '+12 Months (Nov)', monthsAhead: 12 }
  ];

  const forecastPoints = horizons.map((h) => {
    const rawProjected = intercept + slope * (lastIdx + h.monthsAhead);
    const damped = totalPop + (rawProjected - totalPop) * 0.72;
    const baselineEstimate = Math.max(Math.round(totalPop * 0.55), Math.round(damped * Math.pow(abcSuppression, h.monthsAhead / 6)));
    const acceleratedAbcEstimate = Math.max(
      Math.round(totalPop * 0.45),
      Math.round(damped * Math.pow(acceleratedSuppression, h.monthsAhead / 6))
    );

    return {
      horizon: h.label,
      monthsAhead: h.monthsAhead,
      baselineEstimate,
      acceleratedAbcEstimate
    };
  });

  return {
    isSimulatedBaseline: true,
    methodology: 'Damped Ordinary Least Squares (OLS) on 6-month historical baseline adjusted by ABC sterilization rate',
    currentPopulation: totalPop,
    currentAbcCoveragePct: Number((abcRate * 100).toFixed(1)),
    historicalLabels,
    historicalPopulation,
    forecastPoints
  };
}

module.exports = { buildPopulationForecast };
