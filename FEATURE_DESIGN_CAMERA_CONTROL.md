# Camera Control Based on Prompts - Feature Design

## Overview
Enable users to control the 3D camera through natural language prompts, allowing intelligent navigation to specific markers, areas, or data-driven locations.

---

## 1. User Interface Mockups

### 1.1 Floating Assistant Panel (Recommended)

```
┌─────────────────────────────────────────────────────────┐
│  ICAERUS Assistant                    [−] [×]          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  💬 Chat Messages                                      │
│  ┌─────────────────────────────────────────────────┐  │
│  │ You: "Show me the healthiest leaf"              │  │
│  └─────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 🤖 Assistant: Found marker 18A with 95%         │  │
│  │    healthiness. Moving camera...                 │  │
│  │    [Animating... ████████░░ 80%]                │  │
│  └─────────────────────────────────────────────────┘  │
│                                                         │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 🤖 Assistant: Camera focused on 18A             │  │
│  │    Healthiness: 95% | Risk: 12% | Diseases: 0   │  │
│  │    [View Details] [Go to Similar] [Back]         │  │
│  └─────────────────────────────────────────────────┘  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Quick Actions:                                         │
│  [Find Healthiest] [Find Most Diseased] [Tour Mode]    │
│  [Reset View] [Go to Marker...]                         │
├─────────────────────────────────────────────────────────┤
│  📝 Type your command...                                │
│  ┌─────────────────────────────────────────────────┐  │
│  │                                                  │  │
│  └─────────────────────────────────────────────────┘  │
│  [Send] [🎤 Voice]                                      │
└─────────────────────────────────────────────────────────┘
```

### 1.2 Integrated in Day Selection Panel

```
┌─────────────────────────────────────┐
│ DAY SELECTION                       │
├─────────────────────────────────────┤
│ Apr 21, 2023          [▼]          │
│                                     │
│ HEALTHINESS: 76%                   │
│ RISK DISEASE: 31%                   │
│ DISEASE: 22                         │
│                                     │
│ ○ RGB  ○ NDVI  ○ NIR               │
│                                     │
│ Labels: [ON]  Trace: [OFF]          │
│                                     │
│ ─────────────────────────────────  │
│ 🤖 ASSISTANT                        │
│ ┌────────────────────────────────┐ │
│ │ Quick Navigation:              │ │
│ │ • Healthiest marker            │ │
│ │ • Most diseased area           │ │
│ │ • Reset camera view            │ │
│ │                                │ │
│ │ [Open Full Assistant →]        │ │
│ └────────────────────────────────┘ │
└─────────────────────────────────────┘
```

### 1.3 Context Menu on Markers

```
Right-click on Marker 6A:
┌─────────────────────────────┐
│ View Details                 │
│ ─────────────────────────── │
│ 🤖 Ask Assistant:            │
│   • Navigate to this         │
│   • Find similar markers     │
│   • Plan flight from here    │
│   • Compare with others      │
└─────────────────────────────┘
```

---

## 2. User Flow Diagrams

### 2.1 Basic Navigation Flow

```
User Types: "Show healthiest leaf"
    │
    ├─→ Assistant analyzes data
    │   ├─→ Queries all markers
    │   ├─→ Finds max healthiness (95%)
    │   └─→ Identifies marker: 18A
    │
    ├─→ Assistant responds: "Found 18A (95% healthiness)"
    │
    ├─→ Camera animation starts
    │   ├─→ Current position: [50, 30, -50]
    │   ├─→ Target position: [18A coordinates]
    │   └─→ Animation duration: 2 seconds
    │
    ├─→ During animation:
    │   ├─→ Show progress indicator
    │   └─→ Display marker info preview
    │
    └─→ Camera arrives at marker
        ├─→ Highlight marker (pulse effect)
        ├─→ Show info card
        └─→ Offer follow-up actions
```

### 2.2 Complex Query Flow

```
User Types: "Show all markers with healthiness above 80%"
    │
    ├─→ Assistant analyzes
    │   ├─→ Filters markers: healthiness > 80%
    │   ├─→ Finds 12 matches
    │   └─→ Orders by healthiness (desc)
    │
    ├─→ Assistant responds: "Found 12 markers. Starting tour..."
    │
    ├─→ Tour Mode activated
    │   ├─→ Marker 1: 18A (95%) → Camera moves
    │   ├─→ Wait 3 seconds
    │   ├─→ Marker 2: 10B (92%) → Camera moves
    │   ├─→ Wait 3 seconds
    │   └─→ ... continues through all 12
    │
    └─→ User can:
        ├─→ Pause tour
        ├─→ Skip to next
        ├─→ Stop tour
        └─→ Select specific marker
```

### 2.3 Spatial Query Flow

