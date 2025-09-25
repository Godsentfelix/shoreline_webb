import { Image } from "@shared/schema";

interface MetadataDisplayProps {
  image: Image | null;
}

export function MetadataDisplay({ image }: MetadataDisplayProps) {
  if (!image) {
    return (
      <div className="space-y-4">
        <h3 className="text-md font-medium text-foreground">Image Metadata</h3>
        <div className="bg-accent rounded-lg p-4 text-center">
          <p className="text-sm text-muted-foreground">
            Upload an image to view metadata
          </p>
        </div>
      </div>
    );
  }

  const metadata = image.metadata as any;

  return (
    <div className="space-y-4" data-testid="metadata-display">
      <h3 className="text-md font-medium text-foreground">Image Metadata</h3>
      <div className="bg-accent rounded-lg">
        <div className="metadata-item">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">File Name:</span>
            <span className="text-sm text-foreground" data-testid="metadata-filename">
              {image.fileName}
            </span>
          </div>
        </div>
        <div className="metadata-item">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Resolution:</span>
            <span className="text-sm text-foreground" data-testid="metadata-resolution">
              {metadata?.resolution || "Unknown"}
            </span>
          </div>
        </div>
        <div className="metadata-item">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">CRS:</span>
            <span className="text-sm text-foreground" data-testid="metadata-crs">
              {metadata?.crs || "Unknown"}
            </span>
          </div>
        </div>
        <div className="metadata-item">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Date:</span>
            <span className="text-sm text-foreground" data-testid="metadata-date">
              {metadata?.date || "Unknown"}
            </span>
          </div>
        </div>
        <div className="metadata-item">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Size:</span>
            <span className="text-sm text-foreground" data-testid="metadata-size">
              {metadata?.size || `${(image.fileSize / (1024 * 1024)).toFixed(1)} MB`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
