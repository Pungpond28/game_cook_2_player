// All food in the game, as plain data. Shared by the browser and the server.

// id: [Thai name, shape, outside colour, inside colour]
export const ITEMS = {
  // meat and fish
  pork_mince: ['หมูสับ', 'mince', '#d98a86'], chicken_mince: ['ไก่สับ', 'mince', '#eec3ae'], beef_mince: ['เนื้อวัวสับ', 'mince', '#a4433f'],
  pork: ['หมูชิ้น', 'slab', '#e09a94', '#efb9b1'], chicken: ['อกไก่', 'slab', '#f0c9b4', '#f7ddcd'], beef: ['เนื้อวัว', 'slab', '#9c3a38', '#b9605a'],
  duck: ['เป็ดย่าง', 'slab', '#8a4520', '#d49a78'], bacon: ['เบคอน', 'slab', '#c2504a', '#f0b3a6'], ham: ['แฮม', 'sausage', '#e58f95', '#f2b4b6'],
  chinese_sausage: ['กุนเชียง', 'sausage', '#98261f', '#c4524a'], sausage: ['ไส้กรอก', 'sausage', '#c85a34', '#eba27e'],
  shrimp: ['กุ้ง', 'shrimp', '#f08a5c'], river_prawn: ['กุ้งแม่น้ำ', 'shrimp', '#e8894a'], squid: ['ปลาหมึก', 'squid', '#efe0dc'], salmon: ['แซลมอน', 'slab', '#f58252', '#ffa67c'], tuna: ['ทูน่า', 'slab', '#b8283e', '#d2485a'],
  crab: ['ปูอัด', 'sausage', '#e8472f', '#fbf3ec'], fish_ball: ['ลูกชิ้นปลา', 'nuts', '#f3ece0'], tofu: ['เต้าหู้', 'cube', '#f4ecd2', '#fffaec'], chashu: ['หมูชาชู', 'sausage', '#8d4c2c', '#e3b196'],
  // vegetables, herbs and fruit
  garlic: ['กระเทียม', 'ball', '#f3e9d6', '#fbf5e6'], shallot: ['หอมแดง', 'ball', '#9c3a5c', '#e9bccb'], onion: ['หอมใหญ่', 'ball', '#d9a05a', '#f7efdd'],
  chili: ['พริกแดง', 'chili', '#d3201c', '#e9573f'], green_chili: ['พริกเขียว', 'chili', '#3d9a35', '#8cc665'], bell: ['พริกหวาน', 'ball', '#e8432a', '#f47a55'],
  long_bean: ['ถั่วฝักยาว', 'stalk', '#4d9438', '#a9cf7f'], spring_onion: ['ต้นหอม', 'stalk', '#5fae3f', '#dcefc0'], chive: ['กุยช่าย', 'stalk', '#3f8a34', '#a9cf8a'], lemongrass: ['ตะไคร้', 'stalk', '#b9c77c', '#eef0cf'],
  asparagus: ['หน่อไม้ฝรั่ง', 'stalk', '#5a8f3a', '#b9d58e'], galangal: ['ข่า', 'root', '#d9b98a', '#f6ead0'], ginger: ['ขิง', 'root', '#d8b878', '#f3df9a'], carrot: ['แครอท', 'root', '#ef7d22', '#ff9f4a'],
  cucumber: ['แตงกวา', 'root', '#3f8a3a', '#d8edb8'], eggplant: ['มะเขือเปราะ', 'ball', '#8fbf5a', '#f1f4d6'], purple_eggplant: ['มะเขือยาว', 'root', '#5a2b6e', '#efe6cd'],
  papaya: ['มะละกอดิบ', 'root', '#7fb04a', '#eef3cf'], mango: ['มะม่วงสุก', 'root', '#f8b41c', '#ffc93f'], potato: ['มันฝรั่ง', 'ball', '#c99a55', '#f5e2a4'],
  tomato: ['มะเขือเทศ', 'ball', '#e0301f', '#f3654a'], lime: ['มะนาว', 'ball', '#6db33c', '#d9ecA0'], mushroom: ['เห็ดแชมปิญอง', 'shroom', '#c9b49a', '#f3e9da'], shiitake: ['เห็ดหอม', 'shroom', '#7a5233', '#f0dfc6'],
  basil: ['ใบกะเพรา', 'leaf', '#2f7d32'], rosemary: ['โรสแมรี', 'leaf', '#4d6b45'], sweet_basil: ['โหระพา', 'leaf', '#3d8f45'], coriander: ['ผักชี', 'leaf', '#58ab3c'], mint: ['สะระแหน่', 'leaf', '#4fb06a'],
  kaffir: ['ใบมะกรูด', 'leaf', '#1f6b34'], kale: ['คะน้า', 'leaf', '#2c6e3c'], morning_glory: ['ผักบุ้ง', 'leaf', '#4b9b3c'], cabbage: ['กะหล่ำปลี', 'ball', '#a9d17c', '#eef6d3'],
  lettuce: ['ผักกาดหอม', 'leaf', '#8ccf4c'], spinach: ['ผักโขม', 'leaf', '#2a7a3a'], sprout: ['ถั่วงอก', 'noodle', '#f4f0dc'], corn: ['ข้าวโพด', 'root', '#f7ca2e', '#fbe07a'], baby_corn: ['ข้าวโพดอ่อน', 'root', '#f3dc7a', '#fbf0b8'],
  peas: ['ถั่วลันเตา', 'nuts', '#5fb53a'], avocado: ['อะโวคาโด', 'ball', '#3f5a2a', '#cfe08a'], strawberry: ['สตรอว์เบอร์รี', 'ball', '#dc2436', '#f77c80'], banana: ['กล้วย', 'root', '#f6d53c', '#fbf0c4'], blueberry: ['บลูเบอร์รี', 'nuts', '#39447f'],
  // staples
  rice: ['ข้าวสวย', 'rice', '#fbf8ef'], sticky_rice: ['ข้าวเหนียว', 'rice', '#f4efe0'], brown_rice: ['ข้าวกล้อง', 'rice', '#c79c70'],
  thin_noodle: ['เส้นจันท์', 'noodle', '#f2e3c4'], wide_noodle: ['เส้นใหญ่', 'noodle', '#fbf4e6'], egg_noodle: ['บะหมี่', 'noodle', '#f3c853'], glass_noodle: ['วุ้นเส้น', 'noodle', '#dfe8e6'], spaghetti: ['สปาเกตตี', 'noodle', '#f5cf6a'], macaroni: ['มักกะโรนี', 'nuts', '#f3c95c'], udon: ['อุด้ง', 'noodle', '#fdf8ee'],
  egg: ['ไข่ไก่', 'egg', '#e8b48a', '#ffb81c'], bun: ['ขนมปังเบอร์เกอร์', 'bread', '#d98a35', '#fbe6b8'], toast: ['ขนมปังแผ่น', 'cube', '#c98a48', '#fdf1d6'],
  peanut: ['ถั่วลิสง', 'nuts', '#c98f4e'], cashew: ['เม็ดมะม่วงหิมพานต์', 'nuts', '#ecd2a2'], sesame: ['งาขาว', 'nuts', '#f3e6c4'], mung: ['ถั่วทอง', 'nuts', '#e9b93c'], dried_shrimp: ['กุ้งแห้ง', 'nuts', '#e8804e'], toasted_rice: ['ข้าวคั่ว', 'nuts', '#b98448'],
  cheese: ['ชีส', 'cube', '#fcc53a', '#ffd86a'], mozzarella: ['มอสซาเรลลา', 'ball', '#fdf8ea', '#fffdf6'], butter: ['เนยก้อน', 'cube', '#ffe07a', '#ffeca4'],
  seaweed: ['สาหร่าย', 'leaf', '#1c3a2a'], kimchi: ['กิมจิ', 'leaf', '#dd4a26'], olive: ['มะกอกดำ', 'nuts', '#2c2a2e'], pineapple: ['สับปะรด', 'cube', '#f9cf2e', '#fde67a'], choco: ['ช็อกโกแลต', 'cube', '#4a2616', '#6b3a22'],
  fried_egg: ['ไข่ดาว', 'fried', '#fffaf0', '#ffb81c'], boiled_egg: ['ไข่ต้ม', 'egg', '#fffaf2', '#ffb81c'], pork_rind: ['แคบหมู', 'nuts', '#efc07c'], fried_shallot: ['หอมเจียว', 'nuts', '#b5662a'], fried_garlic: ['กระเทียมเจียว', 'nuts', '#dba23c'], fried_chili: ['พริกทอด', 'chili', '#7c1a14', '#a93a24'],
  // more fillings
  sweet_potato: ['มันเทศ', 'root', '#a8506a', '#f3b04a'], pumpkin: ['ฟักทอง', 'ball', '#d98a26', '#f7b23c'],
  black_rice: ['ข้าวเหนียวดำ', 'rice', '#4a2a3e'], pandan_rice: ['ข้าวเหนียวใบเตย', 'rice', '#a9cf6e'], pea_rice: ['ข้าวเหนียวอัญชัน', 'rice', '#8d9be0'],
  fettuccine: ['เฟตตูชินี', 'noodle', '#f3dc96'], penne: ['เพนเน', 'nuts', '#f0cf74'],
  // made earlier in the same recipe
  pounded: ['พริกกระเทียมตำ', 'mince', '#d8674a'], satay_paste: ['เครื่องหมักตำ', 'mince', '#d9b04a'], sour_paste: ['พริกแกงส้มตำ', 'mince', '#cf4a22'],
  stock: ['น้ำซุป', 'liquid', '#e8c98a'], sauce_mix: ['เครื่องปรุง', 'liquid', '#5a2a12'], green_mix: ['กะทิพริกแกงเขียว', 'liquid', '#93a84a'], massaman_mix: ['กะทิพริกแกงมัสมั่น', 'liquid', '#c98450'],
  coco_stock: ['หางกะทิ', 'liquid', '#f8f3e4'], coco_sauce: ['น้ำกะทิ', 'liquid', '#fffaf0'], egg_mix: ['ไข่ที่ตีแล้ว', 'liquid', '#f6c044'], pizza_sauce: ['ซอสพิซซ่า', 'liquid', '#c8301c'],
  sushi_vinegar: ['น้ำปรุงข้าว', 'liquid', '#f1ead0'], batter: ['แป้งแพนเค้ก', 'liquid', '#f6e2ae'], flour: ['แป้งสาลี', 'mince', '#fbf6ec'],
  dough: ['แป้งพิซซ่า', 'bread', '#f1ddb0', '#fbf0d2'], tortilla: ['แผ่นแป้งทาโก้', 'bread', '#efc25e', '#f8dc96'], roll: ['ซูชิโรล', 'root', '#1c3a2a', '#fbf8ef'],
};

