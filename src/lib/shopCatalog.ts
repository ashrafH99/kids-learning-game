import type { ShopItem } from "./types";

type Def = [id: string, ms: string, en: string, category: ShopItem["category"], slot: ShopItem["slot"], price: number,
  rarity: ShopItem["rarity"], art: string, color: string, extra?: Partial<ShopItem>];

const defs: Def[] = [
  // Starter (free) items
  ["hair_short", "Rambut Pendek", "Short Hair", "hair", "hair", 0, "common", "short", "", { starter: true }],
  ["hair_long", "Rambut Panjang", "Long Hair", "hair", "hair", 0, "common", "long", "", { starter: true }],
  ["hair_tudung", "Tudung", "Tudung", "hair", "hair", 0, "common", "tudung", "#ec4899", { starter: true }],
  ["top_basic", "Baju Sekolah", "School Shirt", "tops", "top", 0, "common", "tee", "#ffffff", { starter: true }],
  ["bottom_pants", "Seluar Biru", "Blue Pants", "bottoms", "bottom", 0, "common", "pants", "#1e3a8a", { starter: true }],
  ["bottom_skirt_school", "Skirt Sekolah", "School Skirt", "bottoms", "bottom", 0, "common", "skirt", "#1e3a8a", { starter: true }],
  ["shoes_basic", "Kasut Sekolah", "School Shoes", "shoes", "shoes", 0, "common", "basic", "#f8fafc", { starter: true }],

  // Tops
  ["top_tee_red", "Baju-T Merah", "Basic T-shirt", "tops", "top", 100, "common", "tee", "#ef4444"],
  ["top_stripe", "Baju Belang", "Striped Tee", "tops", "top", 120, "common", "stripe", "#22c55e"],
  ["top_jersey", "Jersi Bola", "Football Jersey", "tops", "top", 220, "rare", "jersey", "#facc15"],
  ["top_hoodie", "Hoodie Ungu", "Purple Hoodie", "tops", "top", 300, "rare", "hoodie", "#8b5cf6"],
  ["top_baju_melayu", "Baju Melayu", "Baju Melayu", "tops", "top", 250, "rare", "bajumelayu", "#0ea5e9"],
  ["top_baju_kurung", "Baju Kurung", "Baju Kurung", "tops", "top", 250, "rare", "bajukurung", "#f472b6"],
  // Bottoms
  ["bottom_shorts", "Seluar Pendek", "Shorts", "bottoms", "bottom", 100, "common", "shorts", "#f97316"],
  ["bottom_jeans", "Jeans", "Jeans", "bottoms", "bottom", 150, "common", "pants", "#2563eb"],
  ["bottom_skirt_pink", "Skirt Merah Jambu", "Pink Skirt", "bottoms", "bottom", 120, "common", "skirt", "#ec4899"],
  ["bottom_sampin", "Kain Samping Songket", "Songket Sampin", "bottoms", "bottom", 200, "rare", "sampin", "#b45309"],
  // Shoes
  ["shoes_sandals", "Selipar", "Sandals", "shoes", "shoes", 120, "common", "sandals", "#16a34a"],
  ["shoes_sneakers", "Kasut Sukan", "Sneakers", "shoes", "shoes", 250, "rare", "sneakers", "#ef4444"],
  ["shoes_boots", "But Pengembara", "Explorer Boots", "shoes", "shoes", 220, "rare", "boots", "#78350f"],
  ["shoes_rainbow", "Kasut Pelangi", "Rainbow Shoes", "shoes", "shoes", 400, "epic", "rainbow", "#a855f7"],
  // Hair
  ["hair_ponytail", "Ekor Kuda", "Ponytail", "hair", "hair", 150, "common", "ponytail", ""],
  ["hair_curly", "Rambut Kerinting", "Curly Hair", "hair", "hair", 200, "rare", "curly", ""],
  ["hair_bun", "Sanggul Comel", "Cute Bun", "hair", "hair", 200, "rare", "bun", ""],
  ["hair_spiky", "Rambut Pacak Hero", "Special Spiky Hair", "hair", "hair", 350, "epic", "spiky", ""],
  ["hair_tudung_purple", "Tudung Ungu", "Purple Tudung", "hair", "hair", 150, "common", "tudung", "#7c3aed"],
  // Hats
  ["hat_cap", "Topi", "Cap", "hats", "hat", 150, "common", "cap", "#ef4444"],
  ["hat_songkok", "Songkok", "Songkok", "hats", "hat", 150, "common", "songkok", "#111827"],
  ["hat_beanie", "Topi Bulu", "Beanie", "hats", "hat", 180, "common", "beanie", "#14b8a6"],
  ["hat_party", "Topi Parti", "Party Hat", "hats", "hat", 200, "rare", "party", "#f59e0b"],
  // Glasses
  ["glasses_round", "Cermin Mata Bulat", "Round Glasses", "glasses", "glasses", 150, "common", "round", "#111827"],
  ["glasses_sun", "Cermin Mata Hitam", "Sunglasses", "glasses", "glasses", 200, "rare", "sun", "#111827"],
  ["glasses_star", "Cermin Mata Bintang", "Star Glasses", "glasses", "glasses", 300, "epic", "star", "#f59e0b"],
  ["glasses_goggles", "Gogal Saintis", "Lab Goggles", "glasses", "glasses", 250, "rare", "goggles", "#06b6d4"],
  // Accessories
  ["acc_scarf", "Skarf", "Scarf", "accessories", "accessory", 150, "common", "scarf", "#dc2626"],
  ["acc_backpack", "Beg Sekolah", "Backpack", "accessories", "accessory", 200, "common", "backpack", "#2563eb"],
  ["acc_balloon", "Belon", "Balloon", "accessories", "accessory", 180, "common", "balloon", "#f43f5e"],
  ["acc_cape", "Jubah Hero", "Hero Cape", "accessories", "accessory", 400, "epic", "cape", "#dc2626"],
  ["acc_pet_cat", "Kucing Peliharaan", "Pet Cat", "accessories", "accessory", 500, "epic", "petcat", "#fb923c"],
  // Costumes
  ["costume_super", "Kostum Adiwira", "Superhero Costume", "costumes", "costume", 700, "epic", "superhero", "#2563eb"],
  ["costume_astronaut", "Kostum Angkasawan", "Astronaut Suit", "costumes", "costume", 800, "epic", "astronaut", "#e5e7eb"],
  ["costume_knight", "Perisai Pahlawan", "Knight Armour", "costumes", "costume", 900, "epic", "knight", "#94a3b8"],
  // Limited edition
  ["limited_merdeka", "Baju Merdeka", "Merdeka Outfit", "limited", "costume", 500, "rare", "merdeka", "#dc2626"],
  ["limited_crown", "Mahkota Bintang", "Star Crown", "limited", "hat", 600, "epic", "crown", "#facc15"],
  // Legendary
  ["legend_dragon", "Kostum Naga Legenda", "Legendary Dragon Costume", "legendary", "costume", 1000, "legendary", "dragon", "#16a34a"],
  ["legend_wings", "Sayap Pelangi", "Rainbow Wings", "legendary", "accessory", 1000, "legendary", "wings", "#a855f7"],
  ["legend_aura", "Aura Emas", "Golden Aura", "legendary", "accessory", 1200, "legendary", "aura", "#facc15"],
  // Achievement rewards (cannot be bought)
  ["reward_math_wizard", "Topi Ahli Sihir Matematik", "Math Wizard Hat", "hats", "hat", 0, "legendary", "wizard", "#6d28d9", { unlockAchievement: "math_100" }],
  ["reward_science_costume", "Kostum Penjelajah Sains", "Science Explorer Costume", "costumes", "costume", 0, "legendary", "scientist", "#f8fafc", { unlockAchievement: "science_perfect" }],
  ["reward_streak_medal", "Pingat Api 7 Hari", "7-Day Flame Medal", "accessories", "accessory", 0, "epic", "medal", "#f97316", { unlockAchievement: "streak_7" }],
  ["reward_reading_crown", "Mahkota Wira Membaca", "Reading Hero Crown", "hats", "hat", 0, "epic", "crown", "#f97316", { unlockAchievement: "reading_hero" }],
];

