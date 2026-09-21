# Unified Assistant Integration Guide

## Overview
This document outlines how to integrate both Camera Control and Flight Planning features into a unified OpenAI assistant interface for the ICAERUS application.

---

## 1. Unified Assistant Architecture

### 1.1 Assistant Capabilities

The unified assistant handles three main feature areas:

1. **Synthetic Data Generation**
   - Generate realistic data for markers
   - Create scenarios and patterns
   - Modify existing data

2. **Camera Navigation**
   - Navigate to markers based on queries
   - Tour multiple markers
   - Spatial navigation

3. **Flight Planning**
   - Create flight plans
   - Optimize routes
   - Simulate flights

### 1.2 Unified Interface Design

```
┌─────────────────────────────────────────────────────────┐
│  ICAERUS Assistant                    [−] [×]          │
├─────────────────────────────────────────────────────────┤
│  Tabs: [💬 Chat] [📊 Data] [📷 Camera] [✈️ Flights]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  💬 Chat Tab (Default)                                  │
│  ┌─────────────────────────────────────────────────┐  │
│  │ You: "Show me the healthiest leaf and plan a    │  │
│  │       flight to check similar areas"            │  │
│  └─────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 🤖 Assistant:                                    │  │
│  │ 1. Found marker 18A with 95% healthiness        │  │
│  │    → Moving camera...                            │  │
│  │                                                   │  │
│  │ 2. Analyzing similar markers...                  │  │
│  │    Found 5 markers with healthiness > 90%       │  │
│  │                                                   │  │
│  │ 3. Creating flight plan to visit these areas... │  │
│  │    → Generated plan with 8 waypoints            │  │
│  │                                                   │  │
│  │ [View Flight Plan] [Simulate] [Modify]           │  │
│  └─────────────────────────────────────────────────┘  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Quick Actions:                                         │
│  [Find Healthiest] [Plan Flight] [Generate Data]        │
├─────────────────────────────────────────────────────────┤
│  📝 Type your command...                                │
│  ┌─────────────────────────────────────────────────┐  │
│  │                                                  │  │
│  └─────────────────────────────────────────────────┘  │
│  [Send] [🎤] [📎]                                       │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Cross-Feature Workflows

### 2.1 Data → Camera → Flight Workflow

```
User: "Generate synthetic data for unhealthy markers, then show me where they are, and plan a flight to check them"

Step 1: Data Generation
├─→ Assistant generates synthetic data
├─→ Updates markers with new healthiness values
└─→ Confirms: "Generated data for 8 markers"

Step 2: Camera Navigation
├─→ Assistant identifies markers with low healthiness
├─→ Camera tours through these markers
└─→ Shows: "Here are the 8 markers needing attention"

Step 3: Flight Planning
├─→ Assistant creates flight plan
├─→ Prioritizes the 8 markers
├─→ Generates optimal route
└─→ Shows: "Flight plan ready to visit these markers"
```

### 2.2 Flight → Camera Preview Workflow

```
User: "Show me what the planned flight will look like"

Step 1: Flight Plan Exists
├─→ Loads scheduled flight plan
└─→ Extracts waypoints

Step 2: Camera Preview
├─→ Camera tours through waypoints
├─→ Shows each waypoint location
└─→ Highlights markers to be visited

Step 3: Simulation Option
├─→ Offers to run full simulation
└─→ User can watch animated flight
```

### 2.3 Analysis → Navigation → Planning Workflow

```
User: "Analyze the field and show me problem areas, then plan a flight"

Step 1: Analysis
├─→ Assistant analyzes all marker data
├─→ Identifies patterns and anomalies
└─→ Reports: "Found 3 problem clusters"

Step 2: Navigation
├─→ Camera tours problem clusters
├─→ Shows each cluster in detail
└─→ Provides insights at each location

