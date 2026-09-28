/**
 * Static, versioned study corpus. Every participant sees identical data.
 * All products, prices, ratings and reviews are fictional sample data.
 */
import type { CategoryId, ImageKey, Product, StockStatus, StudyTaskTarget } from "./catalog.types";

export const CATALOG_VERSION = "1.0.0";
export const SAMPLE_DATA = true as const;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

type Row = [
  name: string, category: CategoryId, subcategory: string, price: number, colorway: string,
  rating: number, reviewCount: number, stock: StockStatus, badges: string[], keywords: string[],
  shortDescription: string, specs: Record<string, string>, imageKey: ImageKey, isNew?: boolean,
];

const rows: Row[] = [
  // --- Original 8 (unchanged values) ---
  ["Aero ANC Headphones", "audio", "over-ear", 249, "Midnight Black", 4.9, 124, "in_stock", ["Top Rated"], ["headphones", "noise cancelling", "anc", "bluetooth", "wireless", "over-ear"], "Adaptive noise cancelling over-ears with 40-hour battery and spatial audio.", { Battery: "40 h", Driver: "40 mm", Weight: "254 g", Connectivity: "Bluetooth 5.3" }, "headphones"],
  ["Chrono One Smartwatch", "wearables", "smartwatch", 399, "Obsidian Titanium", 4.8, 89, "low_stock", ["New"], ["watch", "smartwatch", "ecg", "titanium"], "Titanium smartwatch with always-on display, ECG, and seven-day battery.", { Case: "44 mm titanium", Battery: "7 days", Water: "10 ATM", Sensors: "ECG, SpO2" }, "watch", true],
  ["Pulse Portable Speaker", "audio", "speaker", 129, "Graphite", 4.7, 215, "in_stock", ["Best Seller"], ["speaker", "bluetooth", "wireless", "waterproof", "portable"], "360° sound in a rugged, waterproof body built for anywhere.", { Battery: "18 h", Rating: "IP67", Output: "20 W", Weight: "540 g" }, "speaker"],
  ["Nova True Wireless Earbuds", "audio", "earbuds", 179, "Stealth Black", 4.6, 156, "limited", ["Limited"], ["earbuds", "earphones", "wireless", "bluetooth", "anc"], "Compact earbuds with hybrid ANC and a wireless charging case.", { Battery: "8 h + 24 h case", ANC: "Hybrid", Rating: "IPX4", Codec: "AAC, LDAC" }, "earbuds", true],
  ["Elevate Laptop Stand", "workspace", "laptop stand", 89, "Matte Aluminum", 4.8, 342, "in_stock", ["Ergonomic"], ["laptop stand", "stand", "riser", "ergonomic", "aluminium"], "Height-adjustable aluminium stand that lifts your screen to eye level.", { Material: "Aluminium", Fits: "11–17 in", Heights: "6 levels", Weight: "1.1 kg" }, "laptopstand"],
  ["Orbit Wireless Charger", "accessories", "charger", 49, "LED Ring", 4.5, 98, "in_stock", ["Under $50"], ["wireless charger", "charging pad", "qi", "charger", "charging"], "15 W fast wireless pad with a soft ambient LED ring.", { Output: "15 W", Input: "USB-C", Diameter: "95 mm", Standard: "Qi2" }, "charger"],
  ["Transit Tech Pouch", "accessories", "pouch", 65, "Geometric Leather", 4.7, 76, "ships_free", ["Essentials"], ["pouch", "organiser", "organizer", "case", "leather"], "Structured leather organiser for cables, chargers, and small gear.", { Material: "Full-grain leather", Pockets: "8", Size: "24 × 16 cm", Closure: "YKK zip" }, "pouch"],
  ["Flux Mechanical Keyboard", "workspace", "keyboard", 199, "Compact 75%", 4.9, 201, "in_stock", ["Gamer Pick"], ["keyboard", "mechanical", "wireless", "hot-swap"], "Hot-swappable 75% keyboard with gasket mount and tri-mode wireless.", { Layout: "75%", Switches: "Hot-swap linear", Battery: "4000 mAh", Modes: "USB-C, 2.4G, BT" }, "keyboard", true],

  // --- Audio ---
  ["Aero Lite Headphones", "audio", "over-ear", 149, "Fog Grey", 4.6, 88, "in_stock", [], ["headphones", "wireless", "bluetooth", "over-ear"], "Lightweight wireless over-ears with 30-hour battery.", { Battery: "30 h", Driver: "38 mm", Weight: "210 g" }, "headphones"],
  ["Studio Monitor Headphones", "audio", "over-ear", 329, "Carbon", 4.7, 64, "in_stock", ["Pro"], ["headphones", "studio", "wired", "monitor"], "Open-back reference headphones for mixing and critical listening.", { Impedance: "80 Ω", Driver: "45 mm", Cable: "Detachable 3 m" }, "headphones"],
  ["Drift Bluetooth Headphones", "audio", "on-ear", 89, "Sand", 4.4, 141, "in_stock", [], ["headphones", "bluetooth", "wireless", "on-ear"], "Foldable on-ear Bluetooth headphones for everyday listening.", { Battery: "35 h", Weight: "180 g", Connectivity: "Bluetooth 5.2" }, "headphones"],
  ["Halo Kids Headphones", "audio", "on-ear", 39, "Mint", 4.3, 52, "in_stock", ["Under $50"], ["headphones", "kids", "volume limited"], "Volume-limited headphones sized for kids.", { Limit: "85 dB", Weight: "140 g" }, "headphones"],
  ["Nova Lite Earbuds", "audio", "earbuds", 59, "Chalk White", 4.3, 203, "in_stock", [], ["earbuds", "earphones", "wireless", "bluetooth"], "Everyday wireless earbuds with a pocketable case.", { Battery: "6 h + 18 h case", Rating: "IPX4" }, "earbuds"],
  ["Nova Pro Earbuds", "audio", "earbuds", 249, "Graphite", 4.8, 97, "in_stock", ["Premium"], ["earbuds", "earphones", "wireless", "anc", "lossless"], "Flagship earbuds with adaptive ANC and lossless audio.", { Battery: "10 h + 30 h case", ANC: "Adaptive", Codec: "LDAC" }, "earbuds", true],
  ["Sprint Sport Earphones", "audio", "earbuds", 79, "Volt Green", 4.4, 118, "in_stock", [], ["earphones", "earbuds", "sport", "wireless", "bluetooth"], "Secure-fit sport earphones with ear hooks and sweat resistance.", { Battery: "9 h", Rating: "IP55" }, "earbuds"],
  ["Bud Mini Wireless Earbuds", "audio", "earbuds", 29, "Black", 4.1, 311, "in_stock", ["Under $50"], ["earbuds", "earphones", "wireless", "bluetooth", "budget"], "Tiny budget earbuds for calls and podcasts.", { Battery: "5 h + 15 h case" }, "earbuds"],
  ["Pulse Mini Speaker", "audio", "speaker", 59, "Coral", 4.4, 176, "in_stock", [], ["speaker", "bluetooth", "wireless", "portable", "mini"], "Clip-on mini speaker with surprising bass.", { Battery: "12 h", Rating: "IP67", Output: "5 W" }, "speaker"],
  ["Pulse Max Speaker", "audio", "speaker", 299, "Graphite", 4.6, 58, "in_stock", [], ["speaker", "party", "bluetooth", "wireless"], "Party-size speaker with deep bass and light show.", { Battery: "24 h", Output: "80 W", Weight: "3.2 kg" }, "speaker"],
  ["Hearth Smart Speaker", "audio", "speaker", 179, "Linen", 4.5, 132, "in_stock", [], ["speaker", "smart speaker", "wifi", "voice"], "Wi-Fi smart speaker with multi-room audio.", { Connectivity: "Wi-Fi 6, BT", Output: "30 W" }, "speaker"],
  ["Signal USB DAC", "audio", "dac", 119, "Silver", 4.6, 44, "in_stock", [], ["dac", "amp", "usb", "hi-res"], "Pocket USB-C DAC for hi-res wired listening.", { Output: "3.5 mm + 4.4 mm", Resolution: "32-bit/384 kHz" }, "speaker"],
  ["Signal Pro DAC Amp", "audio", "dac", 499, "Black Anodised", 4.8, 21, "limited", ["Pro"], ["dac", "amp", "amplifier", "desktop", "hi-res"], "Desktop DAC and headphone amplifier for audiophiles.", { Output: "6.3 mm, XLR", Power: "1.5 W @ 32 Ω" }, "speaker", true],

  // --- Wearables ---
  ["Chrono Lite Smartwatch", "wearables", "smartwatch", 199, "Aluminium Silver", 4.4, 133, "in_stock", [], ["watch", "smartwatch", "fitness"], "Aluminium smartwatch with GPS and five-day battery.", { Case: "41 mm", Battery: "5 days" }, "watch"],
  ["Chrono Sport Watch", "wearables", "smartwatch", 279, "Volt Black", 4.6, 71, "in_stock", [], ["watch", "smartwatch", "sport", "gps"], "Rugged sport watch with dual-band GPS.", { Case: "46 mm", Battery: "14 days", Water: "10 ATM" }, "watch"],
  ["Chrono Kids Watch", "wearables", "smartwatch", 99, "Sky Blue", 4.0, 38, "in_stock", [], ["watch", "smartwatch", "kids"], "Kid-friendly watch with location sharing.", { Battery: "2 days" }, "watch"],
  ["Stride Fitness Band", "wearables", "fitness band", 49, "Black", 4.2, 264, "in_stock", ["Under $50"], ["fitness band", "tracker", "band", "steps"], "Slim fitness band for steps, sleep and heart rate.", { Battery: "10 days" }, "watch"],
  ["Stride Plus Fitness Band", "wearables", "fitness band", 89, "Rose", 4.5, 142, "in_stock", [], ["fitness band", "tracker", "band", "spo2"], "Fitness band with AMOLED display and SpO2.", { Battery: "14 days", Display: "AMOLED" }, "watch"],
  ["Loop Smart Ring", "wearables", "smart ring", 299, "Matte Black", 4.3, 49, "in_stock", [], ["ring", "smart ring", "sleep"], "Sleep and recovery tracking in a titanium-coated ring.", { Battery: "5 days", Sizes: "6–13" }, "watch"],
  ["Loop Titanium Smart Ring", "wearables", "smart ring", 449, "Brushed Titanium", 4.7, 27, "limited", ["Limited"], ["ring", "smart ring", "titanium"], "Solid titanium smart ring with temperature sensing.", { Battery: "7 days", Material: "Titanium" }, "watch", true],

  // --- Workspace ---
  ["Elevate Pro Laptop Stand", "workspace", "laptop stand", 139, "Space Grey", 4.7, 118, "in_stock", [], ["laptop stand", "stand", "riser", "ergonomic"], "Gas-spring laptop stand with 360° swivel.", { Material: "Aluminium", Fits: "11–17 in" }, "laptopstand"],
  ["Fold Travel Laptop Stand", "workspace", "laptop stand", 109, "Black", 4.5, 90, "in_stock", [], ["laptop stand", "stand", "travel", "foldable"], "Folds flat to slide into any laptop sleeve.", { Weight: "220 g", Heights: "5 levels" }, "laptopstand"],
  ["Reach Monitor Arm", "workspace", "monitor arm", 159, "Black", 4.6, 77, "in_stock", [], ["monitor arm", "mount", "desk"], "Single gas-spring monitor arm up to 32 in.", { Load: "2–9 kg", VESA: "75/100" }, "laptopstand"],
  ["Reach Dual Monitor Arm", "workspace", "monitor arm", 259, "Black", 4.5, 41, "in_stock", [], ["monitor arm", "dual", "mount", "desk"], "Dual monitor arm with cable management.", { Load: "2 × 9 kg", VESA: "75/100" }, "laptopstand"],
  ["Flux Lite Keyboard", "workspace", "keyboard", 99, "White", 4.5, 166, "in_stock", [], ["keyboard", "wireless", "bluetooth", "low profile"], "Low-profile wireless keyboard for multi-device work.", { Layout: "Full", Battery: "3 months" }, "keyboard"],
  ["Flux Pro Keyboard", "workspace", "keyboard", 329, "Aluminium", 4.8, 54, "in_stock", ["Pro"], ["keyboard", "mechanical", "aluminium", "wireless"], "CNC aluminium mechanical keyboard with knob.", { Layout: "65%", Switches: "Hot-swap tactile" }, "keyboard"],
  ["Glide Wireless Mouse", "workspace", "mouse", 59, "Graphite", 4.6, 230, "in_stock", [], ["mouse", "wireless", "bluetooth"], "Ergonomic wireless mouse with silent clicks.", { DPI: "4000", Battery: "70 days" }, "keyboard"],
  ["Glide Pro Mouse", "workspace", "mouse", 129, "Black", 4.7, 102, "in_stock", [], ["mouse", "wireless", "gaming", "ergonomic"], "Precision mouse with MagSpeed scroll.", { DPI: "8000", Battery: "70 days" }, "keyboard"],
  ["Glide Travel Mouse", "workspace", "mouse", 29, "Silver", 4.2, 188, "in_stock", ["Under $50"], ["mouse", "wireless", "travel", "bluetooth"], "Compact travel mouse with Bluetooth.", { DPI: "1600" }, "keyboard"],
  ["Iris 4K Webcam", "workspace", "webcam", 189, "Black", 4.5, 66, "in_stock", [], ["webcam", "camera", "4k", "video"], "4K webcam with auto-framing and dual mics.", { Resolution: "4K 30fps", FOV: "90°" }, "laptopstand"],
  ["Iris HD Webcam", "workspace", "webcam", 69, "Black", 4.3, 145, "in_stock", [], ["webcam", "camera", "1080p", "video"], "1080p webcam with privacy shutter.", { Resolution: "1080p 60fps" }, "laptopstand"],
  ["Port 7-in-1 USB-C Hub", "workspace", "usb hub", 79, "Space Grey", 4.6, 199, "in_stock", [], ["usb hub", "hub", "usb-c", "dongle", "adapter"], "HDMI, SD, USB-A and 100 W passthrough in one hub.", { Ports: "7", Passthrough: "100 W" }, "charger"],
  ["Port Mini USB Hub", "workspace", "usb hub", 25, "Silver", 4.1, 120, "in_stock", ["Under $50"], ["usb hub", "hub", "usb", "adapter"], "Four-port USB-A hub for the desk.", { Ports: "4" }, "charger"],
  ["Port Thunderbolt Dock", "workspace", "usb hub", 349, "Space Grey", 4.7, 36, "in_stock", ["Pro"], ["dock", "thunderbolt", "usb hub", "hub"], "Thunderbolt 4 dock for dual 4K displays.", { Ports: "12", Displays: "2 × 4K" }, "charger", true],
  ["Lumen Desk Lamp", "workspace", "desk lamp", 119, "Matte White", 4.6, 83, "in_stock", [], ["lamp", "desk lamp", "light", "led"], "Glare-free LED desk lamp with tunable colour.", { Brightness: "1000 lm" }, "charger"],
  ["Lumen Light Bar", "workspace", "desk lamp", 99, "Black", 4.5, 111, "in_stock", [], ["light bar", "monitor light", "lamp", "led"], "Monitor light bar that lights the desk, not the screen.", { Brightness: "500 lm" }, "charger"],

  // --- Accessories ---
  ["Orbit Duo Charging Pad", "accessories", "charger", 79, "Frost", 4.6, 64, "in_stock", [], ["charging pad", "wireless charger", "charger", "charging", "qi"], "Dual wireless charging pad for phone and earbuds.", { Output: "2 × 15 W" }, "charger"],
  ["Orbit 3-in-1 Charging Stand", "accessories", "charger", 129, "Graphite", 4.7, 57, "in_stock", [], ["charging stand", "wireless charger", "charger", "charging"], "Wireless stand for phone, watch and earbuds.", { Output: "15 W + 5 W + 5 W" }, "charger"],
  ["Volt Car Charger", "accessories", "charger", 25, "Black", 4.2, 90, "in_stock", ["Under $50"], ["car charger", "charger", "usb-c", "wired"], "Dual USB-C car charger, 45 W total.", { Output: "45 W" }, "charger"],
  ["Volt 65W GaN Charger", "accessories", "charger", 45, "White", 4.6, 240, "in_stock", ["Under $50"], ["wall charger", "charger", "gan", "usb-c", "wired"], "Compact 65 W GaN wall charger for laptop and phone.", { Output: "65 W", Ports: "2 × USB-C" }, "charger"],
  ["Volt Power Bank 10K", "accessories", "power bank", 35, "Black", 4.3, 280, "in_stock", ["Under $50"], ["power bank", "battery", "portable charger"], "Slim 10,000 mAh power bank.", { Capacity: "10,000 mAh", Output: "20 W" }, "charger"],
  ["Volt Power Bank 20K", "accessories", "power bank", 59, "Black", 4.5, 190, "in_stock", [], ["power bank", "battery", "portable charger"], "20,000 mAh power bank that charges a laptop.", { Capacity: "20,000 mAh", Output: "45 W" }, "charger"],
  ["Volt MagSafe Power Bank", "accessories", "power bank", 69, "White", 4.4, 122, "in_stock", [], ["power bank", "magnetic", "battery"], "Magnetic snap-on power bank for phones.", { Capacity: "5,000 mAh" }, "charger"],
  ["Volt Laptop Power Bank", "accessories", "power bank", 149, "Graphite", 4.6, 48, "in_stock", [], ["power bank", "laptop", "battery", "100w"], "25,600 mAh power bank with 100 W output.", { Capacity: "25,600 mAh", Output: "100 W" }, "charger"],
  ["Braid USB-C Cable", "accessories", "cable", 12, "Black", 4.4, 410, "in_stock", ["Under $50"], ["cable", "usb-c", "braided"], "2 m braided USB-C cable, 100 W.", { Length: "2 m" }, "pouch"],
  ["Braid Lightning Cable", "accessories", "cable", 15, "White", 4.3, 205, "in_stock", ["Under $50"], ["cable", "lightning", "braided"], "1 m braided USB-C to Lightning cable.", { Length: "1 m" }, "pouch"],
  ["Braid USB-C to HDMI Cable", "accessories", "cable", 22, "Black", 4.2, 96, "in_stock", ["Under $50"], ["cable", "hdmi", "usb-c", "adapter"], "4K 60 Hz USB-C to HDMI cable.", { Length: "1.8 m" }, "pouch"],
  ["Shell Earbud Case", "accessories", "case", 19, "Sand", 4.2, 73, "in_stock", ["Under $50"], ["case", "earbuds", "silicone"], "Silicone case with carabiner for earbud cases.", { Material: "Silicone" }, "pouch"],
  ["Shell Laptop Sleeve", "accessories", "case", 49, "Charcoal", 4.5, 140, "ships_free", ["Under $50"], ["sleeve", "case", "laptop"], "Padded felt sleeve for 14 in laptops.", { Fits: "13–14 in" }, "pouch"],
  ["Transit Mini Pouch", "accessories", "pouch", 35, "Black Leather", 4.4, 61, "ships_free", ["Under $50"], ["pouch", "organiser", "organizer", "leather"], "Small leather pouch for cables and earbuds.", { Size: "16 × 10 cm" }, "pouch"],
  ["Seek Item Tracker", "accessories", "tracker", 29, "White", 4.4, 188, "in_stock", ["Under $50"], ["tracker", "tag", "finder", "bluetooth"], "Bluetooth tracker for keys and bags.", { Battery: "1 year" }, "charger"],
  ["Seek Tracker 4-Pack", "accessories", "tracker", 99, "White", 4.6, 67, "in_stock", [], ["tracker", "tag", "finder", "bluetooth"], "Four Bluetooth trackers at a bundle price.", { Battery: "1 year" }, "charger"],
];

export const catalog: Product[] = rows.map(([name, category, subcategory, price, colorway, rating, reviewCount, stockStatus, badges, keywords, shortDescription, specs, imageKey, isNew], i) => ({
  id: slug(name), name, brand: "NEXUS", category, subcategory, price, currency: "USD", colorway, rating, reviewCount, stockStatus,
  badges, tags: [category, subcategory], keywords, shortDescription, specs, imageKey, isNewArrival: Boolean(isNew), createdOrder: i + 1, isSampleData: true,
}));

/** Each task has exactly one correct answer, made unambiguous by price/rating. */
export const studyTaskTargets: Record<string, StudyTaskTarget> = {
  t1: { title: "Find a laptop stand under $100", hint: "Use the shop to locate it and open its product page.", answers: ["elevate-laptop-stand"] },
  t2: { title: "Find the highest-rated headphones", hint: "Over-ear or on-ear headphones, not earbuds. Open its product page.", answers: ["aero-anc-headphones"] },
  t3: { title: "Add a wireless charger under $60 to your cart", hint: "Then open the cart to confirm.", answers: ["orbit-wireless-charger"] },
};

export function getProduct(id: string) {
  return catalog.find((p) => p.id === id);
}
