import type { AvatarConfig } from "./types";
import { HAIR_COLORS } from "./shopCatalog";
export function defaultLook(i = 0): AvatarConfig {
  return { base: "kid", skin: i % 3, hairColor: HAIR_COLORS[i % 3], hair: i % 2 ? "hair_long" : "hair_short", top: i === 2 ? "top_basic" : i ? "top_baju_kurung" : "top_hoodie", bottom: i % 2 ? "bottom_skirt_school" : "bottom_pants", shoes: "shoes_sneakers", hat: null, glasses: i === 0 ? "glasses_round" : null, accessory: null, costume: null };
}
