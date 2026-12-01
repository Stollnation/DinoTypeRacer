// Fittings use the same 512-pixel side-view frame as the race sprites.
// The seat follows the back. The girth ends at the belly, clear of the moving legs.
export const MOUNT_FITS = {
  fernflash: { seatX: 294, seatY: 258, bellyX: 287, bellyY: 298, pitch: -0.05 },
  mossback:  { seatX: 249, seatY: 236, bellyX: 241, bellyY: 318, pitch: -0.07 },
  cinderjaw: { seatX: 278, seatY: 211, bellyX: 270, bellyY: 294, pitch: -0.11 },
  pebbleclub: { seatX: 278, seatY: 239, bellyX: 268, bellyY: 331, pitch: -0.04 },
  dawncrest: { seatX: 281, seatY: 223, bellyX: 270, bellyY: 300, pitch: -0.09 },
  reedrunner: { seatX: 305, seatY: 240, bellyX: 297, bellyY: 280, pitch: -0.06 },
  sailfin:   { seatX: 352, seatY: 241, bellyX: 336, bellyY: 300, pitch: -0.05 },
  sunplate:  { seatX: 348, seatY: 243, bellyX: 338, bellyY: 314, pitch: 0.08 },
  frostdome: { seatX: 289, seatY: 225, bellyX: 277, bellyY: 293, pitch: -0.12 },
  starneck:  { seatX: 291, seatY: 240, bellyX: 280, bellyY: 318, pitch: -0.05 },
};

export const RIDERS = [
  { id: "scout", name: "Trail Scout", hipX: 0.24, hipY: 0.64 },
  { id: "ranger", name: "Forest Ranger", hipX: 0.24, hipY: 0.64 },
  { id: "courier", name: "Ridge Courier", hipX: 0.34, hipY: 0.64 },
];

const artDirectory = "assets/characters/expedition/";
const artCache = new Map();
const previews = new WeakMap();

function art(name) {
  if (!artCache.has(name)) {
    const image = new Image();
    const ready = new Promise(resolve => {
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
    });
    artCache.set(name, { image, ready });
    image.src = artDirectory + name + ".webp";
  }
  return artCache.get(name);
}

function drawGirth(ctx, fit) {
  const dx = fit.bellyX - fit.seatX;
  const dy = fit.bellyY - fit.seatY;
  ctx.beginPath();
  ctx.moveTo(2, 9);
  ctx.bezierCurveTo(3, dy * 0.4, dx - 5, dy * 0.85, dx, dy - 1);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#422b22";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = "#ad7040";
  ctx.stroke();
  ctx.save();
  ctx.translate(dx * 0.45, dy * 0.5);
  ctx.rotate(Math.atan2(-dx, dy));
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = "#473221";
  ctx.fillStyle = "#eed197";
  ctx.fillRect(-5.5, -4, 11, 8);
  ctx.strokeRect(-5.5, -4, 11, 8);
  ctx.fillStyle = "#67432c";
  ctx.fillRect(-3.4, -1.8, 6.8, 3.6);
  ctx.restore();
}

// The base dinosaur has already been drawn into this exact rectangle. Keep this
// call inside the same drawing transform (including any race wobble or rotation).
export function drawMountTack(ctx, mountId, riderId, x, y, width, height) {
  if (!Object.hasOwn(MOUNT_FITS, mountId)) return;
  const fit = MOUNT_FITS[mountId];
  const rider = RIDERS.find(option => option.id === riderId);
  if (!rider && riderId !== "saddle") return;
  const saddle = art("saddle").image;
  const person = rider ? art("rider-" + rider.id).image : null;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 512, height / 512);
  ctx.translate(fit.seatX, fit.seatY);
  drawGirth(ctx, fit);
  ctx.rotate(fit.pitch);
  if (saddle.complete && saddle.naturalWidth) {
    const seatWidth = 64;
    ctx.drawImage(saddle, -seatWidth / 2, -12, seatWidth, seatWidth * saddle.naturalHeight / saddle.naturalWidth);
  }
  if (person?.complete && person.naturalWidth) {
    const personHeight = 126;
    const personWidth = personHeight * person.naturalWidth / person.naturalHeight;
    ctx.drawImage(person, -personWidth * rider.hipX, -6 - personHeight * rider.hipY, personWidth, personHeight);
  }
  ctx.restore();
}

export async function renderMountPreview(canvas, mountId, riderId) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  const request = {};
  previews.set(canvas, request);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!Object.hasOwn(MOUNT_FITS, mountId)) return false;
  const layers = [art(mountId + "-race").ready];
  const rider = RIDERS.find(option => option.id === riderId);
  if (rider || riderId === "saddle") layers.push(art("saddle").ready);
  if (rider) layers.push(art("rider-" + rider.id).ready);
  const images = await Promise.all(layers);
  const [mount] = images;
  if (!mount || previews.get(canvas) !== request) return false;
  const scale = Math.min(canvas.width / 448, canvas.height / 278);
  const x = canvas.width / 2 - 256 * scale;
  const y = canvas.height / 2 - 244 * scale;
  ctx.drawImage(mount, x, y, 512 * scale, 512 * scale);
  drawMountTack(ctx, mountId, riderId, x, y, 512 * scale, 512 * scale);
  return images.every(Boolean);
}

