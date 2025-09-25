import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2 } from "lucide-react";
import { UploadZone } from "./upload-zone";
import { MetadataDisplay } from "./metadata-display";
import { AnalysisControls } from "./analysis-controls";
import { ExportControls } from "./export-controls";

interface SidebarProps {
  images: any[];
  analyses?: any;
  selectedImages: string[];
  onImageSelect: (imageIds: string[]) => void;
  onAnalysisComplete?: (result: any) => void;
}

export function Sidebar({ 
  images, 
  analyses, 
  selectedImages, 
  onImageSelect, 
  onAnalysisComplete 
}: SidebarProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clearDataMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/data/clear");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analysis"] });
      onImageSelect([]);
      toast({
        title: "Data cleared",
        description: "All uploaded images and results have been cleared.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Clear failed",
        description: error.message || "Failed to clear data",
        variant: "destructive",
      });
    },
  });

  const handleImageToggle = (imageId: string, checked: boolean) => {
    if (checked) {
      onImageSelect([...selectedImages, imageId]);
    } else {
      onImageSelect(selectedImages.filter(id => id !== imageId));
    }
  };

  const selectedImage = images.find(img => selectedImages.includes(img.id));

  // Calculate results summary
  const processedImages = images.length;
  const shorelineAnalyses = analyses?.shoreline || [];
  const transectAnalyses = analyses?.transect || [];
  const totalTransects = transectAnalyses.reduce((sum: number, analysis: any) => {
    const features = analysis.transectsGeoJSON?.features || [];
    return sum + features.length;
  }, 0);

  return (
    <div className="w-80 bg-white border-r border-border shadow-sm" data-testid="sidebar">
      <div className="sidebar-scroll p-6 space-y-6">
        
        {/* Upload Section */}
        <div className="space-y-4">
          <h2 className="text-lg font-medium text-foreground">Upload Images</h2>
          
          <UploadZone 
            type="primary" 
            onUploadComplete={(imageId) => onImageSelect([imageId])}
          />
          <UploadZone 
            type="secondary"
            onUploadComplete={(imageId) => onImageSelect([...selectedImages, imageId])}
          />
        </div>

        {/* Uploaded Images List */}
        {images.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-md font-medium text-foreground">Uploaded Images</h3>
            <div className="space-y-2">
              {images.map((image) => (
                <div key={image.id} className="flex items-center space-x-2 p-2 bg-accent rounded">
                  <Checkbox
                    checked={selectedImages.includes(image.id)}
                    onCheckedChange={(checked) => handleImageToggle(image.id, checked as boolean)}
                    data-testid={`checkbox-image-${image.id}`}
                  />
                  <span className="text-sm text-foreground truncate flex-1" title={image.fileName}>
                    {image.fileName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Image Metadata */}
        <MetadataDisplay image={selectedImage || null} />

        {/* Analysis Controls */}
        <AnalysisControls 
          selectedImages={selectedImages}
          onAnalysisComplete={onAnalysisComplete}
        />

        {/* Export Controls */}
        <ExportControls analyses={analyses} />

        {/* Results Summary */}
        <div className="space-y-4" data-testid="results-summary">
          <h3 className="text-md font-medium text-foreground">Results Summary</h3>
          <div className="bg-accent rounded-lg p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Images Processed:</span>
              <span className="text-sm font-medium text-foreground" data-testid="summary-processed-images">
                {processedImages}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Analyses:</span>
              <span className="text-sm font-medium text-foreground" data-testid="summary-analyses">
                {shorelineAnalyses.length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Transects:</span>
              <span className="text-sm font-medium text-foreground" data-testid="summary-transects">
                {totalTransects}
              </span>
            </div>
          </div>
        </div>

        {/* Clear Button */}
        <div className="pt-4 border-t border-border">
          <Button
            onClick={() => clearDataMutation.mutate()}
            disabled={clearDataMutation.isPending}
            variant="destructive"
            className="w-full"
            data-testid="button-clear-all"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {clearDataMutation.isPending ? "Clearing..." : "Clear All Data"}
          </Button>
        </div>

      </div>
    </div>
  );
}
