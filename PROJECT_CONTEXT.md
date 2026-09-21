# ICAERUS - Vineyard Analytics Platform

## Project Overview

ICAERUS is a **minimalist and elegant** web application designed to help farmers make informed decisions about vineyard management through drone analytics. The platform visualizes vine healthiness data collected from drone flights, enabling farmers to quickly identify issues, track changes over time, and optimize their vineyard operations.

### Core Purpose

- **Simplify Decision-Making**: Present complex drone analytics data in an intuitive, easy-to-understand format
- **Visualize Vine Health**: Display healthiness metrics, disease risk, and NDVI data through interactive maps and visualizations
- **Time-Series Analysis**: Track vineyard health changes across multiple flight dates
- **Field-Edge Ready**: Designed to be used in the field with minimal cognitive load

---

## Design Philosophy

### Influences

This project draws inspiration from **[DroneDeploy's Agriculture Solution](https://dronedeploy.com/solutions/agriculture)**, particularly:

- **Clean, uncluttered interfaces** that prioritize data visualization
- **Field-edge usability** - information accessible without overwhelming the user
- **Professional, agricultural-focused aesthetic** - functional beauty over decorative elements
- **Clear visual hierarchy** - important metrics stand out immediately

### Design Principles

1. **Minimalism First**
   - Remove unnecessary UI elements
   - Use whitespace strategically
   - One primary action per screen
   - Reduce visual noise

2. **Elegance Through Simplicity**
   - Subtle animations and transitions
   - Consistent typography (Manrope font family)
   - Refined color palette with purpose
   - Smooth, professional interactions

3. **Decision-Making Focus**
   - Key metrics (healthiness, disease risk) prominently displayed
   - Quick access to date comparisons
   - Clear visual indicators (color coding, trends)
   - Contextual information without clutter

4. **Agricultural Context**
   - Data visualization optimized for field conditions
   - Support for both desktop and tablet use
   - Dark mode for outdoor visibility
   - Fast loading and responsive interactions

---

## Key Features

### 1. Orthomosaic Map Visualization
- **Location**: `/orthomosaic/:dateType`
- **Purpose**: Display high-resolution orthomosaic maps from drone flights
- **Capabilities**:
  - RGB, NDVI, and NIR image layers
  - Interactive tile-based map rendering
  - Date selection for historical comparisons
  - Zoom and pan controls

### 2. 3D Model Visualization
- **Location**: `/model/:dateType`
- **Purpose**: Three-dimensional point cloud visualization of vineyards
- **Capabilities**:
  - RGB, NDVI, and NIR point clouds
  - Interactive 3D navigation
  - Drone path visualization
  - Sensor and leaf position markers

### 3. Reports & Analytics
- **Location**: `/report-charts`, `/report-health`, `/report-leaves`
- **Purpose**: Detailed analytics and time-series data
- **Capabilities**:
  - Healthiness trends over time
  - NDVI analysis
  - Plant height tracking
  - Environmental sensor data (temperature, soil moisture, sunlight)
  - Disease risk assessment

### 4. Date Selection & KPI Display
- **Component**: `DateSelector`
- **Purpose**: Quick access to flight dates with key metrics
- **Features**:
  - Dropdown with all available flight dates
  - Inline KPI chips showing:
    - **Healthiness %** (green for increase, red for decrease)
    - **Risk Disease %** (green for decrease, red for increase)
    - **Diseases Count** (green for decrease, red for increase)
  - Trend indicators (arrows) showing change direction

---

## Technical Architecture

### Technology Stack

- **Frontend Framework**: React 18.3.1
- **UI Library**: Material-UI (MUI) v6.4.1
- **Routing**: React Router DOM v6.25.0
- **State Management**: Zustand v5.0.3
- **3D Rendering**: React Three Fiber + Drei
- **Maps**: Mapbox GL v3.10.0
- **Charts**: ECharts v5.6.0
- **Date Handling**: Day.js, date-fns
- **HTTP Client**: Axios
- **Build Tool**: Vite

### Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── DateSelector.jsx    # Date picker with KPI display
│   ├── ControlledAccordion.jsx  # Collapsible controls
│   ├── RightBar.jsx       # Sidebar with additional controls
│   └── ...
├── pages/              # Main application pages
│   ├── Map.jsx          # Orthomosaic map page
│   ├── MapWithTiles.jsx # Tile rendering logic
│   ├── Model.jsx        # 3D model page
│   ├── Report.jsx       # Analytics reports
│   └── ...
├── charts/             # Chart components
│   ├── HealthChart.jsx
│   ├── GradientLineChart.jsx
│   └── ...
├── services/           # API and external services
│   ├── api.js          # Directus API client
│   └── tiles.js        # Tile service
├── store/              # State management
│   └── useStore.jsx    # Zustand store
└── utils/              # Utility functions
    └── kpiUtils.js     # KPI calculation helpers
```

### State Management

The application uses Zustand for global state management. Key state variables:

- `dateChange`: Currently selected flight date
- `value`: Selected image type (RGB, NDVI, NIR)
- `showTrace`: Toggle for drone path visualization
- `showLabels`: Toggle for label display

---

## Design Guidelines

### Color Palette

#### Light Mode
- **Background**: `#FFFFFF` or `rgba(250, 250, 250, 0.8)`
- **Primary Text**: `rgba(0, 0, 0, 0.85)` - `rgba(0, 0, 0, 0.9)`
- **Secondary Text**: `rgba(0, 0, 0, 0.5)` - `rgba(0, 0, 0, 0.6)`
- **Borders**: `rgba(0, 0, 0, 0.08)` - `rgba(0, 0, 0, 0.12)`
- **Primary Accent**: `#020812`

#### Dark Mode
- **Background**: `rgba(18, 18, 18, 0.5)` or `#121212`
- **Primary Text**: `rgba(255, 255, 255, 0.9)` - `rgba(255, 255, 255, 0.95)`
- **Secondary Text**: `rgba(255, 255, 255, 0.5)` - `rgba(255, 255, 255, 0.6)`
- **Borders**: `rgba(255, 255, 255, 0.08)` - `rgba(255, 255, 255, 0.12)`
- **Primary Accent**: `#BFBFBF`

#### Status Colors
- **Success/Positive**: `rgba(76, 175, 80, 0.85)` (light) / `rgba(76, 175, 80, 0.95)` (dark)
- **Error/Negative**: `rgba(244, 67, 54, 0.85)` (light) / `rgba(244, 67, 54, 0.95)` (dark)

### Typography

- **Font Family**: `'Manrope', sans-serif`
- **Font Weights**: 
  - 300: Light (secondary text, labels)
  - 400: Regular (primary text, values)
  - 500+: Avoid unless necessary
- **Font Sizes**:
  - Headers: 13-16px
  - Body: 11-13px
  - Small text: 9-10px
- **Letter Spacing**: `0.5px` for headers

### Spacing & Layout

- **Border Radius**: 1-2 (8-16px)
- **Padding**: Consistent use of MUI spacing units (0.5, 1, 1.5, 2, 3)
- **Gaps**: 0.5-2 units for component spacing
- **Sidebar Width**: 64px (compact navigation)

### Component Patterns

#### Buttons & Interactive Elements
- Subtle hover states with opacity changes
- Smooth transitions (`transition: 'all 0.2s ease'`)
- Minimal borders with low opacity
- Icon buttons with tooltips for clarity

#### Cards & Panels
- Semi-transparent backgrounds with backdrop blur
- Subtle borders
- Rounded corners (borderRadius: 2)
- Padding: 1.5-2 units

#### Chips & Badges
- Small, compact design (height: 20-22px)
- Minimal padding
- Color-coded for status
- Trend indicators (arrows) for changes

---

## User Experience Principles

### 1. Information Hierarchy

**Primary Information** (Always Visible):
- Current date selection
- Key metrics (healthiness, disease risk)
- Map/visualization

**Secondary Information** (Accessible):
- Historical dates
- Detailed charts
- Additional controls

**Tertiary Information** (On Demand):
- Settings
- Export options
- Advanced filters

### 2. Interaction Patterns

- **Progressive Disclosure**: Show essential info first, reveal details on demand
- **Contextual Actions**: Actions appear when relevant
- **Clear Feedback**: Visual feedback for all interactions
- **Keyboard Support**: Where appropriate, support keyboard navigation

### 3. Performance Considerations

- **Lazy Loading**: Load map tiles and data on demand
- **Optimistic Updates**: Update UI immediately, sync with backend
- **Caching**: Cache frequently accessed data
- **Debouncing**: Debounce search and filter inputs

### 4. Accessibility

- **Color Contrast**: Ensure WCAG AA compliance
- **Tooltips**: Provide context for icon-only buttons
- **Keyboard Navigation**: Support tab navigation
- **Screen Reader Support**: Proper ARIA labels

---

## Development Guidelines

### Code Style

1. **Component Structure**
   ```jsx
   // Imports (external first, then internal)
   import React, { useState, useEffect } from 'react';
   import { Box, Typography } from '@mui/material';
   import { useStore } from '../store/useStore';
   
   // Component definition
   export default function ComponentName({ prop1, prop2 }) {
     // Hooks
     const [state, setState] = useState();
     
     // Effects
     useEffect(() => {}, []);
     
     // Handlers
     const handleClick = () => {};
     
     // Render
     return <Box>...</Box>;
   }
   ```

2. **Naming Conventions**
   - Components: PascalCase (`DateSelector`)
   - Functions: camelCase (`handleDateChange`)
   - Constants: UPPER_SNAKE_CASE (`MAX_HEIGHT`)
   - Files: Match component name

3. **State Management**
   - Use Zustand for global state
   - Use local state for component-specific state
   - Avoid prop drilling

### Material-UI Usage

- Use `sx` prop for styling (preferred over `styled` components)
- Leverage theme for consistent colors and spacing
- Use MUI components over custom implementations when possible
- Customize MUI components through `sx` and `theme` overrides

### API Integration

- Use the centralized `api.js` service for all API calls
- Handle loading and error states
- Use async/await over promises
- Provide fallback UI for error states

### Testing Considerations

- Test user interactions, not implementation details
- Test accessibility (keyboard navigation, screen readers)
- Test responsive behavior
- Test dark/light mode switching

---

## Feature-Specific Guidelines

### Map Visualization

- **Performance**: Use tile-based rendering for large maps
- **Interactivity**: Smooth zoom and pan
- **Layers**: Clear visual distinction between RGB, NDVI, NIR
- **Controls**: Intuitive layer switching

### Date Selection

- **Display**: Show formatted date with relative time ("2 days ago")
- **KPIs**: Inline display of key metrics
- **Trends**: Visual indicators (arrows, colors) for changes
- **Accessibility**: Keyboard navigation support

### Charts & Reports

- **Clarity**: Clear axis labels and legends
- **Colors**: Consistent color scheme across charts
- **Interactivity**: Hover states for detailed information
- **Responsive**: Adapt to container size

### 3D Visualization

- **Performance**: Optimize point cloud rendering
- **Controls**: Intuitive camera controls
- **Markers**: Clear distinction between different marker types
- **Loading**: Show loading state during data fetch

---

## Future Considerations

### Potential Enhancements

1. **Export Functionality**
   - PDF reports
   - Image exports
   - Data exports (CSV, JSON)

2. **Advanced Analytics**
   - Predictive modeling
   - Anomaly detection
   - Trend forecasting

3. **Collaboration Features**
   - Shared annotations
   - Comments and notes
   - Team collaboration

4. **Mobile Optimization**
   - Responsive design improvements
   - Touch-optimized controls
   - Offline support

5. **Integration**
   - Weather data integration
   - Farm management system integration
   - API for third-party tools

---

## References

- **Design Inspiration**: [DroneDeploy Agriculture Solution](https://dronedeploy.com/solutions/agriculture)
- **Material-UI Documentation**: https://mui.com/
- **React Three Fiber**: https://docs.pmnd.rs/react-three-fiber
- **Mapbox GL**: https://docs.mapbox.com/mapbox-gl-js/

---

## Notes for AI Assistants

When working on this project:

1. **Prioritize Minimalism**: Every UI element should have a clear purpose
2. **Maintain Consistency**: Follow existing patterns and styles
3. **Consider Context**: This is for farmers in the field - simplicity is key
4. **Test Dark Mode**: Ensure all features work in both light and dark modes
5. **Performance Matters**: Optimize for fast loading and smooth interactions
6. **Accessibility First**: Ensure features are accessible to all users
7. **Mobile Responsive**: Consider tablet and mobile use cases

When adding features:
- Ask: "Does this simplify or complicate decision-making?"
- Ensure: Visual hierarchy is clear
- Verify: Dark mode compatibility
- Check: Performance impact
- Test: User flow makes sense

---

*Last Updated: January 2026*
