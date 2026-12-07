import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Alert, Linking } from "react-native";

import { MAX_LISTING_IMAGES } from "../lib/sellListings";

// three camera permission states
export type CameraPermission = "unknown" | "granted" | "denied";

// holds the selected photos and handles the camera permission flow
// the first photo in the list is always the cover photo
export function useListingPhotos(initialPhotos: string[] = []) {

  // Start with existing photos when editing a listing.
const [photos, setPhotos] = useState<string[]>(initialPhotos);

  // turn expo permission response into the three states
  const [permissionResponse, requestPermission] = ImagePicker.useCameraPermissions();

  let cameraPermission: CameraPermission;

  if (!permissionResponse || permissionResponse.status === "undetermined") {

    cameraPermission = "unknown";
  } else if (permissionResponse.granted) {
  // the user said yes
    cameraPermission = "granted";  
  } else {
  // the user said no
    cameraPermission = "denied";
  }

  const remaining = MAX_LISTING_IMAGES - photos.length;
  const isFull = remaining <= 0;

  // add new photos to the end
  // don't go over the max number of photos allowed
  const addPhotos = (uris: string[]) => {
    setPhotos((current) => [...current, ...uris].slice(0, MAX_LISTING_IMAGES));
  };

  // "Upload Photo": pick from the gallery. No permission is needed for this.
  const pickPhotoFromLibrary = async () => {
    if (isFull) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.7, // smaller files at %70 quality
    });

    if (!result.canceled) {
      addPhotos(result.assets.map((asset) => asset.uri));
    }
  };

  // opens the camera. 
  // only called once permission is granted
  const openCamera = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });

    if (!result.canceled) {
      addPhotos([result.assets[0].uri]);
    }
  };

  // takes a photo
  // if permission is unknown, it will show the system prompt
  // if permission is denied, it will show an alert with options
  const takePhoto = async () => {
    if (isFull) return;

    // permission is granted, open the camera
    if (cameraPermission === "granted") {
      await openCamera();
      return;
    }

    // permission is unknown, show the system prompt
    if (cameraPermission === "unknown") {
      const response = await requestPermission();

      // if the user granted permission, open the camera
      if (response.granted) {
        await openCamera();
      }
      return;
    }

    // permission is denied, show an alert with options
    Alert.alert(
      "Camera access needed",
      "TradeWay needs camera access to take photos of your item.",
      [
        { text: "Continue without camera", style: "cancel" },
        { text: "Open Settings", onPress: () => Linking.openSettings() },
      ],
    );
  };

  // remove one photo 
  // ff the cover is removed, the next photo becomes the cover.
  const removePhoto = (uri: string) => {
    setPhotos((current) => current.filter((photo) => photo !== uri));
  };

  // move a photo to the front so it becomes the cover
  const makeCover = (uri: string) => {
    setPhotos((current) => [uri, ...current.filter((photo) => photo !== uri)]);
  };

  // sets the photos list to an empty list after the listing is saved
  const clearPhotos = () => setPhotos([]);

  return {
    photos,
    cameraPermission,
    isFull,
    pickPhotoFromLibrary,
    takePhoto,
    removePhoto,
    makeCover,
    clearPhotos,
  };
}
