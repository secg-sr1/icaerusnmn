# Marker Visualization Improvement Suggestions

## Current State
- **Leaves**: Red cubes (0.5×0.5×0.5) with red text labels (100px font)
- **Sensors**: Grey cubes (0.5×0.5×0.5) with blue text labels (100px font)
- Labels are very large and can clutter the view

## Suggested Improvements

### 1. **Health-Based Color Coding** ⭐ (Recommended)
- **Green** (80-100% healthiness): Healthy markers
- **Yellow** (60-79% healthiness): Moderate health
- **Orange** (40-59% healthiness): Low health
- **Red** (<40% healthiness): Critical/unhealthy
- Makes it immediately clear which areas need attention

### 2. **Shape Differentiation**
- **Leaves**: Use **spheres** or **cylinders** (more organic, plant-like)
- **Sensors**: Use **octahedrons** or **tetrahedrons** (tech/device-like)
- Helps distinguish marker types at a glance

### 3. **Size Variation Based on Importance**
- Larger markers for:
  - Higher disease count
  - Lower healthiness (more attention needed)
  - Recently updated data
- Creates visual hierarchy

### 4. **Improved Label Design**
- **Smaller badges** (12-16px font) instead of 100px
- **Background badges** with rounded corners
- **Color-coded** to match marker health
- **Positioned above** marker (not overlapping)
- **Optional**: Show only on hover or when zoomed in

### 5. **Visual Indicators**
- **Pulsing glow** for markers needing attention
- **Ring indicators** showing health status
- **Height indicators** (lines extending upward)
- **Status icons** (✓ for healthy, ⚠ for warning, ✗ for critical)

### 6. **Hover Effects**
- **Elevation** (marker lifts up)
- **Glow effect** (emissive material)
- **Scale up** slightly (1.2x)
- **Show detailed tooltip** with metrics

### 7. **Grouping & Connections**
- **Connecting lines** between related markers
- **Area highlights** for regions with similar health
- **Cluster visualization** when zoomed out

### 8. **3D Icons/Sprites**
- Use **billboard sprites** that always face camera
- **Icon-based** markers (leaf icon, sensor icon)
- Better visibility from all angles

### 9. **Depth & Height Visualization**
- **Vertical lines** connecting markers to ground
- **Height-based coloring** (darker = lower, lighter = higher)
- **Shadow casting** for depth perception

### 10. **Performance Optimizations**
- **Level of Detail (LOD)**: Simpler shapes when far away
- **Instancing**: Use instanced meshes for better performance
- **Culling**: Hide markers outside view frustum

## Recommended Implementation Priority

### Phase 1: Quick Wins
1. ✅ Health-based color coding
2. ✅ Smaller, styled labels
3. ✅ Hover effects
4. ✅ Shape differentiation (spheres vs cubes)

### Phase 2: Enhanced Visuals
5. Size variation based on metrics
6. Pulsing/glow effects for critical markers
7. Improved label positioning

### Phase 3: Advanced Features
8. Grouping and connections
9. 3D icons/sprites
10. Performance optimizations

## Color Scheme Suggestions

### Health Status Colors
```javascript
const healthColors = {
  excellent: '#4CAF50',  // Green - 90-100%
  good: '#8BC34A',       // Light Green - 80-89%
  moderate: '#FFC107',   // Yellow - 60-79%
  poor: '#FF9800',       // Orange - 40-59%
  critical: '#F44336'    // Red - <40%
};
```

### Marker Type Colors
```javascript
const typeColors = {
  leaf: '#E91E63',       // Pink/Magenta
  sensor: '#2196F3'      // Blue
};
```

## Label Design Examples

### Option A: Badge Style
```
┌─────┐
│ 6A  │  ← Small badge above marker
└─────┘
  ●    ← Colored marker
```

### Option B: Minimal (Hover Only)
```
  ●    ← Marker only, label appears on hover
```

### Option C: Icon + Badge
```
  🍃 6A  ← Icon + compact label
  ●
```

## Implementation Example Structure

```javascript
// Marker with health-based styling
<group position={position}>
  {/* Health ring indicator */}
  <Ring args={[0.6, 0.7]} rotation={[-Math.PI/2, 0, 0]}>
    <meshStandardMaterial color={healthColor} transparent opacity={0.3} />
  </Ring>
  
  {/* Main marker (sphere for leaves, octahedron for sensors) */}
  <Sphere args={[size]} scale={hovered ? 1.2 : 1}>
    <meshStandardMaterial 
      color={healthColor} 
      emissive={needsAttention ? healthColor : '#000000'}
      emissiveIntensity={needsAttention ? 0.5 : 0}
    />
  </Sphere>
  
  {/* Label badge (only when close or hovered) */}
  {showLabel && (
    <Html>
      <Badge color={healthColor}>{markerName}</Badge>
    </Html>
  )}
</group>
```
