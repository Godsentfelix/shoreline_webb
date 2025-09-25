import L from "leaflet";

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface GeoJSONFeature {
  type: string;
  properties: Record<string, any>;
  geometry: {
    type: string;
    coordinates: number[][] | number[][][];
  };
}

export function createShorelineLayer(geoJSON: any, color: string = '#3b82f6'): L.GeoJSON {
  return L.geoJSON(geoJSON, {
    style: {
      color,
      weight: 3,
      opacity: 0.8,
      fillOpacity: 0.1,
    },
    onEachFeature: (feature, layer) => {
      if (feature.properties) {
        const props = feature.properties;
        layer.bindPopup(`
          <div class="text-sm">
            <strong>Shoreline Data</strong><br>
            ${props.confidence ? `Confidence: ${(props.confidence * 100).toFixed(1)}%<br>` : ''}
            ${props.type ? `Type: ${props.type}<br>` : ''}
            ${props.date ? `Date: ${props.date}` : ''}
          </div>
        `);
      }
    },
  });
}

export function createTransectLayer(geoJSON: any): L.GeoJSON {
  return L.geoJSON(geoJSON, {
    style: (feature) => ({
      color: '#6b7280',
      weight: 2,
      opacity: 0.6,
    }),
    pointToLayer: (feature, latlng) => {
      const change = feature.properties?.change || 0;
      const color = change > 0 ? '#10b981' : change < 0 ? '#f59e0b' : '#6b7280';
      
      return L.circleMarker(latlng, {
        radius: 4,
        fillColor: color,
        color: 'white',
        weight: 1,
        opacity: 1,
        fillOpacity: 0.8,
      });
    },
    onEachFeature: (feature, layer) => {
      if (feature.properties) {
        const props = feature.properties;
        const change = props.change || 0;
        const changeType = change > 0 ? 'Advance' : change < 0 ? 'Retreat' : 'No Change';
        
        layer.bindPopup(`
          <div class="text-sm">
            <strong>Transect ${props.transectId || 'Unknown'}</strong><br>
            Change: ${Math.abs(change).toFixed(1)}m (${changeType})<br>
            ${props.distance ? `Distance: ${props.distance}m<br>` : ''}
            ${props.bearing ? `Bearing: ${props.bearing.toFixed(1)}°` : ''}
          </div>
        `);
      }
    },
  });
}

export function fitMapToGeoJSON(map: L.Map, geoJSONs: any[]): void {
  try {
    const allFeatures: L.Layer[] = [];
    
    geoJSONs.forEach(geoJSON => {
      if (geoJSON && geoJSON.features) {
        geoJSON.features.forEach((feature: GeoJSONFeature) => {
          const layer = L.geoJSON(feature);
          allFeatures.push(layer);
        });
      }
    });
    
    if (allFeatures.length > 0) {
      const group = L.featureGroup(allFeatures);
      map.fitBounds(group.getBounds(), { 
        padding: [20, 20],
        maxZoom: 16
      });
    }
  } catch (error) {
    console.warn('Could not fit map to GeoJSON bounds:', error);
  }
}

export function calculateMapBounds(geoJSON: any): MapBounds | null {
  try {
    if (!geoJSON || !geoJSON.features) return null;
    
    let minLat = Infinity, maxLat = -Infinity;
    let minLng = Infinity, maxLng = -Infinity;
    
    geoJSON.features.forEach((feature: GeoJSONFeature) => {
      const coords = feature.geometry.coordinates;
      
      const flattenCoords = (coordArray: any[]): number[][] => {
        if (typeof coordArray[0] === 'number') {
          return [coordArray as number[]];
        }
        return coordArray.flatMap(flattenCoords);
      };
      
      const allCoords = flattenCoords(coords);
      
      allCoords.forEach(([lng, lat]: number[]) => {
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
      });
    });
    
    return {
      north: maxLat,
      south: minLat,
      east: maxLng,
      west: minLng,
    };
  } catch (error) {
    console.warn('Could not calculate bounds from GeoJSON:', error);
    return null;
  }
}

export const MAP_STYLES = {
  terrain: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>',
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>',
  },
};
