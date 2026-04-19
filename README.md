# CrowdShield — Tactical Intelligence & Crowd Management Platform

## Overview
CrowdShield is a sophisticated tactical intelligence platform designed for large-scale sporting venues, specifically implemented for the **Narendra Modi Stadium, Ahmedabad**. It provides real-time venue telemetry, AI-driven incident triage, and technical pathfinding to eliminate operational blind spots.

**Chosen Vertical:** Smart Stadium / Tactical Emergency Response

## Core Innovation & Tech Stack
CrowdShield transforms passive venue data into actionable field intelligence through two primary interfaces:
1. **Attendee Compass**: A ticket-gated portal providing 4-digit ticket verification, realistic technical pathfinding, and AI-assisted venue navigation.
2. **Operations Command Center**: A multi-role dashboard system (Admin, Police, Ambulance, Volunteer) that receives real-time, AI-triaged alerts based on attendee reports.

### Advanced Logical Engine
- **Technical Pathfinding (Dijkstra’s Algorithm)**: Navigation is rendered using a custom Graph-based Dijkstra implementation. Paths strictly follow stadium concourses and walkways around the Narendra Modi Stadium bowl, ensuring realistic guidance rather than straight-line approximates.
- **AI-Driven Triage (Gemini 1.5 Flash)**: Attendee complaints are analyzed in real-time. The AI identifies the intent and severity, automatically routing notifications to the relevant departments (e.g., dispatching both an Ambulance and Security for a reported medical emergency with violence).
- **Venue Telemetry**: Zone status (Clear, Moderate, Crowded, Critical) is derived from live capacity ratios. A background simulation engine provides coordinate jitter to markers to reflect active crowd movement without erratic status-flicking.

## Google Services Integration
CrowdShield deeply integrates **6 Google Cloud services** for a production-grade experience:

| Service | Integration | 
|---------|-------------|
| **Vertex AI (Gemini 1.5 Flash)** | Powers real-time alert triage, automated staff recommendations, and context-aware attendee support. |
| **Firebase Realtime Database** | Single source of truth for all live venue telemetry, alerts, and operational dispatch logs. |
| **Firebase Authentication** | Role-based access control (RBAC) managing permissions for Staff, Police, Medical, and Volunteers. |
| **Google Maps JS API** | Tactical satellite overlays with custom SVG markers, telemetry InfoWindows, and technical path rendering. |
| **Google Cloud Logging** | Structured JSON logging for all operational events and AI decision-making audit trails. |
| **Google Cloud Run** | Scalable containerized deployment on a robust global infrastructure. |

## Feature Evolution
- **Ticket-Gated Security**: Users must enter a valid 4-digit ticket (synced via Firebase) to access specific section guidance.
- **Role-Based Workspaces**: Automatic dashboard routing redirects users to their specific tactical view immediately upon login.
- **Realistic Jitter Simulation**: Markers subtly move to reflect "human movement" telemetry, while occupancy shifts are damped (+/- 1%) to maintain dashboard stability.
- **Staff Intelligence Hub**: Admin panel includes a dedicated "AI Intelligence" tab to monitor automated triage logic and response assignments.

## Setup & Running Locally
1. **Prerequisites**: Ensure you have a `.env` file with Firebase, Gemini, and Google Maps API keys.
2. **Installation**: Install dependencies in both `/client` and `/server`.
3. **Seeding**: 
   - Run `npm run seed` to populate the Narendra Modi Stadium graph.
   - Use the **Technical Seeder** (accessible via Staff Dashboard) to seed mock tickets and trigger the **Demo Account Seeder** which auto-creates role-based logins.
4. **Login Credentials**:
   - **Credentials (PASS: password123)**: `staff@crowdshield.app`, `police@crowdshield.app`, `ambulance@crowdshield.app`, `volunteer@crowdshield.app`, `attendee@crowdshield.app`.
5. **Start Demo**: Click the **Start Demo** floating action button on the landing page to activate the telemetry engine.

## Evaluation Focus
- **Technical Architecture**: Strict TypeScript, zero-polling WebSocket sync, and Dijkstra-optimized pathfinding graph.
- **Premium UX**: Material Design 3 (MD3) horizontal tabbed interfaces, cinematic transitions, and satellite-terrain tactical overlays.
- **Scalability**: Designed for the 132,000 capacity Narendra Modi Stadium with optimized data structures for high-velocity telemetry.
ud Run.
