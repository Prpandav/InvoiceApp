import React from 'react';
import { View, ViewProps } from 'react-native';

interface ResponsiveContainerProps extends ViewProps {
  children: React.ReactNode;
  maxWidthClassName?: string;
  className?: string;
}

/**
 * ResponsiveContainer
 * Constrains content width on desktop web browsers (Stripe / Mercury style)
 * while preserving 100% full-width layout on mobile phone screens.
 */
export const ResponsiveContainer: React.FC<ResponsiveContainerProps> = ({
  children,
  maxWidthClassName = 'max-w-6xl',
  className = '',
  style,
  ...props
}) => {
  return (
    <View
      className={`w-full flex-1 self-center ${maxWidthClassName} ${className}`}
      style={style}
      {...props}
    >
      {children}
    </View>
  );
};

