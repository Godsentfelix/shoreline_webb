import { type Image, type InsertImage, type ShorelineAnalysis, type InsertShorelineAnalysis, type TransectAnalysis, type InsertTransectAnalysis } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Image operations
  createImage(image: InsertImage): Promise<Image>;
  getImage(id: string): Promise<Image | undefined>;
  getAllImages(): Promise<Image[]>;
  deleteImage(id: string): Promise<boolean>;
  
  // Shoreline analysis operations
  createShorelineAnalysis(analysis: InsertShorelineAnalysis): Promise<ShorelineAnalysis>;
  getShorelineAnalysis(id: string): Promise<ShorelineAnalysis | undefined>;
  getShorelineAnalysisByImageId(imageId: string): Promise<ShorelineAnalysis | undefined>;
  getAllShorelineAnalyses(): Promise<ShorelineAnalysis[]>;
  
  // Transect analysis operations
  createTransectAnalysis(analysis: InsertTransectAnalysis): Promise<TransectAnalysis>;
  getTransectAnalysis(id: string): Promise<TransectAnalysis | undefined>;
  getAllTransectAnalyses(): Promise<TransectAnalysis[]>;
  
  // Clear all data
  clearAllData(): Promise<void>;
}

export class MemStorage implements IStorage {
  private images: Map<string, Image>;
  private shorelineAnalyses: Map<string, ShorelineAnalysis>;
  private transectAnalyses: Map<string, TransectAnalysis>;

  constructor() {
    this.images = new Map();
    this.shorelineAnalyses = new Map();
    this.transectAnalyses = new Map();
  }

  async createImage(insertImage: InsertImage): Promise<Image> {
    const id = randomUUID();
    const image: Image = { 
      ...insertImage,
      id,
      uploadedAt: new Date(),
      metadata: insertImage.metadata || null,
      isGeoreferenced: insertImage.isGeoreferenced || false
    };
    this.images.set(id, image);
    return image;
  }

  async getImage(id: string): Promise<Image | undefined> {
    return this.images.get(id);
  }

  async getAllImages(): Promise<Image[]> {
    return Array.from(this.images.values());
  }

  async deleteImage(id: string): Promise<boolean> {
    return this.images.delete(id);
  }

  async createShorelineAnalysis(insertAnalysis: InsertShorelineAnalysis): Promise<ShorelineAnalysis> {
    const id = randomUUID();
    const analysis: ShorelineAnalysis = {
      ...insertAnalysis,
      id,
      createdAt: new Date(),
      timePeriod: insertAnalysis.timePeriod || null
    };
    this.shorelineAnalyses.set(id, analysis);
    return analysis;
  }

  async getShorelineAnalysis(id: string): Promise<ShorelineAnalysis | undefined> {
    return this.shorelineAnalyses.get(id);
  }

  async getShorelineAnalysisByImageId(imageId: string): Promise<ShorelineAnalysis | undefined> {
    return Array.from(this.shorelineAnalyses.values()).find(
      analysis => analysis.imageId === imageId
    );
  }

  async getAllShorelineAnalyses(): Promise<ShorelineAnalysis[]> {
    return Array.from(this.shorelineAnalyses.values());
  }

  async createTransectAnalysis(insertAnalysis: InsertTransectAnalysis): Promise<TransectAnalysis> {
    const id = randomUUID();
    const analysis: TransectAnalysis = {
      ...insertAnalysis,
      id,
      createdAt: new Date(),
      secondaryAnalysisId: insertAnalysis.secondaryAnalysisId || null,
      measurementsCSV: insertAnalysis.measurementsCSV || null
    };
    this.transectAnalyses.set(id, analysis);
    return analysis;
  }

  async getTransectAnalysis(id: string): Promise<TransectAnalysis | undefined> {
    return this.transectAnalyses.get(id);
  }

  async getAllTransectAnalyses(): Promise<TransectAnalysis[]> {
    return Array.from(this.transectAnalyses.values());
  }

  async clearAllData(): Promise<void> {
    this.images.clear();
    this.shorelineAnalyses.clear();
    this.transectAnalyses.clear();
  }
}

export const storage = new MemStorage();