// id: [Thai name, container, colour of what is inside, label colour]
export const SAUCES = {
  fish: ['น้ำปลา', 'bottle', '#8a3f12', '#e9c33a'], pla_ra: ['น้ำปลาร้า', 'bottle', '#6b4526', '#b5652a'], msg: ['ผงชูรส', 'jar', '#ffffff'], soy: ['ซีอิ๊วขาว', 'bottle', '#5c2a10', '#f4f1e6'], dark_soy: ['ซีอิ๊วดำ', 'bottle', '#1e0d08', '#d8321f'], oyster: ['ซอสหอยนางรม', 'bottle', '#3c1a0e', '#2f8a4c'],
  sugar: ['น้ำตาลทราย', 'jar', '#ffffff'], palm: ['น้ำตาลปี๊บ', 'jar', '#c98a42'], salt: ['เกลือ', 'jar', '#f1f4f8'], pepper: ['พริกไทย', 'jar', '#5a5048'], chili_flake: ['พริกป่น', 'jar', '#b32a16'],
  lime_juice: ['น้ำมะนาว', 'bottle', '#d8e48a', '#5fa83a'], tamarind: ['น้ำมะขาม', 'bottle', '#7a3f1c', '#e8a04a'], vinegar: ['น้ำส้มสายชู', 'bottle', '#f3f1e2', '#4a7fd0'], chili_sauce: ['ซอสพริก', 'bottle', '#d8281a', '#ffffff'],
  coconut: ['กะทิ', 'can', '#ffffff', '#3b8f58'], curry_green: ['พริกแกงเขียว', 'jar', '#6f9a3a'], curry_mas: ['พริกแกงมัสมั่น', 'jar', '#9a4a1e'], curry_sour: ['พริกแกงส้ม', 'jar', '#d8541e'], chili_paste: ['น้ำพริกเผา', 'jar', '#7c1c10'], curry_powder: ['ผงกะหรี่', 'jar', '#dc9a1e'],
  sesame_oil: ['น้ำมันงา', 'bottle', '#a8641c', '#f0d24a'], mirin: ['มิริน', 'bottle', '#ecd08a', '#c23a5a'], miso: ['มิโสะ', 'jar', '#c08a4a'], gochujang: ['โคชูจัง', 'jar', '#a81a12'], doubanjiang: ['เต้าเจี้ยวพริก', 'jar', '#8a2412'],
  cream: ['ครีมสด', 'can', '#fffdf4', '#4a8ad8'], milk: ['นม', 'can', '#ffffff', '#d85a7a'], parmesan: ['พาร์เมซาน', 'jar', '#f6e3a0'], olive_oil: ['น้ำมันมะกอก', 'bottle', '#c0b030', '#3a6a34'], ketchup: ['ซอสมะเขือเทศ', 'bottle', '#c81e14', '#f6f2e4'], mayo: ['มายองเนส', 'bottle', '#fff7dc', '#e8b91e'], mustard: ['มัสตาร์ด', 'bottle', '#e8b013', '#a83a1e'],
  honey: ['น้ำผึ้ง', 'jar', '#e89a14'], syrup: ['เมเปิลไซรัป', 'bottle', '#8a4212', '#c8461e'], butter_melt: ['เนยละลาย', 'jar', '#ffd65a'], oregano: ['ออริกาโน', 'jar', '#6a7a3a'], cocoa: ['ผงโกโก้', 'jar', '#5a3220'], red_wine: ['ไวน์แดง', 'bottle', '#5e1222', '#f0dec0'],
};

