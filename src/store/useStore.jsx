import { create } from "zustand";


export let useStore = create((set) => ({

    value: 'RGB',
    currentValue: () => set(state => ({ value: state.value})),
    setValue: (newValue) => set({ value: newValue}),

    darkMode: false,
    setDarkMode: (darkMode) => set({ darkMode }),

    showLabels: false,
    setShowLabels: (show) => set({ showLabels: show }),

    showTrace: false,
    setShowTrace: (show) => set({ showTrace: show }),
    traceStatus: 'paused',
    setTraceStatus: (status) => set({ traceStatus: status }),
    traceSource: 'json',
    setTraceSource: (source) => set({ traceSource: source }),
    traceRoute: [],
    setTraceRoute: (route) => set({ traceRoute: route }),
    traceSpeed: 1,
    setTraceSpeed: (speed) => set({ traceSpeed: speed }),
    traceProgress: 0,
    setTraceProgress: (progress) => set({ traceProgress: progress }),
    traceVisualProgress: 0,
    setTraceVisualProgress: (progress) => set({ traceVisualProgress: progress }),
    traceTelemetry: { position: null, heading: 0 },
    setTraceTelemetry: (telemetry) => set({ traceTelemetry: telemetry }),
    traceResetKey: 0,
    resetTrace: () => set((state) => ({ traceStatus: 'paused', traceProgress: 0, traceVisualProgress: 0, traceTelemetry: { position: null, heading: 0 }, traceResetKey: state.traceResetKey + 1 })),

    showRecordedTrace: false,
    setShowRecordedTrace: (show) => set({ showRecordedTrace: show }),

    showCameras: false,
    setShowCameras: (show) => set({ showCameras: show }),

    showPlantLocator: false,
    setShowPlantLocator: (show) => set({ showPlantLocator: show }),

    showPlantDiseases: false,
    setShowPlantDiseases: (show) => set({ showPlantDiseases: show }),

    showPlantRisk: false,
    setShowPlantRisk: (show) => set({ showPlantRisk: show }),
    plantAnalysisSummary: { total: 0, rows: 0, healthy: 0, diseased: 0, risk: 0, 'low-iron': 0, mildew: 0 },
    setPlantAnalysisSummary: (summary) => set({ plantAnalysisSummary: summary }),
    inspectionRouteTarget: null,
    setInspectionRouteTarget: (target) => set({ inspectionRouteTarget: target }),
    inspectionRouteStats: { distance: 0, targets: 0, waypoints: 0, duration: 0, battery: 0 },
    setInspectionRouteStats: (stats) => set({ inspectionRouteStats: stats }),

    showSimulator: false,
    setShowSimulator: (show) => set({ showSimulator: show }),
    showPathGenerator: false,
    setShowPathGenerator: (show) => set({ showPathGenerator: show }),
    pathGeneratorStatus: 'paused',
    setPathGeneratorStatus: (status) => set({ pathGeneratorStatus: status }),
    pathGeneratorSpeed: 1,
    setPathGeneratorSpeed: (speed) => set({ pathGeneratorSpeed: speed }),
    pathGeneratorResetKey: 0,
    pathGeneratorTelemetry: { position: null, heading: 0, progress: 0 },
    setPathGeneratorTelemetry: (telemetry) => set({ pathGeneratorTelemetry: telemetry }),
    pathGeneratorRoute: [],
    setPathGeneratorRoute: (route) => set({ pathGeneratorRoute: route }),
    resetPathGenerator: () => set((state) => ({ pathGeneratorStatus: 'paused', pathGeneratorTelemetry: { position: null, heading: 0, progress: 0 }, pathGeneratorResetKey: state.pathGeneratorResetKey + 1 })),
    simulatorStatus: 'idle',
    setSimulatorStatus: (status) => set({ simulatorStatus: status }),
    simulatorSpeed: 1,
    setSimulatorSpeed: (speed) => set({ simulatorSpeed: speed }),
    simulatorSensor: 'RGB',
    setSimulatorSensor: (sensor) => set({ simulatorSensor: sensor }),
    simulatorCapture: null,
    setSimulatorCapture: (capture) => set({ simulatorCapture: capture }),
    simulatorResetKey: 0,
    resetSimulator: () => set((state) => ({
        simulatorStatus: 'idle',
        simulatorResetKey: state.simulatorResetKey + 1,
        simulatorCapture: null,
        simulatorTelemetry: { waypoint: 1, altitude: 4, speed: 0, battery: 100, distance: 0, photos: 0, positioning: 'RTK fixed' },
    })),
    simulatorTelemetry: { waypoint: 1, altitude: 4, speed: 0, battery: 100, distance: 0, photos: 0, positioning: 'RTK fixed' },
    setSimulatorTelemetry: (telemetry) => set({ simulatorTelemetry: telemetry }),

    dateChange: '2024-08-30',
    currentDate: () => set(state => ({ date: state.dateChange })),
    setDateChange: (date) => set({ dateChange: date }),

    tabChange: 'leaves',
    currentTab: () => set(state => ({ tab: state.tabChange })),
    setTabChange: (tab) => set({ tabChange: tab }),

    highlightedMarkers: [],
    setHighlightedMarkers: (markers) => set({ highlightedMarkers: markers }),

}))
