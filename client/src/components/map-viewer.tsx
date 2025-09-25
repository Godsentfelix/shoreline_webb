import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Map } from "lucide-react";

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapViewerProps {
  images: any[];
  analyses?: any;
  selectedImages: string[];
  analysisResults?: any;
}

export function MapViewer({ images, analyses, selectedImages, analysisResults }: MapViewerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    terrain?: L.TileLayer;
    labels?: L.TileLayer;
    osm?: L.TileLayer;
    shoreline?: L.LayerGroup;
    transects?: L.LayerGroup;
    uploadedImages?: L.LayerGroup;
  }>({});
  
  const [layerStates, setLayerStates] = useState({
    terrain: true,
    labels: true,
    osm: false,
    shoreline: true,
    transects: true,
    uploadedImages: true,
  });

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, {
      center: [0, 0],
      zoom: 2,
      zoomControl: true,
    });

    // Terrain + Labels layer (default)
    const terrainLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; <a href="https://www.esri.com/">Esri</a>',
        maxZoom: 19,
      }
    );
    
    // Labels overlay for terrain
    const labelsLayer = L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '',
        maxZoom: 19,
        opacity: 0.8
      }
    );

    // OpenStreetMap layer
    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    });

    // Shoreline layer group
    const shorelineLayer = L.layerGroup();
    
    // Transects layer group
    const transectsLayer = L.layerGroup();
    
    // Uploaded images layer group
    const uploadedImagesLayer = L.layerGroup();

    // Add default layers
    terrainLayer.addTo(map);
    labelsLayer.addTo(map);
    shorelineLayer.addTo(map);
    transectsLayer.addTo(map);
    uploadedImagesLayer.addTo(map);

    // Store references
    mapInstanceRef.current = map;
    layersRef.current = {
      terrain: terrainLayer,
      labels: labelsLayer,
      osm: osmLayer,
      shoreline: shorelineLayer,
      transects: transectsLayer,
      uploadedImages: uploadedImagesLayer,
    };

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update map layers when images or analyses change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const { shoreline: shorelineLayer, transects: transectsLayer, uploadedImages: uploadedImagesLayer } = layersRef.current;

    // Clear existing layers
    shorelineLayer?.clearLayers();
    transectsLayer?.clearLayers();
    uploadedImagesLayer?.clearLayers();

    // Add uploaded georeferenced images
    if (images && images.length > 0 && layerStates.uploadedImages) {
      images.forEach((image: any) => {
        if (image.isGeoreferenced && image.metadata?.coordinates?.bounds) {
          const bounds = image.metadata.coordinates.bounds;
          // Create a rectangle to show the image bounds
          const rectangle = L.rectangle(
            [[bounds[1], bounds[0]], [bounds[3], bounds[2]]],
            {
              color: '#3b82f6',
              weight: 2,
              fillOpacity: 0.1,
              fillColor: '#3b82f6'
            }
          );
          // Safely escape content to prevent XSS
          const escapeHtml = (text: any) => String(text || 'Unknown').replace(/[<>"'&]/g, '');
          const fileName = escapeHtml(image.fileName);
          const size = escapeHtml(image.metadata?.size);
          const resolution = escapeHtml(image.metadata?.resolution);
          const crs = escapeHtml(image.metadata?.crs);
          const date = escapeHtml(image.metadata?.date);
          
          rectangle.bindPopup(`
            <strong>${fileName}</strong><br>
            Size: ${size}<br>
            Resolution: ${resolution}<br>
            CRS: ${crs}<br>
            Date: ${date}
          `);
          uploadedImagesLayer?.addLayer(rectangle);
        }
      });
    }

    // Add shoreline data
    if (analyses?.shoreline && layerStates.shoreline) {
      analyses.shoreline.forEach((analysis: any, index: number) => {
        const geoJSON = analysis.shorelineGeoJSON;
        if (geoJSON && geoJSON.features) {
          const layer = L.geoJSON(geoJSON, {
            style: {
              color: index === 0 ? '#3b82f6' : '#ef4444', // Blue for primary, red for secondary
              weight: 3,
              opacity: 0.8,
            },
            onEachFeature: (feature, layer) => {
              if (feature.properties) {
                const escapeHtml = (text: any) => String(text || 'Unknown').replace(/[<>"'&]/g, '');
                const confidence = Number(feature.properties.confidence || 0) * 100;
                const type = escapeHtml(feature.properties.type);
                layer.bindPopup(`
                  <strong>Shoreline Analysis</strong><br>
                  Confidence: ${confidence.toFixed(1)}%<br>
                  Type: ${type}
                `);
              }
            },
          });
          shorelineLayer?.addLayer(layer);
        }
      });
    }

    // Add transect data
    if (analyses?.transect && layerStates.transects) {
      analyses.transect.forEach((analysis: any) => {
        const geoJSON = analysis.transectsGeoJSON;
        if (geoJSON && geoJSON.features) {
          const layer = L.geoJSON(geoJSON, {
            style: {
              color: '#6b7280',
              weight: 2,
              opacity: 0.6,
            },
            pointToLayer: (feature, latlng) => {
              const change = feature.properties?.change || 0;
              const color = change > 0 ? '#10b981' : '#f59e0b'; // Green for advance, orange for retreat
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
                const escapeHtml = (text: any) => String(text || 'Unknown').replace(/[<>"'&]/g, '');
                const change = Number(feature.properties.change || 0);
                const changeType = change > 0 ? 'Advance' : 'Retreat';
                const transectId = escapeHtml(feature.properties.transectId);
                const distance = Number(feature.properties.distance || 0);
                layer.bindPopup(`
                  <strong>Transect ${transectId}</strong><br>
                  Change: ${Math.abs(change).toFixed(1)}m (${changeType})<br>
                  Distance: ${distance.toFixed(1)}m
                `);
              }
            },
          });
          transectsLayer?.addLayer(layer);
        }
      });
    }

    // Auto-zoom to content if available
    try {
      const boundsToFit: L.LatLngBounds[] = [];
      
      // Add bounds from uploaded images
      if (images && images.length > 0) {
        images.forEach((image: any) => {
          if (image.isGeoreferenced && image.metadata?.coordinates?.bounds) {
            const bounds = image.metadata.coordinates.bounds;
            boundsToFit.push(L.latLngBounds(
              [bounds[1], bounds[0]], 
              [bounds[3], bounds[2]]
            ));
          }
        });
      }
      
      // Add bounds from shoreline analyses
      if (analyses?.shoreline && analyses.shoreline.length > 0) {
        const allFeatures: any[] = [];
        analyses.shoreline.forEach((analysis: any) => {
          if (analysis.shorelineGeoJSON?.features) {
            allFeatures.push(...analysis.shorelineGeoJSON.features);
          }
        });
        
        if (allFeatures.length > 0) {
          const group = L.featureGroup(allFeatures.map(f => L.geoJSON(f)));
          boundsToFit.push(group.getBounds());
        }
      }
      
      // Fit to combined bounds
      if (boundsToFit.length > 0) {
        const combinedBounds = boundsToFit.reduce((acc, bounds) => acc.extend(bounds));
        map.fitBounds(combinedBounds, { padding: [20, 20] });
      }
    } catch (error) {
      console.warn('Could not fit bounds to data:', error);
    }
  }, [images, analyses, layerStates]);

  // Handle layer toggle
  const handleLayerToggle = (layerName: keyof typeof layerStates) => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const newState = !layerStates[layerName];
    
    setLayerStates(prev => ({ ...prev, [layerName]: newState }));

    const layer = layersRef.current[layerName];
    if (!layer) return;

    if (layerName === 'terrain' || layerName === 'osm') {
      // Handle base layers
      if (newState) {
        layer.addTo(map);
        // Remove other base layer
        const otherBaseLayer = layerName === 'terrain' ? layersRef.current.osm : layersRef.current.terrain;
        if (otherBaseLayer && map.hasLayer(otherBaseLayer)) {
          map.removeLayer(otherBaseLayer);
        }
        setLayerStates(prev => ({ 
          ...prev, 
          terrain: layerName === 'terrain',
          osm: layerName === 'osm'
        }));
      }
    } else {
      // Handle overlay layers (labels, shoreline, transects, uploadedImages)
      if (newState) {
        layer.addTo(map);
      } else {
        map.removeLayer(layer);
      }
    }
  };

  const hasData = images.length > 0 || (analyses?.shoreline?.length > 0);

  return (
    <div className="flex-1 relative" data-testid="map-viewer">
      {/* Map Controls */}
      <div className="absolute top-4 right-4 z-[1000] bg-white rounded-lg shadow-lg border border-border p-3 space-y-3">
        <h4 className="text-sm font-medium text-foreground">Map Layers</h4>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="terrain-toggle" className="text-sm text-muted-foreground">Terrain</Label>
          <Switch
            id="terrain-toggle"
            checked={layerStates.terrain}
            onCheckedChange={() => handleLayerToggle('terrain')}
            data-testid="toggle-terrain"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="labels-toggle" className="text-sm text-muted-foreground">Labels</Label>
          <Switch
            id="labels-toggle"
            checked={layerStates.labels}
            onCheckedChange={() => handleLayerToggle('labels')}
            data-testid="toggle-labels"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="osm-toggle" className="text-sm text-muted-foreground">OpenStreetMap</Label>
          <Switch
            id="osm-toggle"
            checked={layerStates.osm}
            onCheckedChange={() => handleLayerToggle('osm')}
            data-testid="toggle-osm"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="shoreline-toggle" className="text-sm text-muted-foreground">Shoreline</Label>
          <Switch
            id="shoreline-toggle"
            checked={layerStates.shoreline}
            onCheckedChange={() => handleLayerToggle('shoreline')}
            data-testid="toggle-shoreline"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="transects-toggle" className="text-sm text-muted-foreground">Transects</Label>
          <Switch
            id="transects-toggle"
            checked={layerStates.transects}
            onCheckedChange={() => handleLayerToggle('transects')}
            data-testid="toggle-transects"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="images-toggle" className="text-sm text-muted-foreground">Image Bounds</Label>
          <Switch
            id="images-toggle"
            checked={layerStates.uploadedImages}
            onCheckedChange={() => handleLayerToggle('uploadedImages')}
            data-testid="toggle-images"
          />
        </div>
      </div>

      {/* Map Container - Always show the map */}
      <div ref={mapRef} className="map-container w-full h-full">
        {/* Optional overlay for instructions - only show as a small notice */}
        {!hasData && (
          <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[999] bg-white/90 backdrop-blur-sm rounded-lg shadow-lg border border-border p-4 max-w-sm">
            <div className="text-center">
              <Map className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <h4 className="text-sm font-medium text-foreground mb-1">Interactive Map Ready</h4>
              <p className="text-xs text-muted-foreground">Upload georeferenced images to begin analysis</p>
            </div>
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white rounded-lg shadow-lg border border-border p-3">
        <h4 className="text-sm font-medium text-foreground mb-2">Legend</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center">
            <div className="w-4 h-1 bg-blue-500 mr-2"></div>
            <span className="text-muted-foreground">Primary Shoreline</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-1 bg-red-500 mr-2"></div>
            <span className="text-muted-foreground">Comparison Shoreline</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-1 bg-gray-400 mr-2"></div>
            <span className="text-muted-foreground">Transect Lines</span>
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
            <span className="text-muted-foreground">Advance (+)</span>
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
            <span className="text-muted-foreground">Retreat (-)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-1 bg-blue-400 border mr-2"></div>
            <span className="text-muted-foreground">Image Bounds</span>
          </div>
        </div>
      </div>
    </div>
  );
}
