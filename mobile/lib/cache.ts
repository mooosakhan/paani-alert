import AsyncStorage from "@react-native-async-storage/async-storage";

export async function load<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
export const save = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
export const drop = (key: string) => AsyncStorage.removeItem(key).catch(() => {});
