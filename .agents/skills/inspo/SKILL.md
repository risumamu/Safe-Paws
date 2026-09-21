---
name: inspo
description: >-
  Provides access to curated real-world design systems, color palettes, typography scales,
  component hierarchies, and screen references using Inspo MCP. Use when designing, styling,
  or polishing UI components, screens, modals, cards, and mobile flows.
---

# Inspo Design Inspiration & Design Systems Guide

Inspo MCP connects the agent to a curated archive of over 800+ real-world production websites and applications across more than 2,300 screens. It enables agents to ground user interface decisions in battle-tested, high-quality production aesthetics rather than generic templates.

---

## 1. When to Use Inspo

Activate or consult Inspo when:
- **Designing New Screens:** Formulating layout structures, responsive grids, header treatments, and component stacks for mobile or web applications.
- **Color & Visual Hierarchy:** Selecting harmonious color schemes, status badges (e.g. medical, emergency, approved, pending), and accessible contrast pairings.
- **Card & List Patterns:** Implementing complex data-rich list items (e.g., dog profile cards, case triage logs, vaccination timelines, rescue alerts).
- **Forms & Inputs:** Styling accessible input fields, stepper wizards, multi-step registration flows, and file upload widgets.
- **Dashboards & Telemetry:** Building KPI counters, data visualizers, filter chips, and map overlay callouts.

---

## 2. Inspo MCP Configuration

Inspo is configured in this repository via:
- **Project Root**: `.mcp.json`
- **Antigravity Workspace Configuration**: `.agents/mcp_config.json` and `.agents/plugins/inspo/mcp_config.json`

### Endpoints
- **Hosted Endpoint (Default & Recommended)**: `https://inspomcp.dev/api/mcp`
- **Local Stdio Command**: `npx -y inspo-mcp`

---

## 3. Best Practices for SafePaws UI Development

When applying inspiration to SafePaws AI:
1. **Human–Animal Welfare Aesthetic:** Maintain clean, friendly, accessible, healthcare-grade visual language using deep teals (`#0D9488`), soft sage surfaces, clear alert indicators (emerald green for verified, amber for pending, crimson for emergency bites).
2. **Touch-First Accessibility:** Ensure touch targets are at least 44x44 dp, typography scales smoothly, and contrast meets WCAG AA standards.
3. **Information Density:** Balance quick-glance information (bite priority, vaccination status) with comprehensive details (medical history, rescue timelines).
