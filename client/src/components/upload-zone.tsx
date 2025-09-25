import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CloudUpload, Images } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  type: "primary" | "secondary";
  onUploadComplete?: (imageId: string) => void;
}

export function UploadZone({ type, onUploadComplete }: UploadZoneProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);
      const response = await apiRequest("POST", "/api/images/upload", formData);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      toast({
        title: "Upload successful",
        description: `${data.fileName} uploaded and processed successfully.`,
      });
      onUploadComplete?.(data.id);
    },
    onError: (error: any) => {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload image",
        variant: "destructive",
      });
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      uploadMutation.mutate(acceptedFiles[0]);
    }
  }, [uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/tiff': ['.tif', '.tiff'],
      'image/geotiff': ['.geotiff'],
    },
    maxFiles: 1,
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  const isPrimary = type === "primary";

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-muted-foreground">
        {isPrimary ? "Primary Image" : "Comparison Image (Optional)"}
      </label>
      <div
        {...getRootProps()}
        className={cn(
          "upload-zone rounded-lg p-6 text-center cursor-pointer transition-all duration-300",
          isDragActive && "dragover",
          uploadMutation.isPending && "opacity-50 pointer-events-none"
        )}
        data-testid={`upload-zone-${type}`}
      >
        <input {...getInputProps()} />
        
        {uploadMutation.isPending ? (
          <>
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Processing...</p>
          </>
        ) : (
          <>
            {isPrimary ? (
              <CloudUpload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            ) : (
              <Images className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            )}
            <p className="text-sm text-muted-foreground">
              {isPrimary 
                ? "Drop georeferenced image here" 
                : "Drop second image for comparison"
              }
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isPrimary ? "Or click to browse" : "For temporal analysis"}
            </p>
          </>
        )}
      </div>
      
      {uploadMutation.isPending && (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Uploading...</span>
            <span className="text-sm text-muted-foreground">Processing</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill w-3/4" />
          </div>
        </div>
      )}
    </div>
  );
}