export const HEATS = ['ไฟอ่อน', 'ไฟกลาง', 'ไฟแรง'];
export const DONENESS = [
  { name: 'Rare', th: 'แรร์', sec: 2, inside: '#c8323e' },
  { name: 'Medium Rare', th: 'มีเดียมแรร์', sec: 4, inside: '#df5864' },
  { name: 'Medium', th: 'มีเดียม', sec: 6, inside: '#dc7b7c' },
  { name: 'Medium Well', th: 'มีเดียมเวล', sec: 8, inside: '#c98e82' },
  { name: 'Well Done', th: 'เวลล์ดัน', sec: 10, inside: '#9f7662' },
];
/** The five ways the steak recipe cooks it: how many sides get seared and for how long before the butter, and how hot the middle is then. */
export const STEAK_DONE = [
  { name: 'Rare', th: 'แรร์', temp: '50–55°C', sides: 2, side: 2.5 },
  { name: 'Medium Rare', th: 'มีเดียมแรร์', temp: '55–60°C', sides: 2, side: 5 },
  { name: 'Medium', th: 'มีเดียม', temp: '60–65°C', sides: 3, side: 5 },
  { name: 'Medium Well', th: 'มีเดียมเวล', temp: '65–69°C', sides: 4, side: 5 },
  { name: 'Well Done', th: 'เวลล์ดัน', temp: '70°C+', sides: 5, side: 5 },
];
export const DONE = { 2: { name: 'Medium Rare', temp: '55–60°C' }, 3: { name: 'Medium', temp: '60–65°C' }, 4: { name: 'Medium Well', temp: '65–69°C' }, 5: { name: 'Well Done', temp: '70°C+' } };
export const doneOf = (sides, side) => (side !== undefined ? STEAK_DONE.find((d) => d.sides === sides && Math.abs(d.side - side) < 0.8) : null) ?? DONE[sides] ?? null;
export const donenessOf = (sec) => DONENESS.reduce((a, b) => (Math.abs(b.sec - sec) < Math.abs(a.sec - sec) ? b : a));
/** The four steak pan sauces a round may ask for, with their real bottles and visual colours in the pan and ramekin. */
export const STEAK_SAUCES = {
  black_pepper: { title: 'ซอสพริกไทยดำ', ids: ['cream', 'mustard', 'soy'], pan: '#5e3c1a', cup: ['#5a361b', '#462813', '#331c0d', '#221107'], swirl: ['rgba(116,74,40,0.16)', 'rgba(34,17,7,0.22)'], corns: true },
  red_wine: { title: 'ซอสไวน์แดง', ids: ['red_wine', 'soy', 'oregano'], pan: '#5c1824', cup: ['#6a1b2b', '#4e121f', '#360b14', '#21060b'], swirl: ['rgba(148,44,64,0.18)', 'rgba(34,6,12,0.24)'], herbs: '#2c3d1a' },
  garlic_cream: { title: 'ซอสครีมชีสกระเทียม', ids: ['cream', 'parmesan', 'oregano'], pan: '#cfb67e', cup: ['#e5d3a4', '#d1ba84', '#b79e68', '#907847'], swirl: ['rgba(255,244,210,0.22)', 'rgba(138,108,58,0.18)'], herbs: '#3d5a22' },
  bbq: { title: 'ซอสบาร์บีคิว', ids: ['ketchup', 'honey', 'vinegar'], pan: '#6e2314', cup: ['#7c2817', '#601c0f', '#431209', '#290a04'], swirl: ['rgba(164,62,32,0.18)', 'rgba(42,10,4,0.24)'], spice: true },
};
/** Guess the visual sauce style purely from what the cook poured (never peeking at the secret recipe). */
export function steakSauceOf(spoons) {
  if (!spoons) return 'black_pepper';
  const has = (id) => (spoons[id] ?? 0) > 0;
  if (has('red_wine')) return 'red_wine';
  if (has('ketchup') && !has('cream')) return 'bbq';
  if (has('parmesan') || (has('cream') && has('oregano') && !has('soy') && !has('mustard'))) return 'garlic_cream';
  return 'black_pepper';
}
export const VERBS = {
  toss: { do: 'สะบัดกระทะ', name: 'ผัด', unit: 'ที' }, stir: { do: 'คน', unit: 'ที' }, flip: { do: 'พลิก', unit: 'ที' }, pound: { do: 'ตำ', unit: 'ที' }, mix: { do: 'คลุก', unit: 'ที' }, roll: { do: 'ม้วน', unit: 'ที' },
  boil: { do: 'ต้ม', unit: 'วิ', timed: true }, fry: { do: 'ทอด', unit: 'วิ', timed: true }, bake: { do: 'อบ', unit: 'วิ', timed: true }, steam: { do: 'นึ่ง', unit: 'วิ', timed: true },
  sear: { do: 'ย่าง', unit: 'ด้าน', doneness: true, min: 5 }, // turned over by hand; every side has its own time
  baste: { do: 'ราดเนย', unit: 'นาที', timed: true, min: 5 }, rest: { do: 'พักเนื้อ', unit: 'นาที', timed: true, min: 1, atLeast: true }, // `min`: the seconds a minute of the recipe takes here
};
export const VESSELS = { wok: 'กระทะ', pan: 'กระทะแบน', pot: 'หม้อ', grill: 'เตาย่าง', fryer: 'หม้อทอด', mortar: 'ครก', bowl: 'ชามผสม', oven: 'เตาอบ', mat: 'เสื่อไม้ไผ่', tray: 'เขียง' };
export const cookTitle = (verb, vessel) => `${VERBS[verb].name ?? VERBS[verb].do}${{ grill: 'บน', mat: 'ด้วย', tray: 'บน' }[vessel] ?? 'ใน'}${VESSELS[vessel]}`;
export const MODES = { th: 'อาหารไทย', world: 'อาหารต่างชาติ', mix: 'รวมทุกครัว' };

// How many spoons of each sauce a recipe may ask for. A dish can override one with `spoons`.
export const SPOONS = {
  fish: [1, 3], pla_ra: [1, 3], msg: [1, 2], soy: [1, 3], dark_soy: [1, 2], oyster: [1, 3], sugar: [1, 2], palm: [1, 3], salt: [1, 2], pepper: [1, 2], chili_flake: [1, 3],
  lime_juice: [2, 4], tamarind: [2, 4], vinegar: [2, 3], chili_sauce: [1, 3], coconut: [3, 5], curry_green: [2, 4], curry_mas: [2, 4], curry_sour: [2, 4],
  chili_paste: [1, 3], curry_powder: [1, 3], sesame_oil: [1, 2], mirin: [1, 2], miso: [2, 3], gochujang: [2, 3], doubanjiang: [1, 3], cream: [2, 4], milk: [2, 4],
  parmesan: [2, 4], olive_oil: [1, 2], ketchup: [1, 3], mayo: [1, 3], mustard: [1, 2], honey: [1, 2], syrup: [2, 4], butter_melt: [1, 2], oregano: [1, 2], cocoa: [1, 2], red_wine: [2, 4],
};

