import { Directory, File, Paths } from "expo-file-system";

const folder = new Directory(Paths.document, "repairs");
const nameOf = (uri: string) => uri.split("/").pop()!;

// Camera ki photo cache mein hoti hai, jo phone kabhi bhi saaf kar sakta hai. Bhejne tak apne paas rakho.
// Sirf naam yaad rakhte hain: iPhone par app update ke baad folder ka pata badal jata hai.
export async function keepPhoto(uri: string) {
  if (!folder.exists) folder.create({ intermediates: true });
  const name = `${Date.now()}-${nameOf(uri)}`;
  await new File(uri).copy(new File(folder, name));
  return name;
}
export const photoUri = (name: string) => new File(folder, name).uri;
export function dropPhoto(name: string) {
  const file = new File(folder, name);
  if (file.exists) file.delete();
}
export const formPart = async (uri: string) => ({ uri, name: "photo.jpg", type: "image/jpeg" }) as unknown as Blob;
