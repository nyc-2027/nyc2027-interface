export type AvatarView = { zoom: number; rotation: number; x: number; y: number };
export const initialAvatarView: AvatarView = { zoom: 1, rotation: 0, x: 0, y: .08 };

// Positions use fractions of the square output, so preview and export share a crop.
export function avatarGeometry(width: number, height: number, view: AvatarView) {
  const rotation = ((Math.round(view.rotation / 90) * 90) % 360 + 360) % 360;
  const sideways = rotation === 90 || rotation === 270;
  const rotatedWidth = sideways ? height : width;
  const rotatedHeight = sideways ? width : height;
  const zoom = Math.max(.5, Math.min(4, view.zoom));
  const scale = Math.max(1 / rotatedWidth, 1 / rotatedHeight) * zoom;
  const maxX = Math.abs(rotatedWidth * scale - 1) / 2;
  // Leave room to move a portrait's head below the opaque upper frame.
  // Uncovered space uses the same background in preview and PNG export.
  const maxY = Math.abs(rotatedHeight * scale - 1) / 2 + .25;
  return {
    width: width * scale, height: height * scale,
    view: { zoom, rotation, x: Math.max(-maxX, Math.min(maxX, view.x)), y: Math.max(-maxY, Math.min(maxY, view.y)) },
  };
}

export function drawAvatar(
  context: CanvasRenderingContext2D, size: number,
  photo: HTMLImageElement | null, frame: HTMLImageElement | null, view: AvatarView,
) {
  context.clearRect(0, 0, size, size);
  context.fillStyle = '#e8f2ff';
  context.fillRect(0, 0, size, size);
  if (photo) {
    const crop = avatarGeometry(photo.naturalWidth, photo.naturalHeight, view);
    context.save();
    context.translate(size * (.5 + crop.view.x), size * (.5 + crop.view.y));
    context.rotate(crop.view.rotation * Math.PI / 180);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(photo, -crop.width * size / 2, -crop.height * size / 2, crop.width * size, crop.height * size);
    context.restore();
  } else {
    context.fillStyle = '#b5cbe7';
    context.beginPath(); context.arc(size * .5, size * .35, size * .12, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(size * .5, size * .67, size * .25, size * .2, 0, 0, Math.PI * 2); context.fill();
  }
  if (frame) context.drawImage(frame, 0, 0, size, size);
}