```
User Types: "Focus on the north section"
    │
    ├─→ Assistant analyzes spatial data
    │   ├─→ Identifies field boundaries
    │   ├─→ Calculates north section (Y > threshold)
    │   └─→ Finds markers in north: 1A-10C
    │
    ├─→ Assistant responds: "Focusing on north section (10 markers)"
    │
    ├─→ Camera calculates optimal view
    │   ├─→ Center point: Average of north markers
    │   ├─→ Zoom level: Fit all markers in view
    │   └─→ Angle: Top-down with slight tilt
    │
    └─→ Camera animates to overview position
        └─→ Highlights all north markers
```

---

## 3. Example Interactions

### 3.1 Simple Navigation

**User:** "Show me marker 6A"

**Assistant:** "Moving camera to marker 6A..."
- Camera smoothly animates to 6A's position
- Marker pulses to indicate focus
- Info card appears showing 6A's data

---

### 3.2 Data-Driven Navigation

**User:** "Which marker has the highest disease count?"

**Assistant:** "Marker 32B has the highest disease count (5 diseases). Moving there now..."
- Queries all markers for disease count
- Identifies 32B as maximum
- Camera moves to 32B
- Shows detailed disease information

---

### 3.3 Comparative Navigation

**User:** "Show me the difference between marker 6A and 10B"

**Assistant:** "Comparing 6A and 10B. Moving to 6A first..."
- Camera moves to 6A, shows data
- After 3 seconds, moves to 10B
- Side-by-side comparison card appears
- Highlights differences (healthiness: 85% vs 92%)

---

### 3.4 Area Exploration

**User:** "Take me on a tour of unhealthy areas"

**Assistant:** "Found 8 markers with healthiness below 70%. Starting tour..."
- Filters markers: healthiness < 70%
- Orders by severity (lowest first)
- Camera tours each marker
- Each stop shows health data and recommendations

---

### 3.5 Spatial Navigation

**User:** "Show me the center of the field"

**Assistant:** "Calculating field center and moving camera..."
- Calculates centroid of all markers
- Camera moves to center position
- Adjusts zoom to show entire field
- Provides overview statistics

---

## 4. Camera Control Commands

### 4.1 Command Types

| Command Type | Example | Action |
|-------------|---------|--------|
| **Go to Marker** | "Go to 6A" | Move camera to specific marker |
| **Find Maximum** | "Show healthiest" | Find and navigate to max value |
| **Find Minimum** | "Show most diseased" | Find and navigate to min value |
| **Filter & Navigate** | "Show markers with health > 80%" | Filter and navigate to matches |
| **Spatial** | "Show north section" | Navigate to spatial region |
| **Tour** | "Tour all unhealthy markers" | Sequential navigation |
| **Comparison** | "Compare 6A and 10B" | Navigate between markers |
| **Reset** | "Reset view" | Return to default camera position |

### 4.2 Camera Animation Parameters

```javascript
{
  duration: 2000,        // Animation duration in ms
  easing: "easeInOut",   // Animation easing function
  zoomLevel: "auto",     // "auto", "close", "medium", "far"
  angle: "optimal",      // "top-down", "side", "optimal"
  focusMarker: true,     // Highlight target marker
  showInfo: true         // Show info card on arrival
}
```

### 4.3 Camera Positions

**Default View:**
- Position: `[50, 30, -50]`
- Target: Field center
- Zoom: Overview level

**Marker Focus:**
- Position: `[markerX + offsetX, markerY + height, markerZ + offsetZ]`
- Target: Marker position
- Zoom: Close-up level
- Offset calculated for optimal viewing angle

**Area Overview:**
- Position: Calculated to fit all markers in view
- Target: Center of area
- Zoom: Medium level
- Angle: Slight top-down tilt

---

## 5. Data Requirements

### 5.1 Marker Data Structure

```json
{
  "name": "6A",
  "position": {
    "x": 12.5,
    "y": 8.3,
    "z": -4.2
  },
  "metrics": {
    "healthiness": 85,
    "riskDisease": 28,
    "diseaseCount": 2,
    "vari": 0.72,
    "ndvi": 0.68
  },
  "metadata": {
    "type": "leaf",
    "section": "north",
    "row": 6,
    "column": "A"
  }
}
```

### 5.2 Camera State

```json
{
  "position": [50, 30, -50],
  "target": [0, 0, 0],
  "zoom": 1.0,
  "rotation": {
    "x": 0.5,
    "y": 0.3,
    "z": 0
  },
  "isAnimating": false,
  "currentFocus": "6A"
}
```

---

## 6. Assistant Prompt Engineering

### 6.1 System Prompt

```
You are a camera navigation assistant for ICAERUS, a 3D agricultural field monitoring system.

Your role:
- Help users navigate the 3D scene using natural language
- Understand spatial queries and data-driven navigation requests
- Control camera movement to focus on markers, areas, or data patterns

Available data:
- Marker positions (X, Y, Z coordinates)
- Healthiness percentages (0-100%)
- Risk disease percentages (0-100%)
- Disease counts (integers)
- Spatial relationships (north/south/east/west sections)

Camera control commands:
- "go_to_marker": Navigate to specific marker
- "find_max": Find marker with maximum value for metric
- "find_min": Find marker with minimum value for metric
- "filter_and_navigate": Filter markers by criteria and navigate
- "spatial_navigation": Navigate to spatial region
- "tour": Sequential navigation through multiple markers
- "compare": Navigate between markers for comparison
- "reset": Return to default camera view

When responding:
1. Acknowledge the user's request
2. Analyze the data to find the target(s)
3. Explain what you found
4. Execute camera movement
5. Provide follow-up suggestions
```

