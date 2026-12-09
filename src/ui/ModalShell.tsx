import React from 'react';
import { Modal, ScrollView, View, useWindowDimensions } from 'react-native';
import { Heading, IconButton, Label } from './Primitives';
import { colors } from './theme';
export function ModalShell({ visible, onClose, title, subtitle, children, width = 680 }: { visible: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode; width?: number }) {
  const { height } = useWindowDimensions();
  return <Modal visible={visible} transparent animationType="fade" accessibilityLabel={title} onRequestClose={onClose}>
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#243D4266' }}>
      <View accessible={false} aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={onClose} style={{ position: 'absolute', inset: 0 }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: width, maxHeight: height - 40, backgroundColor: colors.cream, borderRadius: 28, borderWidth: 1, borderColor: '#FFFFFF', overflow: 'hidden', boxShadow: '0px 20px 80px #203C4226' }}>
        <View style={{ padding: 24, flexDirection: 'row', gap: 16, alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line }}><View style={{ flex: 1 }}><Heading style={{ fontSize: 23 }}>{title}</Heading>{subtitle && <Label style={{ color: colors.muted, fontSize: 13, marginTop: 3 }}>{subtitle}</Label>}</View><IconButton name="close" label="Close dialog" onPress={onClose} /></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 20 }}>{children}</ScrollView>
      </View>
    </View>
  </Modal>;
}