// Things made earlier in the same recipe, or that melt into the sauce. They go in the pan but are not drawn on the plate.
export const HIDDEN = new Set(['pounded', 'satay_paste', 'sour_paste', 'flour', 'stock', 'sauce_mix', 'green_mix', 'massaman_mix', 'coco_stock', 'coco_sauce', 'egg_mix', 'pizza_sauce', 'sushi_vinegar', 'batter', 'dough', 'tortilla', 'roll', 'butter', 'toasted_rice']);

// ---- Recipe steps, in the order a cook really does them ----
// A slot is an ingredient that changes every round. '@x' means "whatever is in slot x".
const pick = (...slots) => ['pick', ...slots];
/** `crush`: pressed under the knife instead of cut. `cooked`: sliced when it comes out of the pan. `only`: there is nothing to do here for any other food, so the step is passed over. */
const chop = (ref, o) => (o ? ['chop', ref, o] : ['chop', ref]);
const TIMES = { toss: [4, 9], stir: [4, 9], flip: [2, 7], pound: [6, 12], mix: [4, 9], roll: [2, 7], boil: [4, 9], fry: [3, 8], bake: [4, 9], steam: [4, 9], sear: [2, 5], baste: [5, 5], rest: [5, 5] };
const FIRE = { wok: [1, 2], pot: [1, 2], pan: [0, 1], grill: [1, 2], fryer: [1, 2], oven: [1, 2] };
// Sauces that go in at the stove. `ref` is what they are called in `add`: the first spoon of any of them puts it in the pan. Without it they may go in at any time.
// `late` ones come out after the boiling.
const sauce = (title, ids, opts = {}) => ({ title, ids, ...opts });
/** `add` is the true order. Only the refs in `swap` may trade places, because for them either way is fine. */
/** `any`: all of them may go in in any order. `stays`: what is in the pan already, over the same fire. `hot`: the fire when the food goes in, where that is another one. */
/** `oil`: the pan is oiled first. `eggs`: how many are cracked in, as the ref 'egg'. */
const cook = (vessel, add, verb, { as, n = TIMES[verb], heat = FIRE[vessel], swap = [], oil = false, eggs = null, sauces = [], ...more } = {}) => ['cook', vessel, add, verb, ...n, { as, heat, swap, oil, eggs, sauces, ...more }];
const season = (title, ...ids) => ['season', title, ids];
const plate = (...opts) => ['plate', ...opts];
/** Seasoned as it lies on the board, on both sides, once it is patted dry. */
const rub = (title, on, ...ids) => ['season', title, ids, { on }];

