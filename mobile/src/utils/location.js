import * as Location from 'expo-location';
import { Platform } from 'react-native';

/**
 * Safely captures current GPS coordinates and optional reverse-geocoded address.
 * Never throws or blocks attendance marking if permission is denied or unavailable.
 */
export const captureCurrentLocation = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        latitude: null,
        longitude: null,
        address: 'Location permission not granted',
        permissionGranted: false,
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = position.coords;
    let address = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    // Reverse geocoding is not always supported on web
    if (Platform.OS !== 'web') {
      try {
        const placemarks = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (placemarks && placemarks.length > 0) {
          const p = placemarks[0];
          const parts = [p.name, p.street, p.city || p.subregion, p.region]
            .filter(Boolean)
            .slice(0, 3);
          if (parts.length > 0) address = parts.join(', ');
        }
      } catch {
        // Fallback to coordinate string
      }
    }

    return {
      latitude,
      longitude,
      address,
      permissionGranted: true,
    };
  } catch {
    return {
      latitude: null,
      longitude: null,
      address: '',
      permissionGranted: false,
    };
  }
};