Step 3: Planning
├─→ Creates flight plan prioritizing clusters
├─→ Optimizes route for efficiency
└─→ Schedules flight for optimal time
```

---

## 3. Assistant Command Recognition

### 3.1 Intent Classification

The assistant needs to classify user intents into categories:

**Data Generation Intent:**
- Keywords: "generate", "create", "synthetic", "data", "scenario"
- Examples: "Generate data for all markers", "Create unhealthy scenario"

**Camera Navigation Intent:**
- Keywords: "show", "go to", "navigate", "focus", "view", "camera"
- Examples: "Show healthiest", "Go to marker 6A", "Focus on north"

**Flight Planning Intent:**
- Keywords: "plan", "flight", "schedule", "route", "waypoint", "drone"
- Examples: "Plan a flight", "Schedule for tomorrow", "Create route"

**Combined Intent:**
- Multiple intents in one query
- Examples: "Show unhealthy areas and plan flight", "Generate data then navigate"

### 3.2 Command Parsing Examples

**Example 1: Single Intent**
```
User: "Show me the healthiest leaf"
Intent: Camera Navigation
Action: Find max healthiness → Navigate to marker
```

**Example 2: Sequential Intents**
```
User: "Generate data for unhealthy markers, then show me where they are"
Intents: [Data Generation, Camera Navigation]
Actions: 
  1. Generate synthetic data
  2. Navigate to markers with new data
```

**Example 3: Combined Intent**
```
User: "Plan a flight to check the most diseased areas"
Intents: [Camera Navigation (implicit), Flight Planning]
Actions:
  1. Find most diseased markers (camera logic)
  2. Create flight plan visiting those markers
```

---

## 4. Context Management

### 4.1 Context Stack

The assistant maintains context across interactions:

```javascript
{
  "currentDate": "2023-04-21",
  "selectedType": "RGB",
  "recentMarkers": ["18A", "6A", "10B"],
  "activeFlightPlan": "flight_plan_001",
  "cameraPosition": [50, 30, -50],
  "lastAction": "navigate_to_marker",
  "conversationHistory": [...]
}
```

### 4.2 Context Usage

**Referential Queries:**
```
User: "Plan a flight to visit those markers"
→ Assistant uses "recentMarkers" from context
```

**Implicit Parameters:**
```
User: "Schedule a flight"
→ Assistant uses "currentDate" and "selectedType" from context
```

**Follow-up Actions:**
```
User: "Show me that area again"
→ Assistant uses "cameraPosition" and "lastAction" from context
```

---

## 5. UI Component Integration

### 5.1 Assistant Panel Placement

**Option A: Floating Panel (Recommended)**
- Position: Bottom-right corner
- Collapsible to icon
- Always accessible
- Doesn't obstruct 3D view

**Option B: Sidebar Panel**
- Position: Right side
- Fixed width
- More space for complex UI
- Can be collapsed

**Option C: Integrated in Day Selection**
- Position: Within existing panel
- Limited space
- Quick access
- Expandable to full panel

### 5.2 Integration with Existing Components

**DateSelector Integration:**
- Assistant aware of selected date
- Can suggest date-specific actions
- Updates when date changes

**RowRadioButtonsGroup Integration:**
- Assistant aware of visualization mode (RGB/NDVI/NIR)
- Can suggest mode-specific actions
- Considers mode in data queries

**Scene Component Integration:**
- Direct camera control access
- Marker position access
- Real-time scene updates

**Model Page Integration:**
- Assistant accessible from model page
- Context-aware of current view
- Can trigger popups and overlays

---

## 6. State Management

### 6.1 Global State Structure

```javascript
{
  assistant: {
    isOpen: false,
    activeTab: "chat",
    conversationHistory: [],
    context: {...},
    isLoading: false
  },
  camera: {
    position: [50, 30, -50],
    target: [0, 0, 0],
    isAnimating: false,
    animationQueue: []
  },
  flightPlans: {
    active: null,
    scheduled: [],
    simulated: null
  },
  syntheticData: {
    generated: {},
    scenarios: []
  }
}
```

### 6.2 State Updates Flow

```
User Action
    │
    ├─→ Assistant processes intent
    │
    ├─→ Updates relevant state
    │   ├─→ Camera state (if navigation)
    │   ├─→ Flight plan state (if planning)
    │   └─→ Data state (if generation)
    │
    └─→ UI components react to state
        ├─→ Scene updates camera
        ├─→ Flight panel updates
        └─→ Data displays update
