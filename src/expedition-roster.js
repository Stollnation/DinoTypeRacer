export const REWARDS = [
  { id: "fernflash", name: "Fernflash", species: "Velociraptor", skill: "Fern sprint", cue: "Finish five consecutive clean words for three extra strides." },
  { id: "mossback", name: "Mossback", species: "Triceratops", skill: "Frill shield", cue: "Your frill absorbs the first stumble on the track." },
  { id: "cinderjaw", name: "Cinderjaw", species: "Tyrannosaurus", skill: "Summit surge", cue: "Finish the marked long word cleanly for three extra strides." },
  { id: "pebbleclub", name: "Pebbleclub", species: "Ankylosaurus", skill: "Club rebound", cue: "Backspace and correct a misspelling to clear the stumble and gain two strides." },
  { id: "dawncrest", name: "Dawncrest", species: "Parasaurolophus", skill: "Dawn call", cue: "Finish a clean word in the first eight seconds to gain three strides." },
  { id: "reedrunner", name: "Reedrunner", species: "Gallimimus", skill: "Reed steps", cue: "Each of your first three clean words of four letters or fewer earns an extra stride." },
  { id: "sailfin", name: "Sailfin", species: "Spinosaurus", skill: "River wake", cue: "Finish a clean word in the second half of the race to gain four strides." },
  { id: "sunplate", name: "Sunplate", species: "Stegosaurus", skill: "Solar reserve", cue: "Use your Adrenaline Boost after a misspelling to recover and gain three extra strides." },
  { id: "frostdome", name: "Frostdome", species: "Pachycephalosaurus", skill: "Glacier brake", cue: "Type 20 correct characters to slow your rivals by a quarter for eight seconds." },
  { id: "starneck", name: "Starneck", species: "Apatosaurus", skill: "Canopy reach", cue: "Finish a clean word at least two letters longer than the previous word. Gain one stride per letter, up to six." },
];

export const reward = id => REWARDS.find(dino => dino.id === id);
export const portrait = id => `assets/characters/expedition/${id}.webp`;

// Optional catches stay independent of the three original regional encounters.
export const FIELD_ENCOUNTERS = [
  { id: "pebbleclub", name: "Pebble Hollow", track: "prehistoric-canyon", unlockLevel: 1, region: 0,
    opening: ["a club taps the stone and a small rock rolls", "Pebbleclub rolls a loose stone down a wash.", "Pebbleclub pivots beside the scree, balancing its heavy club above the gravel."] },
  { id: "dawncrest", name: "Amber Glade", track: "amber-redwoods", unlockLevel: 2, region: 0,
    opening: ["a red crest shines in the dawn sun", "A clear call echoes between the redwoods as Dawncrest steps into view.", "A resonant call from Dawncrest carries through the redwood grove at sunrise."] },
  { id: "reedrunner", name: "Reed Flats", track: "prehistoric-wetlands", unlockLevel: 4, region: 0,
    opening: ["two feet skip past tall reeds and wet logs", "Reedrunner slips through the reeds on long, quick legs.", "Three narrow prints lead past a bent reed; Reedrunner is already rounding the bank."] },
  { id: "sailfin", name: "Opal Inlet", track: "opal-tidepools", unlockLevel: 6, region: 1,
    opening: ["a tall blue sail cuts a line in the pool", "The tide turns and Sailfin glides past the lagoon.", "A ripple crosses the opal pool; the tips of Sailfin's spines glint above the surface."] },
  { id: "sunplate", name: "Redwood Clearing", track: "amber-redwoods", unlockLevel: 8, region: 1,
    opening: ["sun hits the plates on a big green back", "Amber plates catch the sunlight as Sunplate crosses a mossy log.", "Sunplate pauses in the clearing, turning its amber plates toward a sliver of sunlight."] },
  { id: "frostdome", name: "Thunderhead Ledge", track: "thunderhead-falls", unlockLevel: 11, region: 2,
    opening: ["a pale dome shines as the cold falls roar", "Frostdome leaves a wet print on the ledge below the falls.", "Spray drifts across the basalt ledge, beading on Frostdome's pale, rounded skull."] },
  { id: "starneck", name: "Starlit Grove", track: "glowcap-caverns", unlockLevel: 13, region: 2,
    opening: ["a long neck lifts a leaf up to the stars", "Starneck stretches above the glowing caps to reach a hanging fern.", "Starneck reaches across a luminous grotto, plucking the highest fronds at its rim."] },
];

export const fieldEncounter = id => FIELD_ENCOUNTERS.find(encounter => encounter.id === id);
export const fieldUnlocked = (s, encounter) => Boolean(encounter && (
  s.level >= encounter.unlockLevel || s.completions.length || s.owned.includes(encounter.id)
));
