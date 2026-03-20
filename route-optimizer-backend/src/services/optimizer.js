/**
 * Vehicle Routing Problem (VRP) solver
 * Implements: Haversine distance, k-means clustering, Nearest-Neighbour, 2-opt
 */

const EARTH_RADIUS_KM = 6371;

// ─── Distance utilities ───────────────────────────────────────────────────────

export function haversine(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildDistanceMatrix(points) {
  const n = points.length;
  const matrix = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = haversine(points[i].lat, points[i].lng, points[j].lat, points[j].lng);
      matrix[i][j] = d;
      matrix[j][i] = d;
    }
  }
  return matrix;
}

// ─── K-means geographic clustering ───────────────────────────────────────────

export function clusterStops(stops, k) {
  if (stops.length === 0) return Array.from({ length: k }, () => []);
  if (stops.length <= k) {
    // Assign one stop per cluster, fill rest empty
    return stops.map((s) => [s]).concat(
      Array.from({ length: k - stops.length }, () => [])
    );
  }

  // Initialize centroids by splitting by longitude
  const sorted = [...stops].sort((a, b) => a.lng - b.lng);
  const chunkSize = Math.ceil(sorted.length / k);
  let centroids = Array.from({ length: k }, (_, i) => {
    const chunk = sorted.slice(i * chunkSize, (i + 1) * chunkSize);
    const lat = chunk.reduce((s, c) => s + c.lat, 0) / chunk.length;
    const lng = chunk.reduce((s, c) => s + c.lng, 0) / chunk.length;
    return { lat, lng };
  });

  let clusters = Array.from({ length: k }, () => []);
  for (let iter = 0; iter < 20; iter++) {
    clusters = Array.from({ length: k }, () => []);
    for (const stop of stops) {
      let minDist = Infinity;
      let minIdx = 0;
      centroids.forEach((c, i) => {
        const d = haversine(stop.lat, stop.lng, c.lat, c.lng);
        if (d < minDist) { minDist = d; minIdx = i; }
      });
      clusters[minIdx].push(stop);
    }
    // Recompute centroids
    centroids = clusters.map((cluster, i) => {
      if (cluster.length === 0) return centroids[i];
      return {
        lat: cluster.reduce((s, c) => s + c.lat, 0) / cluster.length,
        lng: cluster.reduce((s, c) => s + c.lng, 0) / cluster.length,
      };
    });
  }
  return clusters;
}

// ─── Nearest Neighbour TSP ────────────────────────────────────────────────────

export function nearestNeighbour(depotIndex, stopIndices, matrix) {
  const unvisited = new Set(stopIndices);
  const route = [];
  let current = depotIndex;

  while (unvisited.size > 0) {
    let nearest = null;
    let nearestDist = Infinity;
    for (const idx of unvisited) {
      if (matrix[current][idx] < nearestDist) {
        nearestDist = matrix[current][idx];
        nearest = idx;
      }
    }
    route.push(nearest);
    unvisited.delete(nearest);
    current = nearest;
  }
  return route;
}

// ─── 2-opt improvement ────────────────────────────────────────────────────────

export function calculateRouteDistance(routeIndices, matrix) {
  let total = 0;
  for (let i = 0; i < routeIndices.length - 1; i++) {
    total += matrix[routeIndices[i]][routeIndices[i + 1]];
  }
  return total;
}

export function twoOpt(route, matrix) {
  // route includes depot at start (index 0) and end
  let improved = true;
  let best = [...route];

  while (improved) {
    improved = false;
    for (let i = 1; i < best.length - 2; i++) {
      for (let j = i + 1; j < best.length - 1; j++) {
        const current =
          matrix[best[i - 1]][best[i]] + matrix[best[j]][best[j + 1]];
        const swapped =
          matrix[best[i - 1]][best[j]] + matrix[best[i]][best[j + 1]];
        if (swapped < current - 1e-10) {
          // Reverse segment [i..j]
          const newRoute = [
            ...best.slice(0, i),
            ...best.slice(i, j + 1).reverse(),
            ...best.slice(j + 1),
          ];
          best = newRoute;
          improved = true;
        }
      }
    }
  }
  return best;
}

// ─── Unoptimized baseline ─────────────────────────────────────────────────────

export function calculateUnoptimizedDistance(stops, depot, k) {
  if (stops.length === 0) return 0;
  const points = [depot, ...stops];
  const matrix = buildDistanceMatrix(points);
  const depotIdx = 0;
  const chunkSize = Math.ceil(stops.length / k);
  let total = 0;
  for (let i = 0; i < k; i++) {
    const chunk = stops.slice(i * chunkSize, (i + 1) * chunkSize);
    if (chunk.length === 0) continue;
    const indices = chunk.map((_, j) => i * chunkSize + j + 1); // +1 for depot at 0
    const ordered = nearestNeighbour(depotIdx, indices, matrix);
    const fullRoute = [depotIdx, ...ordered, depotIdx];
    total += calculateRouteDistance(fullRoute, matrix);
  }
  return parseFloat(total.toFixed(2));
}

// ─── Master VRP solver ────────────────────────────────────────────────────────

export async function runVRP(sessionId, stops, depot, truckCount, algorithm = 'nearest_neighbour_2opt') {
  if (stops.length === 0) throw new Error('No stops to optimize');

  const points = [depot, ...stops]; // index 0 = depot
  const matrix = buildDistanceMatrix(points);
  const clusters = clusterStops(stops, truckCount);

  const routes = [];
  for (let i = 0; i < truckCount; i++) {
    const cluster = clusters[i];
    if (cluster.length === 0) continue;

    // Offset indices to match the full points array (depot at 0)
    const stopIndices = cluster.map((s) => stops.indexOf(s) + 1);
    const ordered = nearestNeighbour(0, stopIndices, matrix);

    let fullRoute = [0, ...ordered, 0];
    if (algorithm.includes('2opt') || algorithm.includes('3opt')) {
      fullRoute = twoOpt(fullRoute, matrix);
    }

    const distance = parseFloat(calculateRouteDistance(fullRoute, matrix).toFixed(2));
    const durationMinutes = Math.ceil((distance / 30) * 60);

    // Build stop sequence (exclude depot at start/end)
    const stopSequence = fullRoute.slice(1, -1).map((idx, order) => {
      const stop = stops[idx - 1];
      return {
        order: order + 1,
        stopId: stop.id,
        address: stop.address,
        lat: stop.lat,
        lng: stop.lng,
        arrivalEstimate: new Date(
          Date.now() + (order + 1) * (durationMinutes / fullRoute.length) * 60000
        ).toISOString(),
      };
    });

    const polylineCoords = [
      { lat: depot.lat, lng: depot.lng },
      ...fullRoute.slice(1, -1).map((idx) => ({
        lat: stops[idx - 1].lat,
        lng: stops[idx - 1].lng,
      })),
      { lat: depot.lat, lng: depot.lng },
    ];

    routes.push({
      truckId: i + 1,
      totalDistanceKm: distance,
      estimatedDurationMinutes: durationMinutes,
      stopSequence,
      polylineCoords,
    });
  }

  return routes;
}
