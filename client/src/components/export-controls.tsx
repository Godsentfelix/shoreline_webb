import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface ExportControlsProps {
  analyses?: any;
}

export function ExportControls({ analyses }: ExportControlsProps) {
  const { toast } = useToast();

  const downloadCSVMutation = useMutation({
    mutationFn: async (transectId: string) => {
      const response = await fetch(`/api/export/csv/${transectId}`);
      if (!response.ok) {
        throw new Error('Failed to download CSV');
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transect_measurements.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: "Download complete",
        description: "CSV file downloaded successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Download failed",
        description: error.message || "Failed to download CSV",
        variant: "destructive",
      });
    },
  });

  const downloadGeoJSONMutation = useMutation({
    mutationFn: async (analysisId: string) => {
      const response = await fetch(`/api/export/geojson/${analysisId}`);
      if (!response.ok) {
        throw new Error('Failed to download GeoJSON');
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'shoreline.geojson';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: "Download complete",
        description: "GeoJSON file downloaded successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Download failed",
        description: error.message || "Failed to download GeoJSON",
        variant: "destructive",
      });
    },
  });

  const handleDownloadCSV = () => {
    const transectAnalysis = analyses?.transect?.[0];
    if (!transectAnalysis) {
      toast({
        title: "No data available",
        description: "Please run transect analysis first.",
        variant: "destructive",
      });
      return;
    }
    downloadCSVMutation.mutate(transectAnalysis.id);
  };

  const handleDownloadGeoJSON = () => {
    const shorelineAnalysis = analyses?.shoreline?.[0];
    if (!shorelineAnalysis) {
      toast({
        title: "No data available",
        description: "Please run shoreline analysis first.",
        variant: "destructive",
      });
      return;
    }
    downloadGeoJSONMutation.mutate(shorelineAnalysis.id);
  };

  return (
    <div className="space-y-4" data-testid="export-controls">
      <h3 className="text-md font-medium text-foreground">Export Data</h3>
      
      <div className="space-y-2">
        <Button
          onClick={handleDownloadCSV}
          disabled={downloadCSVMutation.isPending}
          variant="outline"
          className="w-full"
          data-testid="button-download-csv"
        >
          <Download className="w-4 h-4 mr-2" />
          {downloadCSVMutation.isPending ? "Downloading..." : "Download CSV"}
        </Button>
        
        <Button
          onClick={handleDownloadGeoJSON}
          disabled={downloadGeoJSONMutation.isPending}
          variant="outline"
          className="w-full"
          data-testid="button-download-geojson"
        >
          <Download className="w-4 h-4 mr-2" />
          {downloadGeoJSONMutation.isPending ? "Downloading..." : "Download GeoJSON"}
        </Button>
      </div>
    </div>
  );
}
