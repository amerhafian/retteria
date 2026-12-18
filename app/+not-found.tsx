import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Text accessibilityRole="header" style={styles.title}>
          Diese Seite gibt es nicht.
        </Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Zum Bestand</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.cream,
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: colors.brown,
    fontSize: 22,
    fontWeight: '700',
  },
  link: {
    marginTop: 16,
  },
  linkText: {
    color: colors.leaf,
    fontSize: 16,
    fontWeight: '700',
  },
});
