// Sirf development mein browser se check karne ke liye. Asli app phone par chalti hai.
export const secure = {
  get: async (key: string) => localStorage.getItem(key),
  set: async (key: string, value: string) => localStorage.setItem(key, value),
  remove: async (key: string) => localStorage.removeItem(key),
};
