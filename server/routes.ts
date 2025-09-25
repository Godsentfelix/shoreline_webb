import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { insertImageSchema, insertShorelineAnalysisSchema, insertTransectAnalysisSchema } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.tif', '.tiff', '.geotiff'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only TIFF/GeoTIFF files are allowed'));
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});

// Mock shoreline extraction function (replace with actual model integration)
function extractShoreline(imagePath: string): any {
  // Mock GeoJSON shoreline data
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          type: "shoreline",
          confidence: 0.95
        },
        geometry: {
          type: "LineString",
          coordinates: [
            [-74.0059, 40.7128],
            [-74.0058, 40.7129],
            [-74.0057, 40.7130]
          ]
        }
      }
    ]
  };
}

// Generate transects between two shorelines
function generateTransects(shoreline1: any, shoreline2: any, interval: number): { geoJSON: any, csv: string } {
  // Mock transect generation
  const transectGeoJSON = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          transectId: 1,
          distance: 50,
          change: 1.2,
          changeType: "advance"
        },
        geometry: {
          type: "LineString",
          coordinates: [
            [-74.0059, 40.7128],
            [-74.0060, 40.7129]
          ]
        }
      }
    ]
  };

  const csv = "transect_id,distance_m,change_m,change_type\n1,50,1.2,advance\n";
  
  return { geoJSON: transectGeoJSON, csv };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Upload image endpoint
  app.post("/api/images/upload", upload.single("image"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Extract metadata (mock implementation)
      const metadata = {
        fileName: req.file.originalname,
        resolution: "0.5m/pixel",
        crs: "EPSG:4326",
        date: new Date().toISOString().split('T')[0],
        size: `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`,
        coordinates: {
          bounds: [-74.01, 40.71, -74.00, 40.72]
        }
      };

      const imageData = {
        fileName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        metadata,
        isGeoreferenced: true
      };

      const validatedData = insertImageSchema.parse(imageData);
      const image = await storage.createImage(validatedData);

      res.json(image);
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  // Get all images
  app.get("/api/images", async (req, res) => {
    try {
      const images = await storage.getAllImages();
      res.json(images);
    } catch (error) {
      console.error("Get images error:", error);
      res.status(500).json({ message: "Failed to get images" });
    }
  });

  // Run shoreline analysis
  app.post("/api/analysis/shoreline", async (req, res) => {
    try {
      const { imageId, analysisType, timePeriod } = req.body;
      
      const image = await storage.getImage(imageId);
      if (!image) {
        return res.status(404).json({ message: "Image not found" });
      }

      // Extract shoreline using trained model
      const shorelineGeoJSON = extractShoreline(image.filePath);

      const analysisData = {
        imageId,
        shorelineGeoJSON,
        analysisType: analysisType || 'single',
        timePeriod
      };

      const validatedData = insertShorelineAnalysisSchema.parse(analysisData);
      const analysis = await storage.createShorelineAnalysis(validatedData);

      res.json(analysis);
    } catch (error) {
      console.error("Shoreline analysis error:", error);
      res.status(500).json({ message: "Failed to run shoreline analysis" });
    }
  });

  // Run transect analysis
  app.post("/api/analysis/transect", async (req, res) => {
    try {
      const { primaryAnalysisId, secondaryAnalysisId, transectInterval } = req.body;
      
      const primaryAnalysis = await storage.getShorelineAnalysis(primaryAnalysisId);
      const secondaryAnalysis = secondaryAnalysisId ? await storage.getShorelineAnalysis(secondaryAnalysisId) : null;

      if (!primaryAnalysis) {
        return res.status(404).json({ message: "Primary analysis not found" });
      }

      const { geoJSON, csv } = generateTransects(
        primaryAnalysis.shorelineGeoJSON,
        secondaryAnalysis?.shorelineGeoJSON,
        transectInterval || 50
      );

      const transectData = {
        primaryAnalysisId,
        secondaryAnalysisId,
        transectInterval: transectInterval || 50,
        transectsGeoJSON: geoJSON,
        measurementsCSV: csv
      };

      const validatedData = insertTransectAnalysisSchema.parse(transectData);
      const analysis = await storage.createTransectAnalysis(validatedData);

      res.json(analysis);
    } catch (error) {
      console.error("Transect analysis error:", error);
      res.status(500).json({ message: "Failed to run transect analysis" });
    }
  });

  // Get all analyses
  app.get("/api/analysis", async (req, res) => {
    try {
      const shorelineAnalyses = await storage.getAllShorelineAnalyses();
      const transectAnalyses = await storage.getAllTransectAnalyses();
      
      res.json({
        shoreline: shorelineAnalyses,
        transect: transectAnalyses
      });
    } catch (error) {
      console.error("Get analysis error:", error);
      res.status(500).json({ message: "Failed to get analyses" });
    }
  });

  // Download CSV
  app.get("/api/export/csv/:transectId", async (req, res) => {
    try {
      const { transectId } = req.params;
      const analysis = await storage.getTransectAnalysis(transectId);
      
      if (!analysis || !analysis.measurementsCSV) {
        return res.status(404).json({ message: "CSV data not found" });
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="transect_measurements.csv"');
      res.send(analysis.measurementsCSV);
    } catch (error) {
      console.error("CSV export error:", error);
      res.status(500).json({ message: "Failed to export CSV" });
    }
  });

  // Download GeoJSON
  app.get("/api/export/geojson/:analysisId", async (req, res) => {
    try {
      const { analysisId } = req.params;
      const analysis = await storage.getShorelineAnalysis(analysisId);
      
      if (!analysis) {
        return res.status(404).json({ message: "Analysis not found" });
      }

      res.setHeader('Content-Type', 'application/geo+json');
      res.setHeader('Content-Disposition', 'attachment; filename="shoreline.geojson"');
      res.json(analysis.shorelineGeoJSON);
    } catch (error) {
      console.error("GeoJSON export error:", error);
      res.status(500).json({ message: "Failed to export GeoJSON" });
    }
  });

  // Clear all data
  app.delete("/api/data/clear", async (req, res) => {
    try {
      await storage.clearAllData();
      
      // Clean up uploaded files
      const uploadsDir = 'uploads';
      if (fs.existsSync(uploadsDir)) {
        const files = fs.readdirSync(uploadsDir);
        for (const file of files) {
          fs.unlinkSync(path.join(uploadsDir, file));
        }
      }

      res.json({ message: "All data cleared successfully" });
    } catch (error) {
      console.error("Clear data error:", error);
      res.status(500).json({ message: "Failed to clear data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
