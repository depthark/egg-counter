/** iOS picks a launch image only on an exact match of CSS size, density and orientation. */
const phones = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3],
  [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [420, 912, 3], [440, 956, 3],
] as const;
const tablets = [
  [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [820, 1180, 2], [834, 1112, 2],
  [834, 1194, 2], [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2],
] as const;

function screen(width: number, height: number, ratio: number, orientation: 'portrait' | 'landscape') {
  const [w, h] = orientation === 'portrait' ? [width, height] : [height, width];
  return {
    file: `splash/${w * ratio}x${h * ratio}.png`,
    pixelWidth: w * ratio,
    pixelHeight: h * ratio,
    // device-width/height do not swap on rotation in iOS.
    media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${orientation})`,
  };
}

export const splashScreens = [
  ...phones.map(([w, h, r]) => screen(w, h, r, 'portrait')),
  ...tablets.flatMap(([w, h, r]) => [screen(w, h, r, 'portrait'), screen(w, h, r, 'landscape')]),
];
