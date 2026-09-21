/**
 * Shared minimalistic style utilities for insights components
 */

export const getMinimalCardStyles = (darkMode) => ({
  bgcolor: 'transparent',
  border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
  borderRadius: 1,
  boxShadow: 'none',
  '&:hover': {
    borderColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'
  }
});

export const getMinimalTypographyStyles = (darkMode, variant = 'body') => {
  const baseStyles = {
    fontFamily: 'Manrope, sans-serif',
    fontWeight: 300
  };

  const colorMap = {
    primary: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.7)',
    secondary: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
    muted: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'
  };

  const variantStyles = {
    h6: {
      ...baseStyles,
      fontWeight: 400,
      fontSize: '1rem',
      color: colorMap.primary
    },
    subtitle1: {
      ...baseStyles,
      fontWeight: 400,
      fontSize: '0.9rem',
      color: colorMap.primary
    },
    subtitle2: {
      ...baseStyles,
      fontWeight: 300,
      fontSize: '0.85rem',
      color: colorMap.secondary,
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    },
    body: {
      ...baseStyles,
      fontSize: '0.875rem',
      color: colorMap.primary
    },
    body2: {
      ...baseStyles,
      fontSize: '0.8rem',
      color: colorMap.secondary
    },
    caption: {
      ...baseStyles,
      fontSize: '0.75rem',
      color: colorMap.muted
    }
  };

  return variantStyles[variant] || variantStyles.body;
};

export const getMinimalChipStyles = (darkMode, color = null) => {
  const baseStyles = {
    fontSize: 10,
    height: 20,
    fontWeight: 300,
    borderRadius: 0.5,
    border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
  };

  if (color) {
    return {
      ...baseStyles,
      bgcolor: `${color}15`,
      borderColor: `${color}30`,
      color: color
    };
  }

  return baseStyles;
};

export const getMinimalDividerStyles = (darkMode) => ({
  borderColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
  my: 2
});

export const getMinimalBoxStyles = (darkMode) => ({
  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
  border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
  borderRadius: 1,
  p: 2
});
