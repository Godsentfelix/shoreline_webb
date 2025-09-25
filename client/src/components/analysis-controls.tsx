import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Play, SearchCode } from "lucide-react";

interface AnalysisControlsProps {
  selectedImages: string[];
  onAnalysisComplete?: (result: any) => void;
}

export function AnalysisControls({ selectedImages, onAnalysisComplete }: AnalysisControlsProps) {
  const [analysisType, setAnalysisType] = useState("single");
  const [timePeriod, setTimePeriod] = useState("daily");
  const [transectInterval, setTransectInterval] = useState(50);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const shorelineAnalysisMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const response = await apiRequest("POST", "/api/analysis/shoreline", {
        imageId,
        analysisType,
        timePeriod
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/analysis"] });
      toast({
        title: "Analysis complete",
        description: "Shoreline delineation completed successfully.",
      });
      onAnalysisComplete?.(data);
    },
    onError: (error: any) => {
      toast({
        title: "Analysis failed",
        description: error.message || "Failed to run analysis",
        variant: "destructive",
      });
    },
  });

  const transectAnalysisMutation = useMutation({
    mutationFn: async () => {
      if (selectedImages.length < 2) {
        throw new Error("Two images required for comparison");
      }
      
      // Get analyses for both images
      const analyses = await queryClient.ensureQueryData({
        queryKey: ["/api/analysis"],
      });
      
      const primaryAnalysis = (analyses as any)?.shoreline?.find((a: any) => 
        selectedImages.includes(a.imageId)
      );
      const secondaryAnalysis = (analyses as any)?.shoreline?.find((a: any) => 
        selectedImages.includes(a.imageId) && a.id !== primaryAnalysis?.id
      );

      if (!primaryAnalysis) {
        throw new Error("Primary analysis not found");
      }

      const response = await apiRequest("POST", "/api/analysis/transect", {
        primaryAnalysisId: primaryAnalysis.id,
        secondaryAnalysisId: secondaryAnalysis?.id,
        transectInterval
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/analysis"] });
      toast({
        title: "Transect analysis complete",
        description: "Shoreline comparison completed successfully.",
      });
      onAnalysisComplete?.(data);
    },
    onError: (error: any) => {
      toast({
        title: "Transect analysis failed",
        description: error.message || "Failed to run transect analysis",
        variant: "destructive",
      });
    },
  });

  const handleRunAnalysis = () => {
    if (selectedImages.length === 0) {
      toast({
        title: "No images selected",
        description: "Please upload and select at least one image.",
        variant: "destructive",
      });
      return;
    }

    shorelineAnalysisMutation.mutate(selectedImages[0]);
  };

  const handleCheckDifferences = () => {
    if (selectedImages.length < 2) {
      toast({
        title: "Two images required",
        description: "Please upload and select two images for comparison.",
        variant: "destructive",
      });
      return;
    }

    transectAnalysisMutation.mutate();
  };

  return (
    <div className="space-y-4" data-testid="analysis-controls">
      <h3 className="text-md font-medium text-foreground">Analysis Settings</h3>
      
      {/* Analysis Type */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-muted-foreground">Analysis Type</Label>
        <Select value={analysisType} onValueChange={setAnalysisType} data-testid="select-analysis-type">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select analysis type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="single">Single Image</SelectItem>
            <SelectItem value="comparison">Temporal Comparison</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Time Period */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-muted-foreground">Time Period</Label>
        <Select value={timePeriod} onValueChange={setTimePeriod} data-testid="select-time-period">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select time period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hourly">Hourly</SelectItem>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="yearly">Yearly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Transect Interval */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-muted-foreground">Transect Interval (m)</Label>
        <Input
          type="number"
          value={transectInterval}
          onChange={(e) => setTransectInterval(Number(e.target.value))}
          min={10}
          max={1000}
          className="w-full"
          data-testid="input-transect-interval"
        />
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <Button
          onClick={handleRunAnalysis}
          disabled={shorelineAnalysisMutation.isPending || selectedImages.length === 0}
          className="w-full"
          data-testid="button-run-analysis"
        >
          <Play className="w-4 h-4 mr-2" />
          {shorelineAnalysisMutation.isPending ? "Running..." : "Run Analysis"}
        </Button>
        
        <Button
          onClick={handleCheckDifferences}
          disabled={transectAnalysisMutation.isPending || selectedImages.length < 2}
          variant="secondary"
          className="w-full"
          data-testid="button-check-differences"
        >
          <SearchCode className="w-4 h-4 mr-2" />
          {transectAnalysisMutation.isPending ? "Comparing..." : "Check Differences"}
        </Button>
      </div>
    </div>
  );
}
