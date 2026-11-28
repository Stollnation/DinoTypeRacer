const publicGame = "https://dinotyperacer.jonstoll.com/";

export function mobileGameLink(hash) {
  return hash === "#challenge" ? publicGame + "#challenge" : publicGame;
}

export function mobileEmailDraft(address, hash) {
  const recipient = encodeURIComponent(address.trim()).replace(/%40/g, "@");
  const body = `Ready to race? Open Dino Type Racer on a computer with a keyboard:\n\n${mobileGameLink(hash)}`;
  return `mailto:${recipient}?subject=Dino%20Type%20Racer&body=${encodeURIComponent(body)}`;
}