```

---

## 7. Error Handling & Edge Cases

### 7.1 Common Error Scenarios

**No Data Available:**
```
User: "Show me the healthiest marker"
Assistant: "I don't have healthiness data for the selected date. Would you like me to generate synthetic data first?"
```

**Invalid Marker:**
```
User: "Go to marker 99Z"
Assistant: "Marker 99Z doesn't exist. Available markers range from 1A to 45C. Did you mean a different marker?"
```

**Ambiguous Query:**
```
User: "Show me the best one"
Assistant: "I need clarification. Do you mean the healthiest marker, the one with lowest disease risk, or something else?"
```

**Conflicting Actions:**
```
User: "Plan a flight" (while camera is animating)
Assistant: "I'll create the flight plan. The camera will finish its current movement first."
```

### 7.2 Graceful Degradation

**If Assistant Unavailable:**
- Show fallback UI with manual controls
- Provide preset actions
- Allow direct camera/flight controls

**If Data Missing:**
- Offer to generate synthetic data
- Suggest alternative queries
- Provide available options

**If Feature Unsupported:**
- Explain limitation
- Suggest alternatives
- Offer to implement feature

---

## 8. Performance Optimization

### 8.1 Lazy Loading

- Load assistant UI only when opened
- Load flight planning only when needed
- Load simulation only when requested

### 8.2 Caching

- Cache marker positions
- Cache healthiness data
- Cache flight plan calculations
- Cache assistant responses (for similar queries)

### 8.3 Background Processing

- Generate flight plans in background
- Pre-calculate common queries
- Pre-load next likely actions

---

## 9. User Experience Flow

### 9.1 First-Time User Flow

```
1. User opens Model page
2. Sees assistant icon/button
3. Clicks to open assistant
4. Sees welcome message with examples
5. Tries first command
6. Assistant guides through process
7. User learns capabilities
```

### 9.2 Experienced User Flow

```
1. User opens Model page
2. Directly types command
3. Assistant executes immediately
4. User reviews results
5. User issues follow-up command
6. Assistant uses context
7. Seamless interaction
```

### 9.3 Power User Flow

```
1. User opens Model page
2. Uses keyboard shortcuts
3. Issues complex multi-step commands
4. Assistant executes efficiently
5. User exports/saves results
6. User schedules automated actions
```

---

## 10. Implementation Phases

### Phase 1: Foundation (Weeks 1-2)
- Basic assistant UI
- Simple command parsing
- Camera control integration
- Basic flight planning

### Phase 2: Core Features (Weeks 3-4)
- Advanced camera navigation
- Flight plan optimization
- Simulation system
- Data generation

### Phase 3: Integration (Weeks 5-6)
- Cross-feature workflows
- Context management
- State synchronization
- Error handling

### Phase 4: Polish (Weeks 7-8)
- UI/UX refinement
- Performance optimization
- Documentation
- User testing

---

## 11. Success Metrics

### 11.1 User Engagement
- Assistant usage frequency
- Commands per session
- Feature discovery rate
- User satisfaction

### 11.2 Feature Effectiveness
- Camera navigation accuracy
- Flight plan optimization
- Time saved vs manual
- Error rate

### 11.3 System Performance
- Response time
- Animation smoothness
- Resource usage
- Stability

---

## 12. Future Enhancements

1. **Voice Control:** Full voice interaction
2. **Predictive Suggestions:** Proactive recommendations
3. **Learning System:** Adapt to user patterns
4. **Multi-User:** Collaborative planning
5. **Mobile Support:** Assistant on mobile devices
6. **Offline Mode:** Basic functionality without internet
7. **Custom Commands:** User-defined shortcuts
8. **Integration APIs:** Connect with external systems
