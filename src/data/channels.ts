import type { SpectralChannel } from '../types';

/**
 * Typical peak wavelength and FWHM of the AS7343 filtered channels.
 * Source: ams OSRAM AS7343 datasheet DS001046 v6-00, optical characteristics.
 * The remaining two of the 14 channels, Clear and Flicker, are not wavelength bands
 * and are deliberately kept out of every spectral graph.
 *
 * Colours are display approximations. NIR is invisible, so it is drawn in neutral grey.
 */
export const CHANNELS: SpectralChannel[] = [
  { id: 'F1', peak: 405, fwhm: 30, color: '#8b4dff' },
  { id: 'F2', peak: 425, fwhm: 22, color: '#6b52ff' },
  { id: 'FZ', peak: 450, fwhm: 55, color: '#3f6bff' },
  { id: 'F3', peak: 475, fwhm: 30, color: '#1fa2ff' },
  { id: 'F4', peak: 515, fwhm: 40, color: '#2fd68a' },
  { id: 'F5', peak: 550, fwhm: 35, color: '#8fdc3c' },
  { id: 'FY', peak: 555, fwhm: 100, color: '#b9dc32' },
  { id: 'FXL', peak: 600, fwhm: 80, color: '#ffb02e' },
  { id: 'F6', peak: 640, fwhm: 50, color: '#ff6a3d' },
  { id: 'F7', peak: 690, fwhm: 55, color: '#f03a3a' },
  { id: 'F8', peak: 745, fwhm: 60, color: '#b32636' },
  { id: 'NIR', peak: 855, fwhm: 54, color: '#7d8699' },
];

/** The AS7343 converts with 16-bit ADCs, so a reading can never exceed this count. */
export const ADC_MAX = 65535;

/** Default I2C address of the AS7343. */
export const I2C_ADDRESS = '0x39';

/** Generic RGB colour sensor used only for the comparison in stage 03. Illustrative shapes. */
export const RGB_CHANNELS: SpectralChannel[] = [
  { id: 'Blue', peak: 460, fwhm: 85, color: '#3f6bff' },
  { id: 'Green', peak: 540, fwhm: 100, color: '#3fd672' },
  { id: 'Red', peak: 615, fwhm: 95, color: '#ff5a43' },
];

export const gaussian = (nm: number, c: SpectralChannel) => {
  const sigma = c.fwhm / 2.3548;
  return Math.exp(-((nm - c.peak) ** 2) / (2 * sigma ** 2));
};
