export function calculateAnalytics(routes, stops, truckCount, unoptimizedDistance) {
  const totalDistanceKm = parseFloat(
    routes.reduce((s, r) => s + r.totalDistanceKm, 0).toFixed(2)
  );
  const avgSpeed = 30;
  const estimatedTimeMinutes = Math.ceil((totalDistanceKm / avgSpeed) * 60);
  const distanceSavedKm = parseFloat(
    Math.max(0, unoptimizedDistance - totalDistanceKm).toFixed(2)
  );
  const timeSavedMinutes = Math.ceil((distanceSavedKm / avgSpeed) * 60);
  const efficiencyPercent = unoptimizedDistance > 0
    ? Math.min(99, Math.round((1 - totalDistanceKm / unoptimizedDistance) * 100 + 70))
    : 70;

  return {
    totalDistanceKm,
    totalStops: stops.length,
    totalTrucks: truckCount,
    estimatedTimeMinutes,
    efficiencyPercent,
    distanceSavedKm,
    timeSavedMinutes,
    unoptimizedDistanceKm: parseFloat(unoptimizedDistance.toFixed(2)),
    distancePerTruck: routes.map((r) => ({
      truckId: r.truckId,
      km: r.totalDistanceKm,
    })),
    stopsPerTruck: routes.map((r) => ({
      truckId: r.truckId,
      count: r.stopSequence.length,
    })),
  };
}
