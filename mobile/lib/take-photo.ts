import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

const LONG_SIDE = 1280;

export class CameraBlocked extends Error {}
type From = "camera" | "gallery";

// null: bande ne camera band kar diya. Photo chhoti ho jati hai, aur us ki location (EXIF) nikal jati hai.
async function shoot(from: From, base64: boolean) {
  if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    throw new CameraBlocked("Allow the camera in your phone settings, or choose from the gallery.");
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
  const picked = from === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled) return null;
  const { uri, width, height } = picked.assets[0];
  const work = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > LONG_SIDE) work.resize(width > height ? { width: LONG_SIDE } : { height: LONG_SIDE });
  return (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64 });
}
export const takePhoto = async (from: From) => (await shoot(from, false))?.uri ?? null;
// Website ke safhe ko dene ke liye (WebPage)
export const takePhotoData = async (from: From) => (await shoot(from, true))?.base64 ?? null;
