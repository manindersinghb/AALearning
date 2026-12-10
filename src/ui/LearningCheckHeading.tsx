import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

/** Keep a check's new prompt discoverable without adding another Tab stop. */
export function LearningCheckHeading({ announcement, children }: { announcement: string; children: React.ReactNode }) {
  const heading = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS === 'web') heading.current?.focus();
    else AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);
  return <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={announcement}
    tabIndex={Platform.OS === 'web' ? -1 : undefined} style={{ gap: 12 }}>
    {children}
  </View>;
}
