import { Stack } from 'expo-router';
export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f2effb' } }}><Stack.Screen name="(tabs)" /><Stack.Screen name="events/[id]" /><Stack.Screen name="artists/[id]" /><Stack.Screen name="[...rest]" /></Stack>;
}
