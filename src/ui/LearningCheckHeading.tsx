import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

/** Keep a check's new prompt discoverable without adding another Tab stop. */
export function LearningCheckHeading({ announcement, children, autoFocus = true }: { announcement: string; children: React.ReactNode; autoFocus?: boolean }) {
  const heading = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!autoFocus) return;
    if (Platform.OS === 'web') heading.current?.focus();
    else AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement, autoFocus]);
  return <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={announcement}
    tabIndex={Platform.OS === 'web' ? -1 : undefined} style={{ gap: 12 }}>
    {children}
  </View>;
}
