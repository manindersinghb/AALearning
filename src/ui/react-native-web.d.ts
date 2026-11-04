import 'react-native';
declare module 'react-native' {
  interface PressableStateCallbackType {
    /** react-native-web supplies hover state; absent on native renderers. */
    readonly hovered?: boolean;
  }
}