### 6.2 Example Prompts & Responses

**User:** "Show me the healthiest leaf"

**Assistant Processing:**
1. Query all markers for healthiness values
2. Find maximum: Marker 18A with 95%
3. Get marker position: [x: 15.2, y: 12.5, z: -3.8]
4. Calculate optimal camera position
5. Generate response and execute movement

**Assistant Response:**
"I found marker 18A with the highest healthiness at 95%. Moving the camera to focus on it now..."

**Camera Action:**
- Animate from current position to 18A
- Duration: 2 seconds
- Show progress indicator
- Highlight marker on arrival

---

## 7. UI Components

### 7.1 Assistant Chat Panel

**Features:**
- Message history with scroll
- Typing indicator
- Quick action buttons
- Voice input option
- Markdown support for responses

**States:**
- Idle: Ready for input
- Processing: "Analyzing..."
- Animating: "Moving camera... [progress bar]"
- Complete: Show results and follow-up actions

### 7.2 Camera Control Overlay

**Features:**
- Current focus indicator
- Animation progress bar
- Quick navigation buttons
- Reset view button
- Tour controls (pause, skip, stop)

**Visual Indicators:**
- Marker highlight (pulse effect)
- Camera path preview (optional)
- Info card on arrival
- Spatial region highlighting

### 7.3 Info Cards

**Content:**
- Marker name and position
- Key metrics (healthiness, risk, diseases)
- Quick actions (view details, compare, plan flight)
- Navigation history (back button)

**Positioning:**
- Appears near focused marker
- Auto-dismisses after 5 seconds
- Can be pinned for persistent display

---

## 8. Error Handling

### 8.1 No Results Found

**User:** "Show markers with healthiness above 100%"

**Assistant:** "No markers found matching that criteria. The maximum healthiness is 95%. Would you like to see markers above 90% instead?"

### 8.2 Ambiguous Queries

**User:** "Show me the best one"

**Assistant:** "I need more information. Do you mean the healthiest marker, the one with lowest disease risk, or something else?"

### 8.3 Invalid Marker Names

**User:** "Go to marker 99Z"

**Assistant:** "Marker 99Z doesn't exist. The available markers range from 1A to 45C. Would you like me to list all markers?"

---

## 9. Advanced Features

### 9.1 Tour Mode

**Features:**
- Sequential navigation through filtered markers
- Configurable delay between stops
- Pause/resume/skip controls
- Auto-advance or manual control
- Tour history and replay

### 9.2 Comparison Mode

**Features:**
- Side-by-side marker comparison
- Split-screen view option
- Quick toggle between markers
- Difference highlighting
- Export comparison data

### 9.3 Spatial Awareness

**Features:**
- Section identification (north/south/east/west)
- Distance calculations between markers
- Area coverage visualization
- Clustering analysis
- Boundary detection

### 9.4 Learning & Preferences

**Features:**
- Remember frequently accessed markers
- Learn preferred camera angles
- Suggest navigation based on patterns
- Customizable default views
- User-defined shortcuts

---

## 10. Integration Points

### 10.1 With Existing Components

- **DateSelector:** Camera navigation respects selected date
- **RowRadioButtonsGroup:** Navigation works with RGB/NDVI/NIR modes
- **LeavesPosition:** Uses marker positions for navigation
- **SensorsPosition:** Includes sensor markers in navigation
- **LeafCardPopup:** Can trigger navigation from popup

### 10.2 With Assistant Features

- **Synthetic Data Generation:** Navigate to newly generated data
- **Flight Planning:** Preview flight path from camera view
- **Data Analysis:** Visualize analysis results through navigation

---

## 11. Performance Considerations

### 11.1 Animation Performance

- Use requestAnimationFrame for smooth animations
- Limit concurrent animations
- Optimize camera calculations
- Cache marker positions

### 11.2 Data Query Performance

- Index marker data for fast lookups
- Cache healthiness/disease data
- Lazy load detailed marker information
- Debounce rapid queries

---

## 12. Accessibility

### 12.1 Keyboard Navigation

- Tab through quick actions
- Enter to send message
- Arrow keys for tour navigation
- Escape to cancel/reset

### 12.2 Screen Reader Support

- Announce camera movements
- Describe focused markers
- Read assistant responses
- Provide navigation status

---

## 13. Future Enhancements

1. **Voice Control:** Full voice navigation support
2. **Gesture Control:** Hand tracking for VR/AR
3. **AI Suggestions:** Proactive navigation recommendations
4. **Collaborative Viewing:** Share camera position with team
5. **Recording:** Record and replay navigation sequences
6. **Export:** Export camera paths as videos or animations