// `always`: the garnish this dish is served with, every time. `beside`: what else is on the plate, for the card. `fresh` goes on the plate without being cooked. `avoid` are bottles that must not turn up as decoys, because a real cook might well use them. `more`: the other things on the plate that get a round of choosing each, the right one first and then wrong ones that turn up in no other round and are nowhere on the plate.
// `decoys`: the only bottles that may turn up as wrong ones, all from the same kitchen. Every dish gets its list when it is opened.
export const DISHES = [
  // ---- Thai ----
  { id: 'khao_pad', mode: 'th', name: 'ข้าวผัดกุ้ง', look: ['rice', '#ffd05c'], avoid: ['dark_soy', 'palm', 'pla_ra', 'coconut', 'tamarind', 'chili_paste', 'curry_powder'], decoys: ['fish', 'oyster', 'salt'],
    always: 'cucumber', more: [['tomato', 'bell', 'corn', 'mushroom', 'strawberry'], ['lime', 'olive', 'avocado', 'pineapple', 'boiled_egg'], ['spring_onion', 'lemongrass', 'morning_glory', 'basil', 'asparagus']], serve: { cucumber: '5 แผ่น', tomato: '2 แผ่น', lime: 'ครึ่งซีก', spring_onion: '2 ต้น' }, beside: 'พริกน้ำปลาถ้วยเล็ก', count: { shrimp: 4 }, fresh: ['cucumber'], slots: {},
    steps: [chop('shrimp'), chop('garlic'), chop('onion'), chop('carrot'), chop('spring_onion'), chop('cucumber'),
      cook('wok', ['garlic', 'onion', 'carrot', 'shrimp', 'egg', 'rice', 'sauce_mix', 'spring_onion'], 'toss', { as: 'ผัดข้าว', n: [2, 5], swap: ['onion', 'carrot'], oil: true, eggs: [1, 3], sauces: [sauce('ปรุงรสในกระทะ', ['soy', 'sugar', 'pepper'], { ref: 'sauce_mix' })] }), plate('cucumber', 'cabbage', 'lettuce', 'long_bean', 'eggplant')] },
  { id: 'krapao', mode: 'th', name: 'ผัดกะเพรา', look: ['krapao', '#7a3b22', ['cucumber']], avoid: ['dark_soy', 'palm', 'pepper', 'msg', 'chili_flake', 'salt'], decoys: ['tamarind', 'vinegar', 'coconut', 'curry_powder', 'sesame_oil', 'lime_juice'],
    always: 'fried_egg', more: [['cucumber', 'cabbage', 'lettuce', 'long_bean', 'eggplant']], beside: 'ข้าวสวย และพริกน้ำปลาถ้วยเล็ก', fresh: ['cucumber'], serve: { fried_egg: '1 ฟอง', cucumber: '3 แผ่น' }, spoons: { fish: [1, 2], soy: [1, 2], sugar: [1, 1] },
    slots: {},
    steps: [chop('pork_mince'), chop('cucumber'), cook('wok', ['egg'], 'fry', { as: 'ทอดไข่ดาว', oil: true, eggs: [1, 1] }), cook('mortar', ['garlic', 'chili'], 'pound', { as: 'โขลกพริกกระเทียม', n: [5, 9], swap: ['garlic', 'chili'] }),
      cook('wok', ['pounded', 'pork_mince'], 'stir', { as: 'ผัดพริกกระเทียมกับหมูสับ', n: [3, 6], heat: [1, 1], oil: true }),
      cook('wok', ['sauce_mix'], 'toss', { as: 'ปรุงรสแล้วผัดต่อ', n: [3, 6], heat: [2, 2], stays: true, sauces: [sauce('ซอสผัด', ['oyster', 'fish', 'soy', 'sugar'], { ref: 'sauce_mix' })] }),
      cook('wok', ['basil'], 'toss', { as: 'ใส่ใบกะเพราแล้วปิดไฟ', n: [1, 2], heat: null, stays: true }),
      plate('fried_egg', 'boiled_egg', 'fried_chili', 'lime', 'fried_shallot')] },
  { id: 'tomyum', mode: 'th', name: 'ต้มยำกุ้ง', look: ['tomyum', '#b03b0c'], always: 'ginger', more: [['galangal', 'carrot', 'baby_corn', 'asparagus', 'long_bean'], ['lemongrass', 'spring_onion', 'chive', 'morning_glory', 'kale'], ['kaffir', 'basil', 'sweet_basil', 'mint', 'spinach'], ['chili', 'tomato', 'bell', 'peanut', 'sprout'], ['lime', 'cucumber', 'eggplant', 'corn', 'mango']], whole: { river_prawn: 'ตัวใหญ่ 2 ตัว' }, spoons: { milk: [1, 3], fish: [2, 3] },
    slots: {},
    steps: [chop('lemongrass'), chop('galangal'), chop('mushroom'),
      cook('pot', ['stock', 'lemongrass', 'galangal', 'kaffir', 'mushroom', 'river_prawn', 'chili'], 'boil', { swap: ['lemongrass', 'galangal', 'kaffir'], sauces: [sauce('ปรุงรสตอนปิดไฟ', ['fish', 'chili_paste', 'milk', 'lime_juice'], { late: true })] }), plate('ginger', 'garlic', 'shallot', 'onion', 'potato')] },
  { id: 'padthai', mode: 'th', name: 'ผัดไทยกุ้ง (กุ้งขาว)', always: 'lime', count: { shrimp: 4 }, look: ['noodle', '#d98c48', ['sprout', 'chive']], avoid: ['sugar', 'lime_juice', 'chili_flake'], more: [['sprout', 'cabbage', 'lettuce', 'morning_glory', 'cucumber'], ['spring_onion', 'lemongrass', 'long_bean', 'basil', 'asparagus']], serve: { lime: 'ครึ่งซีก', spring_onion: '1 ต้น' }, beside: 'ถั่วป่น และพริกป่น', decoys: ['soy', 'vinegar', 'oyster', 'salt', 'chili_sauce'], slots: {},
    steps: [chop('shallot'), chop('tofu'), chop('chive'), chop('shrimp'),
      cook('wok', ['shallot', 'tofu', 'dried_shrimp', 'shrimp'], 'toss', { as: 'ผัดเครื่อง', oil: true, swap: ['tofu', 'dried_shrimp', 'shrimp'] }),
      cook('wok', ['thin_noodle', 'sauce_mix', 'egg', 'sprout', 'chive'], 'toss', { as: 'ผัดเส้น', eggs: [1, 3], swap: ['sprout', 'chive'], sauces: [sauce('ซอสผัดไทย', ['tamarind', 'fish', 'palm'], { ref: 'sauce_mix' })] }), plate('lime', 'olive', 'avocado', 'pineapple', 'tomato')] },
  { id: 'padthai_river', mode: 'th', name: 'ผัดไทยกุ้ง (กุ้งแม่น้ำ)', always: 'lime', count: { river_prawn: 1 }, look: ['noodle', '#d98c48', ['sprout', 'chive']], avoid: ['sugar', 'lime_juice', 'chili_flake'], more: [['sprout', 'cabbage', 'lettuce', 'morning_glory', 'cucumber'], ['spring_onion', 'lemongrass', 'long_bean', 'basil', 'asparagus']], serve: { lime: 'ครึ่งซีก', spring_onion: '1 ต้น' }, beside: 'ผักชี ถั่วป่น และพริกป่น', decoys: ['soy', 'vinegar', 'oyster', 'salt', 'chili_sauce'], slots: {},
    steps: [chop('shallot'), chop('tofu'), chop('chive'), chop('river_prawn'), cook('grill', ['river_prawn'], 'flip', { as: 'ย่างกุ้งแม่น้ำ' }),
      cook('wok', ['shallot', 'tofu', 'dried_shrimp'], 'toss', { as: 'ผัดเครื่อง', oil: true, swap: ['tofu', 'dried_shrimp'] }),
      cook('wok', ['thin_noodle', 'sauce_mix', 'egg', 'sprout', 'chive'], 'toss', { as: 'ผัดเส้น', eggs: [1, 3], swap: ['sprout', 'chive'], sauces: [sauce('ซอสผัดไทย', ['tamarind', 'fish', 'palm'], { ref: 'sauce_mix' })] }), plate('lime', 'olive', 'avocado', 'pineapple', 'tomato')] },
  { id: 'somtam', mode: 'th', name: 'ส้มตำกุ้งสด', count: { shrimp: 6 }, serve: { cucumber: '4 แผ่น', lime: 'ครึ่งซีก' }, look: ['somtam', '#e6d08a'], always: 'cucumber', more: [['lime', 'olive', 'avocado', 'pineapple', 'boiled_egg']], beside: 'กุ้งสด และผักชีฝรั่ง', fresh: ['shrimp'], avoid: ['tamarind', 'sugar'], decoys: ['salt', 'vinegar', 'soy', 'pepper', 'chili_flake'],
    slots: {},
    steps: [chop('papaya'), chop('tomato'), chop('shrimp'),
      cook('mortar', ['garlic', 'chili'], 'pound', { as: 'โขลกพอแหลก', n: [5, 9], swap: ['garlic', 'chili'] }),
      cook('mortar', ['dried_shrimp'], 'pound', { as: 'ตำพอช้ำ', n: [3, 6] }),
      cook('mortar', ['tomato'], 'pound', { as: 'บี้ให้น้ำปรุงเข้ากัน', n: [2, 5], sauces: [sauce('ปรุงน้ำส้มตำ', ['palm', 'fish', 'pla_ra', 'lime_juice', 'msg'])] }),
      cook('mortar', ['papaya'], 'pound', { as: 'ตำเคล้าเบาๆ', n: [3, 7] }),
      cook('mortar', ['peanut'], 'pound', { as: 'โรยแล้วเคล้า', n: [1, 3] }), plate('cucumber', 'cabbage', 'pork_rind', 'lettuce', 'eggplant')] },
  { id: 'green_curry', mode: 'th', name: 'แกงเขียวหวาน', look: ['soup', '#a9c66a'],
    slots: { meat: ['เนื้อสัตว์', 'chicken', 'beef', 'pork', 'fish_ball', 'shrimp'], veg: ['ผัก', 'eggplant', 'purple_eggplant', 'baby_corn', 'long_bean'] },
    steps: [pick('meat', 'veg'), chop('@veg'), chop('chili'),
      cook('pot', ['green_mix', '@meat', '@veg', 'kaffir', 'chili'], 'boil', { swap: ['kaffir', 'chili'], sauces: [sauce('ละลายพริกแกงกับกะทิ', ['curry_green', 'coconut'], { ref: 'green_mix' }), sauce('ปรุงรส', ['fish', 'palm'], { late: true })] }),
      plate('sweet_basil', 'chili', 'green_chili', 'boiled_egg', 'coriander')] },
  { id: 'tomkha', mode: 'th', name: 'ต้มข่า', look: ['soup', '#fbf2dc'],
    slots: { meat: ['เนื้อสัตว์', 'chicken', 'shrimp', 'salmon', 'tofu', 'squid'], shroom: ['เห็ดหรือผัก', 'mushroom', 'shiitake', 'baby_corn', 'cabbage'] },
    steps: [pick('meat', 'shroom'), chop('galangal'), chop('lemongrass'),
      cook('pot', ['coco_stock', 'galangal', 'lemongrass', '@meat', '@shroom'], 'boil', { heat: [0, 1], swap: ['galangal', 'lemongrass'], sauces: [sauce('ปรุงรสตอนปิดไฟ', ['coconut', 'fish', 'lime_juice'], { late: true })] }), plate('coriander', 'fried_chili', 'kaffir', 'spring_onion', 'chili')] },
  { id: 'padseeew', mode: 'th', name: 'ผัดซีอิ๊ว', look: ['noodle', '#7d4a00'], avoid: ['soy'],
    slots: { noodle: ['เส้น', 'wide_noodle', 'thin_noodle', 'egg_noodle'], meat: ['เนื้อสัตว์', 'pork', 'chicken', 'beef', 'shrimp', 'squid'] },
    steps: [pick('noodle', 'meat'), chop('kale'), chop('garlic'),
      cook('wok', ['garlic', '@meat', 'egg'], 'toss', { as: 'ผัดเครื่อง', oil: true, eggs: [1, 3] }), cook('wok', ['@noodle', 'sauce_mix', 'kale'], 'toss', { as: 'ผัดเส้น', swap: ['sauce_mix', 'kale'], sauces: [sauce('ซอสผัด', ['dark_soy', 'oyster', 'sugar'], { ref: 'sauce_mix' })] }),
      plate('chili', 'lime', 'fried_garlic', 'pork_rind', 'fried_chili')] },
  { id: 'larb', mode: 'th', name: 'ลาบ', look: ['salad', '#b98a6a', ['cabbage', 'long_bean']],
    slots: { meat: ['เนื้อสัตว์', 'pork_mince', 'chicken_mince', 'beef_mince', 'duck', 'salmon'], herb: ['ผักหอม', 'mint', 'coriander', 'kaffir'] },
    steps: [pick('meat', 'herb'), chop('shallot'), chop('spring_onion'), cook('pan', ['stock', '@meat'], 'stir', { as: 'รวนเนื้อ', heat: [1, 2] }),
      cook('bowl', ['@meat', 'toasted_rice', 'shallot', 'spring_onion', '@herb'], 'mix', { as: 'คลุกลาบ', swap: ['shallot', 'spring_onion'], sauces: [sauce('ปรุงลาบ', ['fish', 'lime_juice', 'chili_flake', 'sugar'])] }), plate('long_bean', 'cabbage', 'cucumber', 'pork_rind', 'lettuce')] },
  { id: 'yum_woonsen', mode: 'th', name: 'ยำวุ้นเส้น', look: ['noodle', '#e6e2cc'],
    slots: { sea: ['เนื้อสัตว์', 'shrimp', 'squid', 'crab', 'sausage', 'pork_mince'], crunch: ['ของกรุบ', 'peanut', 'cashew', 'dried_shrimp', 'fried_shallot'] },
    steps: [pick('sea', 'crunch'), chop('onion'), chop('tomato'), cook('pot', ['glass_noodle', '@sea'], 'boil', { as: 'ลวกเส้นกับเนื้อ', swap: ['glass_noodle', '@sea'] }),
      cook('bowl', ['glass_noodle', '@sea', 'onion', 'tomato', '@crunch'], 'mix', { as: 'คลุกยำ', swap: ['onion', 'tomato'], sauces: [sauce('น้ำยำ', ['fish', 'lime_juice', 'sugar'])] }), plate('coriander', 'chili', 'lettuce', 'lime', 'boiled_egg')] },
  { id: 'satay', mode: 'th', name: 'สะเต๊ะ', look: ['skewer', '#e0a23a'], fresh: ['@side', 'cucumber'],
    slots: { meat: ['เนื้อสัตว์', 'pork', 'chicken', 'beef', 'tofu'], side: ['กินคู่กับ', 'toast', 'sticky_rice', 'cabbage'] },
    steps: [pick('meat', 'side'), chop('@meat'), cook('mortar', ['lemongrass', 'galangal', 'garlic'], 'pound', { as: 'โขลกเครื่องหมัก', swap: ['lemongrass', 'galangal'] }),
      cook('bowl', ['satay_paste', '@meat'], 'mix', { as: 'หมักเนื้อ', sauces: [sauce('เครื่องหมัก', ['curry_powder', 'coconut', 'palm'])] }),
      cook('grill', ['@meat'], 'flip', { as: 'ย่างสะเต๊ะ' }), chop('cucumber'), plate('peanut', 'shallot', 'chili', 'coriander', 'lettuce')] },
  { id: 'kai_jiao', mode: 'th', name: 'ไข่เจียวหมูสับ', serve: { coriander: '2 ใบ', cucumber: '4 แผ่น' }, look: ['omelette', '#eeb040'], avoid: ['soy', 'chili_sauce'], always: 'coriander', more: [['cucumber', 'cabbage', 'lettuce', 'long_bean', 'eggplant']], beside: 'ซอสพริก', decoys: ['vinegar', 'lime_juice', 'tamarind', 'palm', 'sesame_oil'], fresh: ['cucumber'],
    slots: {},
    steps: [chop('pork_mince'), chop('cucumber'),
      cook('bowl', ['egg', 'pork_mince'], 'stir', { as: 'ตีไข่กับหมูสับ', n: [5, 10], eggs: [2, 4], sauces: [sauce('ปรุงรสไข่', ['fish', 'pepper', 'oyster'])] }), cook('wok', ['egg_mix'], 'fry', { as: 'ทอดไข่', oil: true }),
      plate('coriander', 'sweet_basil', 'mint', 'fried_garlic', 'lime')] },
  { id: 'massaman', mode: 'th', name: 'แกงมัสมั่น', look: ['soup', '#b5642e'],
    slots: { meat: ['เนื้อสัตว์', 'beef', 'chicken', 'duck', 'pork'], root: ['ของหัว', 'potato', 'sweet_potato', 'pumpkin', 'carrot'] },
    steps: [pick('meat', 'root'), chop('@root'), chop('onion'),
      cook('pot', ['massaman_mix', '@meat', '@root', 'onion', 'peanut'], 'boil', { n: [5, 10], heat: [0, 1], swap: ['onion', 'peanut'], sauces: [sauce('ผัดพริกแกงกับกะทิ', ['curry_mas', 'coconut'], { ref: 'massaman_mix' }), sauce('ปรุงรส', ['tamarind', 'palm', 'fish'], { late: true })] }),
      plate('cashew', 'fried_shallot', 'chili', 'coriander', 'cucumber')] },
  { id: 'mango_rice', mode: 'th', name: 'ข้าวเหนียวมะม่วง', look: ['dessert', '#fbf6e6'], always: 'mung', more: [['mango', 'papaya', 'banana', 'pineapple', 'strawberry']], beside: 'ใบเตย และถ้วยน้ำกะทิ', serve: { mango: '6 ชิ้น' }, spoons: { sugar: [2, 3] }, avoid: ['palm'], decoys: ['milk', 'cream', 'honey', 'syrup', 'butter_melt', 'cocoa'], fresh: ['mango'],
    slots: {}, steps: [cook('pot', ['sticky_rice'], 'steam', { as: 'นึ่งข้าวเหนียว' }),
      cook('pot', ['coco_sauce'], 'stir', { as: 'อุ่นน้ำกะทิ', heat: [0, 1], sauces: [sauce('น้ำกะทิ', ['coconut', 'sugar', 'salt'], { ref: 'coco_sauce' })] }), cook('bowl', ['sticky_rice', 'coco_sauce'], 'stir', { as: 'มูนข้าวตอนร้อนๆ แล้วปิดฝาพักไว้' }), chop('mango', { pieces: 6 }),
      plate('mung', 'sesame', 'mint', 'cashew', 'peanut')] },
  { id: 'kaeng_som', mode: 'th', name: 'แกงส้ม', look: ['soup', '#e07a2a'], avoid: ['curry_sour', 'lime_juice'],
    slots: { sea: ['ปลาหรือซีฟู้ด', 'shrimp', 'salmon', 'squid', 'fish_ball'], veg: ['ผัก', 'papaya', 'long_bean', 'cabbage', 'morning_glory'] },
    steps: [pick('sea', 'veg'), chop('@veg'), chop('shallot'), cook('mortar', ['chili', 'shallot', 'garlic'], 'pound', { as: 'โขลกเครื่องแกง', swap: ['shallot', 'garlic'] }),
      cook('pot', ['stock', 'sour_paste', '@veg', '@sea'], 'boil', { as: 'ต้มแกง', swap: ['@veg', '@sea'], sauces: [sauce('ปรุงรส', ['tamarind', 'fish', 'palm'], { late: true })] }),
      plate('chili', 'boiled_egg', 'fried_chili', 'fried_egg', 'sweet_basil')] },
  { id: 'pad_pakbung', mode: 'th', name: 'ผัดผักไฟแดง', look: ['pakbung', '#7a6a2e'], avoid: ['fish'],
    slots: { veg: ['ผัก', 'morning_glory', 'kale', 'cabbage', 'spinach', 'long_bean'], meat: ['เนื้อสัตว์', 'bacon', 'shrimp', 'pork', 'tofu', 'squid'] },
    steps: [pick('veg', 'meat'), cook('mortar', ['garlic', 'chili'], 'pound', { as: 'บุบพริกกระเทียม', n: [5, 11], swap: ['garlic', 'chili'] }), chop('@veg'),
      cook('wok', ['pounded', '@meat', '@veg', 'sauce_mix'], 'toss', { as: 'ผัดไฟแดง', n: [3, 8], heat: [2, 2], oil: true, swap: ['@veg', 'sauce_mix'], sauces: [sauce('ซอสผัด', ['oyster', 'soy', 'sugar'], { ref: 'sauce_mix' })] }),
      plate('fried_garlic', 'chili', 'pork_rind', 'fried_chili', 'boiled_egg')] },

  // ---- The rest of the world ----
  { id: 'carbonara', mode: 'world', name: 'คาร์โบนารา', look: ['noodle', '#f6dfa0'], avoid: ['cream', 'milk'],
    slots: { noodle: ['เส้น', 'spaghetti', 'macaroni', 'fettuccine', 'penne'], meat: ['เนื้อสัตว์', 'bacon', 'ham', 'sausage'] },
    steps: [pick('noodle', 'meat'), chop('@meat'), chop('garlic'), cook('pot', ['@noodle'], 'boil', { as: 'ลวกเส้น' }), cook('bowl', ['egg'], 'stir', { as: 'ผสมซอสไข่ชีส', eggs: [1, 3], sauces: [sauce('ชีสกับเครื่องปรุง', ['parmesan', 'pepper', 'salt'])] }),
      cook('pan', ['@meat', 'garlic', '@noodle', 'egg_mix'], 'toss', { as: 'คลุกซอส', heat: [0, 1], oil: true, swap: ['@meat', 'garlic'] }), plate('coriander', 'cheese', 'fried_garlic', 'sweet_basil', 'tomato')] },
  { id: 'pizza', mode: 'world', name: 'พิซซ่า', look: ['pizza', '#d9391f'], spoons: { ketchup: [2, 4] },
    slots: { meat: ['เนื้อสัตว์', 'ham', 'bacon', 'sausage', 'shrimp', 'crab'], veg: ['ผัก', 'bell', 'mushroom', 'pineapple', 'onion', 'tomato'] },
    steps: [pick('meat', 'veg'), chop('mozzarella'), chop('@veg'),
      cook('oven', ['dough', 'pizza_sauce', 'mozzarella', '@meat', '@veg'], 'bake', { swap: ['@meat', '@veg'], sauces: [sauce('ซอสพิซซ่า', ['ketchup', 'olive_oil', 'oregano'], { ref: 'pizza_sauce' })] }), plate('sweet_basil', 'olive', 'corn', 'spinach', 'green_chili')] },
  { id: 'burger', mode: 'world', name: 'เบอร์เกอร์', look: ['burger', '#8a4a26'], fresh: ['@top', 'tomato', 'onion'],
    slots: { meat: ['เนื้อเบอร์เกอร์', 'beef_mince', 'chicken_mince', 'pork_mince', 'salmon', 'shrimp'], top: ['ท็อปปิ้ง', 'cheese', 'bacon', 'pineapple', 'fried_egg', 'avocado'] },
    steps: [pick('meat', 'top'), cook('grill', ['@meat', 'bun'], 'flip', { as: 'ย่างเนื้อกับขนมปัง', swap: ['@meat', 'bun'], sauces: [sauce('โรยเนื้อ', ['salt', 'pepper'])] }), chop('tomato'), chop('onion'),
      season('ทาซอส', 'ketchup', 'mayo', 'mustard'), plate('lettuce', 'cucumber', 'olive', 'green_chili', 'spinach')] },
  { id: 'ramen', mode: 'world', name: 'ราเมง', look: ['soup', '#d9a25a'], fresh: ['spring_onion'],
    slots: { meat: ['เนื้อสัตว์', 'chashu', 'chicken', 'beef', 'tofu', 'duck'], veg: ['ผัก', 'corn', 'sprout', 'kimchi', 'cabbage', 'mushroom'] },
    steps: [pick('meat', 'veg'), chop('@meat'), chop('spring_onion'), cook('pot', ['egg_noodle'], 'boil', { as: 'ลวกเส้น' }),
      cook('pot', ['stock', '@meat', '@veg'], 'boil', { as: 'ต้มซุป', swap: ['@meat', '@veg'], sauces: [sauce('ปรุงน้ำซุป', ['miso', 'soy', 'sesame_oil', 'mirin'], { late: true })] }),
      plate('boiled_egg', 'seaweed', 'sesame', 'chili', 'fried_garlic')] },
  { id: 'sushi', mode: 'world', name: 'ซูชิโรล', look: ['sushi', '#fbf8ef'], avoid: ['mirin'], fresh: ['roll'],
    slots: { fish: ['ปลาหรือซีฟู้ด', 'salmon', 'tuna', 'crab', 'shrimp'], fill: ['ไส้', 'avocado', 'cucumber', 'cheese', 'mango', 'carrot'] },
    steps: [pick('fish', 'fill'), cook('bowl', ['rice', 'sushi_vinegar'], 'stir', { as: 'คลุกข้าว', sauces: [sauce('น้ำปรุงข้าว', ['vinegar', 'sugar', 'salt'], { ref: 'sushi_vinegar' })] }), chop('@fill'),
      cook('mat', ['seaweed', 'rice', '@fish', '@fill'], 'roll', { swap: ['@fish', '@fill'] }), chop('roll'), plate('sesame', 'seaweed', 'spring_onion', 'fried_shallot', 'mint')] },
  { id: 'bibimbap', mode: 'world', name: 'บิบิมบับ', look: ['rice', '#fbf8ef'], fresh: ['rice'],
    slots: { meat: ['เนื้อสัตว์', 'beef', 'pork', 'chicken', 'tofu', 'squid'], veg: ['ผัก', 'spinach', 'carrot', 'shiitake', 'mushroom', 'bell'] },
    steps: [pick('meat', 'veg'), chop('@meat'), chop('@veg'), cook('pan', ['@meat', '@veg', 'kimchi'], 'toss', { n: [3, 8], heat: [1, 2], oil: true, swap: ['@veg', 'kimchi'], sauces: [sauce('ปรุงเนื้อ', ['soy', 'sugar'])] }),
      season('ผสมซอสบิบิมบับ', 'gochujang', 'sesame_oil', 'honey'), plate('fried_egg', 'sesame', 'seaweed', 'boiled_egg', 'spring_onion')] },
  { id: 'jp_curry', mode: 'world', name: 'ข้าวแกงกะหรี่ญี่ปุ่น', look: ['side', '#a8641e'], fresh: ['rice'],
    slots: { meat: ['เนื้อสัตว์', 'pork', 'beef', 'chicken', 'shrimp', 'sausage'], root: ['ผัก', 'potato', 'carrot', 'pumpkin', 'purple_eggplant'] },
    steps: [pick('meat', 'root'), chop('@root'), chop('onion'), cook('pot', ['onion', '@meat', '@root', 'stock'], 'boil', { n: [5, 10], heat: [0, 1], swap: ['onion', '@meat'], sauces: [sauce('ละลายผงกะหรี่ ปรุงรส', ['curry_powder', 'soy', 'honey', 'butter_melt'], { late: true })] }), plate('boiled_egg', 'cheese', 'fried_shallot', 'coriander', 'spinach')] },
  { id: 'taco', mode: 'world', name: 'ทาโก้', look: ['taco', '#efc25e'], fresh: ['@top', 'tomato'],
    slots: { meat: ['เนื้อสัตว์', 'beef_mince', 'chicken_mince', 'pork_mince', 'shrimp', 'salmon'], top: ['ท็อปปิ้ง', 'corn', 'avocado', 'cheese', 'pineapple', 'olive'] },
    steps: [pick('meat', 'top'), chop('onion'), cook('pan', ['onion', '@meat'], 'stir', { as: 'ผัดเนื้อ', heat: [1, 2], oil: true, swap: ['onion', '@meat'], sauces: [sauce('เครื่องเทศ', ['chili_flake', 'salt', 'pepper'])] }),
      cook('pan', ['tortilla'], 'flip', { as: 'อุ่นแป้ง' }), chop('tomato'), season('ราดซอส', 'lime_juice', 'chili_sauce'), plate('coriander', 'lettuce', 'green_chili', 'lime', 'spring_onion')] },
  { id: 'pancake', mode: 'world', name: 'แพนเค้ก', look: ['pancake', '#dc9c4a'], avoid: ['butter_melt', 'honey'], fresh: ['@fruit', '@extra'],
    slots: { fruit: ['ผลไม้', 'strawberry', 'banana', 'mango', 'pineapple'], extra: ['ของโรย', 'choco', 'cashew', 'bacon'] },
    steps: [pick('fruit', 'extra'), cook('bowl', ['flour', 'egg'], 'stir', { as: 'ตีแป้ง', n: [5, 10], eggs: [1, 3], swap: ['flour', 'egg'], sauces: [sauce('นมกับน้ำตาล', ['milk', 'sugar', 'salt'])] }),
      cook('pan', ['butter', 'batter'], 'flip', { as: 'ทอดแพนเค้ก' }), chop('@fruit'), season('ราดหน้า', 'syrup'), plate('mint', 'butter', 'blueberry', 'peanut')] },
  { id: 'steak', mode: 'world', name: 'สเต๊ก', look: ['steak', '#6a2e1e'], avoid: ['butter_melt', 'milk'], decoys: ['mayo', 'chili_sauce', 'mirin', 'sesame_oil', 'curry_powder', 'chili_flake', 'dark_soy', 'oyster'], always: 'rosemary', beside: 'กระเทียมที่ย่างไว้',
    slots: {},
    steps: [rub('ปรุงรสเนื้อ', 'beef', 'salt', 'pepper', 'olive_oil'), chop('garlic', { crush: true }),
      cook('pan', ['beef'], 'sear', { as: 'ย่างสเต๊ก', heat: [1, 1], hot: 2 }), cook('pan', ['garlic', 'rosemary', 'butter'], 'baste', { as: 'ราดเนย', heat: null, any: true, stays: true }),
      cook('tray', [], 'rest', { as: 'พักเนื้อ', heat: null }),
      cook('pan', ['stock', 'sauce_mix'], 'stir', { as: 'ทำซอสสเต๊ก', sauces: [sauce('ซอสสเต๊ก', [], { ref: 'sauce_mix', pick: Object.entries(STEAK_SAUCES).map(([id, v]) => ({ id, title: v.title, ids: v.ids })) })] }),
      chop('beef', { cooked: true }), plate('rosemary', 'tomato', 'lettuce', 'lime', 'coriander')] },
  { id: 'mapo', mode: 'world', name: 'เต้าหู้ผัดเสฉวน', look: ['side', '#b8301a'], fresh: ['spring_onion'],
    slots: { mince: ['เนื้อสัตว์', 'pork_mince', 'beef_mince', 'chicken_mince', 'shrimp', 'shiitake'], veg: ['ผัก', 'peas', 'mushroom', 'purple_eggplant', 'baby_corn'] },
    steps: [pick('mince', 'veg'), chop('tofu'), chop('spring_onion'),
      cook('wok', ['garlic', '@mince', 'sauce_mix', 'tofu', '@veg'], 'toss', { n: [3, 8], oil: true, swap: ['tofu', '@veg'], sauces: [sauce('ซอสเสฉวน', ['doubanjiang', 'soy', 'sugar', 'sesame_oil'], { ref: 'sauce_mix' })] }), plate('chili', 'peanut', 'fried_chili', 'coriander', 'sesame')] },
];

export const dishById = (id) => DISHES.find((d) => d.id === id);
/** The dishes that are finished and can be chosen. The others wait in the list until they have been checked one by one. */
export const READY = ['somtam', 'khao_pad', 'steak', 'krapao', 'tomyum', 'mango_rice', 'kai_jiao', 'padthai', 'padthai_river'];
export const readyFor = (mode) => { const l = dishesFor(mode).filter((d) => READY.includes(d.id)); return l.length ? l : READY.map(dishById); };
export const dishesFor = (mode) => (mode === 'mix' ? DISHES : DISHES.filter((d) => d.mode === mode));