export const SHOP_ITEMS: ShopItem[] = defs.map(([id, ms, en, category, slot, price, rarity, art, color, extra]) => ({
  id, name: { ms, en }, category, slot, price, rarity, art, color, available: true, ...(extra || {}),
}));

export const CATEGORIES: { id: ShopItem["category"]; ms: string; en: string; icon: string }[] = [
  { id: "tops", ms: "Baju", en: "Shirts & Tops", icon: "👕" },
  { id: "bottoms", ms: "Seluar & Skirt", en: "Pants & Skirts", icon: "👖" },
  { id: "shoes", ms: "Kasut", en: "Shoes", icon: "👟" },
  { id: "hair", ms: "Gaya Rambut", en: "Hairstyles", icon: "💇" },
  { id: "hats", ms: "Topi", en: "Hats & Caps", icon: "🧢" },
  { id: "glasses", ms: "Cermin Mata", en: "Glasses", icon: "👓" },
  { id: "accessories", ms: "Aksesori", en: "Accessories", icon: "🎒" },
  { id: "costumes", ms: "Kostum Istimewa", en: "Special Costumes", icon: "🦸" },
  { id: "limited", ms: "Edisi Terhad", en: "Limited Edition", icon: "⭐" },
  { id: "legendary", ms: "Koleksi Legenda", en: "Legendary", icon: "🐉" },
];

export const HAIR_COLORS = ["#1f1308", "#4a2c17", "#8b5a2b", "#d4a056", "#c2410c", "#7c3aed", "#2563eb", "#db2777"];
export const SKIN_TONES = ["#fde0c5", "#f5c9a0", "#e0a878", "#c68654", "#9a5f37", "#6b3f22"];
export const BASES = [
  { id: "kid", ms: "Budak", en: "Kid", icon: "🧒" },
  { id: "cat", ms: "Kucing", en: "Cat", icon: "🐱" },
  { id: "bunny", ms: "Arnab", en: "Bunny", icon: "🐰" },
  { id: "robot", ms: "Robot", en: "Robot", icon: "🤖" },
];
