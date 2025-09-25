export interface Coordinate {
  lat: number;
  lng: number;
}

export interface TransectPoint {
  id: number;
  start: Coordinate;
  end: Coordinate;
  distance: number;
  change: number;
  bearing: number;
}

export function calculateDistance(point1: Coordinate, point2: Coordinate): number {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (point1.lat * Math.PI) / 180;
  const φ2 = (point2.lat * Math.PI) / 180;
  const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
  const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function calculateBearing(point1: Coordinate, point2: Coordinate): number {
  const φ1 = (point1.lat * Math.PI) / 180;
  const φ2 = (point2.lat * Math.PI) / 180;
  const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  const θ = Math.atan2(y, x);
  return ((θ * 180) / Math.PI + 360) % 360;
}

export function generateTransects(
  shoreline1: Coordinate[],
  shoreline2: Coordinate[],
  interval: number = 50
): TransectPoint[] {
  const transects: TransectPoint[] = [];
  
  if (shoreline1.length === 0) return transects;

  // Generate transects at regular intervals along the first shoreline
  for (let i = 0; i < shoreline1.length - 1; i += Math.max(1, Math.floor(interval / 10))) {
    const point1 = shoreline1[i];
    const point2 = shoreline1[i + 1] || point1;
    
    // Find the nearest point on the second shoreline
    let nearestPoint = shoreline2[0];
    let minDistance = Infinity;
    
    if (shoreline2.length > 0) {
      for (const point of shoreline2) {
        const distance = calculateDistance(point1, point);
        if (distance < minDistance) {
          minDistance = distance;
          nearestPoint = point;
        }
      }
    } else {
      // If no second shoreline, create a perpendicular transect
      const bearing = calculateBearing(point1, point2);
      const perpBearing = (bearing + 90) % 360;
      const distance = 100; // Default 100m transect
      
      nearestPoint = {
        lat: point1.lat + (distance / 111000) * Math.cos((perpBearing * Math.PI) / 180),
        lng: point1.lng + (distance / (111000 * Math.cos((point1.lat * Math.PI) / 180))) * Math.sin((perpBearing * Math.PI) / 180),
      };
      minDistance = distance;
    }

    transects.push({
      id: transects.length + 1,
      start: point1,
      end: nearestPoint,
      distance: interval,
      change: shoreline2.length > 0 ? minDistance : 0,
      bearing: calculateBearing(point1, nearestPoint),
    });
  }

  return transects;
}

export function convertGeoJSONToCoordinates(geoJSON: any): Coordinate[] {
  const coordinates: Coordinate[] = [];
  
  if (!geoJSON || !geoJSON.features) return coordinates;

  geoJSON.features.forEach((feature: any) => {
    if (feature.geometry && feature.geometry.coordinates) {
      const coords = feature.geometry.coordinates;
      
      if (feature.geometry.type === 'LineString') {
        coords.forEach(([lng, lat]: [number, number]) => {
          coordinates.push({ lat, lng });
        });
      } else if (feature.geometry.type === 'MultiLineString') {
        coords.forEach((lineString: number[][]) => {
          lineString.forEach((coord: number[]) => {
            const [lng, lat] = coord as [number, number];
            coordinates.push({ lat, lng });
          });
        });
      }
    }
  });

  return coordinates;
}

export function createTransectGeoJSON(transects: TransectPoint[]): any {
  return {
    type: "FeatureCollection",
    features: transects.map(transect => ({
      type: "Feature",
      properties: {
        transectId: transect.id,
        distance: transect.distance,
        change: transect.change,
        changeType: transect.change > 0 ? 'advance' : transect.change < 0 ? 'retreat' : 'no_change',
        bearing: transect.bearing,
      },
      geometry: {
        type: "LineString",
        coordinates: [
          [transect.start.lng, transect.start.lat],
          [transect.end.lng, transect.end.lat],
        ],
      },
    })),
  };
}

export function generateTransectCSV(transects: TransectPoint[]): string {
  const headers = ['transect_id', 'start_lat', 'start_lng', 'end_lat', 'end_lng', 'distance_m', 'change_m', 'change_type', 'bearing_deg'];
  
  const rows = transects.map(transect => [
    transect.id,
    transect.start.lat.toFixed(6),
    transect.start.lng.toFixed(6),
    transect.end.lat.toFixed(6),
    transect.end.lng.toFixed(6),
    transect.distance.toFixed(1),
    transect.change.toFixed(1),
    transect.change > 0 ? 'advance' : transect.change < 0 ? 'retreat' : 'no_change',
    transect.bearing.toFixed(1),
  ]);

  return [headers, ...rows].map(row => row.join(',')).join('\n');
}

export function validateGeoJSON(geoJSON: any): boolean {
  try {
    if (!geoJSON || typeof geoJSON !== 'object') return false;
    if (geoJSON.type !== 'FeatureCollection') return false;
    if (!Array.isArray(geoJSON.features)) return false;
    
    return geoJSON.features.every((feature: any) => {
      return (
        feature.type === 'Feature' &&
        feature.geometry &&
        feature.geometry.type &&
        feature.geometry.coordinates &&
        Array.isArray(feature.geometry.coordinates)
      );
    });
  } catch {
    return false;
  }
}

export function extractImageBounds(metadata: any): { bounds?: [number, number, number, number] } {
  try {
    if (metadata && metadata.coordinates && metadata.coordinates.bounds) {
      const bounds = metadata.coordinates.bounds;
      if (Array.isArray(bounds) && bounds.length === 4) {
        return { bounds: bounds as [number, number, number, number] };
      }
    }
    return {};
  } catch {
    return {};
  }
}
