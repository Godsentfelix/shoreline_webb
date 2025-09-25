import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, real, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const images = pgTable("images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  fileSize: real("file_size").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  metadata: jsonb("metadata"),
  isGeoreferenced: boolean("is_georeferenced").default(false),
});

export const shorelineAnalysis = pgTable("shoreline_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  imageId: varchar("image_id").references(() => images.id).notNull(),
  shorelineGeoJSON: jsonb("shoreline_geojson").notNull(),
  analysisType: text("analysis_type").notNull(), // 'single' or 'comparison'
  timePeriod: text("time_period"), // 'hourly', 'daily', etc.
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transectAnalysis = pgTable("transect_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  primaryAnalysisId: varchar("primary_analysis_id").references(() => shorelineAnalysis.id).notNull(),
  secondaryAnalysisId: varchar("secondary_analysis_id").references(() => shorelineAnalysis.id),
  transectInterval: real("transect_interval").notNull(),
  transectsGeoJSON: jsonb("transects_geojson").notNull(),
  measurementsCSV: text("measurements_csv"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertImageSchema = createInsertSchema(images).omit({
  id: true,
  uploadedAt: true,
});

export const insertShorelineAnalysisSchema = createInsertSchema(shorelineAnalysis).omit({
  id: true,
  createdAt: true,
});

export const insertTransectAnalysisSchema = createInsertSchema(transectAnalysis).omit({
  id: true,
  createdAt: true,
});

export type InsertImage = z.infer<typeof insertImageSchema>;
export type Image = typeof images.$inferSelect;
export type InsertShorelineAnalysis = z.infer<typeof insertShorelineAnalysisSchema>;
export type ShorelineAnalysis = typeof shorelineAnalysis.$inferSelect;
export type InsertTransectAnalysis = z.infer<typeof insertTransectAnalysisSchema>;
export type TransectAnalysis = typeof transectAnalysis.$inferSelect;
