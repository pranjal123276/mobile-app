import { Platform } from 'react-native';

/**
 * Default backend API URL based on platform.
 * - Android Emulator maps host localhost to 10.0.2.2
 * - iOS Simulator & Web can use localhost
 * - Physical Device: update this to your PC's Wi-Fi IP (e.g. http://192.168.1.5:5000/api)
 *   OR tap the Server Settings icon on the Login screen to configure it dynamically!
 */
export const getDefaultApiUrl = () => {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
};

export const STORAGE_KEYS = {
  TOKEN: '@workpulse_auth_token',
  USER: '@workpulse_auth_user',
  API_URL: '@workpulse_api_url',
};

export const APP_INFO = {
  name: 'WorkPulse',
  subtitle: 'Enterprise HRMS',
  version: '1.0.0',
};
