/* ==========================================================================
   PawRakshak AI — Transparent Ward-Wise Zoonotic Risk Model
   Weights:
     - Animal Bite Reports (25%)
     - Suspected Disease / Rabies Incidents (25%)
     - Vaccination Coverage Gap (25%)
     - Stray Animal Density (15%)
     - Recent Incident Frequency (10%)
   Classifications:
     - 0 - 39   : Low
     - 40 - 64  : Moderate
     - 65 - 100 : High
   ========================================================================== */

function clamp100(n) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function classifyRisk(score) {
  if (score >= 65) return 'High';
  if (score >= 40) return 'Moderate';
  return 'Low';
}

function computeWardRiskAnalysis({ wards, complaints, riskReports, animals }) {
  const now = Date.now();
  const sevenDaysMs = 7 * 86400000;

  return wards.map((w) => {
    const wardKey = w.name.split('&')[0].trim().toLowerCase();
    const wardComplaints = complaints.filter(
      (c) =>
        c.ulb === w.ulb &&
        (c.ward.toLowerCase().includes(wardKey) || c.ward.toLowerCase().includes(`ward ${w.wardNumber}`))
    );

    const baseRisk = riskReports.find(
      (r) => r.ulb === w.ulb && r.zone.toLowerCase().includes(wardKey)
    );

    const liveBites = wardComplaints.filter((c) => c.category.toLowerCase().includes('bite')).length;
    const totalBites30d = (baseRisk?.bites30d || 2) + liveBites;

    const suspectedDiseaseIncidents = wardComplaints.filter(
      (c) =>
        c.category.toLowerCase().includes('rabies') ||
        c.category.toLowerCase().includes('illness') ||
        c.severity === 'Critical'
    ).length;

    const wardAnimals = animals.filter((a) => a.ulb === w.ulb && a.ward.toLowerCase().includes(`ward ${w.wardNumber}`));
    const liveVaxRate =
      wardAnimals.length > 0
        ? Math.round((wardAnimals.filter((a) => a.arvStatus === 'Vaccinated').length / wardAnimals.length) * 100)
        : null;

    const baseVaxRate = w.estimatedStrays ? Math.round((w.vaccinated / w.estimatedStrays) * 100) : 70;
    const vaccinationCoveragePct = liveVaxRate !== null ? Math.round((baseVaxRate + liveVaxRate) / 2) : baseVaxRate;

    const recentIncidents7d = wardComplaints.filter(
      (c) => now - new Date(c.createdAt).getTime() <= sevenDaysMs
    ).length;

    // Normalize each factor on 0-100 scale transparently
    const biteScore = clamp100((totalBites30d / 28) * 100);
    const diseaseScore = clamp100(suspectedDiseaseIncidents * 35 + (baseRisk?.riskLevel === 'Critical' ? 30 : 0));
    const vaxGapScore = clamp100(100 - vaccinationCoveragePct);
    const densityScore = clamp100((w.estimatedStrays / 2600) * 100);
    const recentFreqScore = clamp100(recentIncidents7d * 25);

    const totalScore = clamp100(
      0.25 * biteScore +
      0.25 * diseaseScore +
      0.25 * vaxGapScore +
      0.15 * densityScore +
      0.10 * recentFreqScore
    );

    const classification = classifyRisk(totalScore);

    return {
      wardId: w.id,
      code: w.code,
      ulb: w.ulb,
      wardNumber: w.wardNumber,
      name: w.name,
      estimatedStrays: w.estimatedStrays,
      vaccinationCoveragePct,
      totalBites30d,
      suspectedDiseaseIncidents,
      recentIncidents7d,
      factors: {
        biteScore,
        diseaseScore,
        vaxGapScore,
        densityScore,
        recentFreqScore
      },
      totalScore,
      classification
    };
  });
}

module.exports = { computeWardRiskAnalysis, classifyRisk };
