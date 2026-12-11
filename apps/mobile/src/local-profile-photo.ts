import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";

const key = (userId: string) => "servicehub.profile-photo.v1:" + userId;

function savedFile(name: string | null) {
  return name && /^profile-[a-z0-9_-]+-\d+-[a-z0-9]+\.jpg$/.test(name)
    ? new File(Paths.document, name)
    : null;
}

export async function getLocalProfilePhoto(userId: string) {
  const file = savedFile(await AsyncStorage.getItem(key(userId)));
  return file?.exists ? file.uri : null;
}

export async function saveLocalProfilePhoto(userId: string, base64: string) {
  const previous = savedFile(await AsyncStorage.getItem(key(userId)));
  const name =
    "profile-" +
    userId.replace(/[^a-z0-9_-]/gi, "_").toLowerCase() +
    "-" +
    Date.now() +
    "-" +
    Math.random().toString(36).slice(2) +
    ".jpg";
  const file = new File(Paths.document, name);
  try {
    file.create();
    await file.write(base64, { encoding: "base64" });
    await AsyncStorage.setItem(key(userId), name);
  } catch (error) {
    if (file.exists) {
      try {
        file.delete();
      } catch {
        /* Keep the original storage error. */
      }
    }
    throw error;
  }
  if (previous?.exists) {
    try {
      previous.delete();
    } catch {
      /* The new photo is already saved. */
    }
  }
  return file.uri;
}
