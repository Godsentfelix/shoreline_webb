# Shoreline Delineation GIS Analysis Platform

## Overview

This is a full-stack web application for analyzing shoreline changes using satellite imagery and GIS data. The platform allows users to upload georeferenced TIFF/GeoTIFF images, automatically extract shoreline boundaries using machine learning models, perform temporal analysis to measure coastal changes, and generate transect-based measurements for scientific research.

The application provides an interactive map interface for visualizing results, supports both single-image analysis and multi-temporal comparisons, and offers data export capabilities in standard GIS formats (GeoJSON, CSV).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and modern development
- **Routing**: Wouter for lightweight client-side routing
- **UI Framework**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds
- **Map Integration**: Leaflet for interactive geographic visualization

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **API Design**: RESTful endpoints for image upload, analysis operations, and data export
- **File Handling**: Multer middleware for processing TIFF/GeoTIFF uploads with file validation
- **Development Setup**: Custom Vite integration for seamless full-stack development

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema**: Three main entities - images (file metadata), shoreline analysis (GeoJSON data), and transect analysis (measurement data)
- **Connection**: Neon Database serverless PostgreSQL for cloud deployment
- **Development Mode**: In-memory storage implementation for rapid prototyping

### Authentication and Authorization
- **Session Management**: PostgreSQL-backed sessions using connect-pg-simple
- **Security**: Basic request validation and file type restrictions for uploads

### Core Features Architecture
- **Image Processing**: Accepts georeferenced TIFF files with metadata extraction
- **Shoreline Extraction**: Mock ML model integration ready for actual computer vision models
- **Temporal Analysis**: Comparison between multiple time periods with configurable intervals
- **Transect Generation**: Automated perpendicular transect creation for shoreline change measurement
- **Export System**: Multi-format data export (CSV for measurements, GeoJSON for geographic data)

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Drizzle Kit**: Database migrations and schema management

### Frontend Libraries
- **Radix UI**: Comprehensive set of accessible React components
- **TanStack Query**: Server state synchronization and caching
- **Leaflet**: Open-source mapping library for interactive geographic displays
- **React Hook Form**: Form validation and state management
- **date-fns**: Date manipulation and formatting utilities

### Backend Dependencies
- **Multer**: File upload handling middleware
- **Drizzle ORM**: Type-safe database query builder
- **Express Session**: Session management for user state

### Development Tools
- **Replit Integration**: Custom Vite plugins for Replit development environment
- **TypeScript**: Static type checking across the entire stack
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **PostCSS**: CSS processing with autoprefixer for browser compatibility

### File Processing
- **TIFF/GeoTIFF Support**: Specialized handling for georeferenced satellite imagery
- **Metadata Extraction**: Geographic coordinate system and projection information processing
- **File Validation**: Size limits (100MB) and format restrictions for security