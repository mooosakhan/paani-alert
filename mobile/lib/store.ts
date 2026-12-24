import * as SecureStore from "expo-secure-store";

// Login ke tokens phone ki mehfooz jagah (Keychain / Keystore) mein
export const secure = {
  get: (key: string) => SecureStore.getItemAsync(key),
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  remove: (key: string) => SecureStore.deleteItemAsync(key),
};
