import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/sidebar";
import { MapViewer } from "@/components/map-viewer";
import { AudioWaveform, Activity } from "lucide-react";

export default function Home() {
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [analysisResults, setAnalysisResults] = useState<any>(null);

  const { data: images = [] } = useQuery({
    queryKey: ["/api/images"],
  });

  const { data: analyses } = useQuery({
    queryKey: ["/api/analysis"],
  });

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b border-border shadow-sm" data-testid="header">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <AudioWaveform className="text-primary-foreground text-sm" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">Shoreline Delineation</h1>
              <p className="text-sm text-muted-foreground">GIS Analysis Platform</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-muted-foreground">
              <Activity className="inline w-4 h-4 text-green-500 mr-1" />
              Model Ready
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar (20%) */}
        <Sidebar
          images={images as any[]}
          analyses={analyses}
          selectedImages={selectedImages}
          onImageSelect={setSelectedImages}
          onAnalysisComplete={setAnalysisResults}
        />

        {/* Map Area (80%) */}
        <MapViewer
          images={images as any[]}
          analyses={analyses}
          selectedImages={selectedImages}
          analysisResults={analysisResults}
        />
      </div>
    </div>
  );
}
