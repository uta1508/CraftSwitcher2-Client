import packageJson from '../package.json';

// ----------------------------------------------------------------------

export type ConfigValue = {
  appName: string;
  appVersion: string;
};

// ----------------------------------------------------------------------

export const BACKEND_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_BACKEND_URL || '/api').replace(/\/+$/, '');

export const CONFIG: ConfigValue = {
  appName: 'CraftSwitcher2',
  appVersion: packageJson.version,
};
