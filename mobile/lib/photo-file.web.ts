// Sirf development mein browser se check karne ke liye
export const keepPhoto = async (uri: string) => uri;
export const photoUri = (name: string) => name;
export const dropPhoto = (_name: string) => {};
export const formPart = async (uri: string) => (await fetch(uri)).blob();
