# โมเดลทั้งหมดในเกม

- ไฟล์ที่เกมใช้จริงอยู่ใน [public/models](public/models) (.glb 143 ไฟล์, ลายผิว .webp 31 ไฟล์)
- โหลดทั้งชุด: กด Code → Download ZIP ในหน้าแรกของ repo
- ต้นฉบับมาจากเว็บแจกโมเดล ย่อขนาดและปรับสีใน Blender ด้วยสคริปต์ใน [tools/blender](tools/blender)
- ปั้นเองทั้งชิ้น: `spring_onion.glb` และ `chinese_sausage.glb` ([made_d4.py](tools/blender/made_d4.py)) เพราะหาโมเดลที่ใช้ได้ไม่เจอ
- โมเดล CC BY ต้องให้เครดิตผู้ทำเสมอ ห้ามลบหน้าเครดิตในเกม (`public/js/credits.js`)
- ไฟล์รวม `cook-duo-models.blend` (430 MB) ใหญ่เกินที่ GitHub รับ (100 MB ต่อไฟล์) จึงไม่ได้อยู่ใน repo

## ไฟล์ .glb

| ไฟล์ | ขนาด |
|---|---|
| [asparagus.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/asparagus.glb) | 91 KB |
| [avocado.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/avocado.glb) | 109 KB |
| [b_can.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_can.glb) | 111 KB |
| [b_carton.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_carton.glb) | 68 KB |
| [b_champignon.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_champignon.glb) | 277 KB |
| [b_chef.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_chef.glb) | 223 KB |
| [b_crock.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_crock.glb) | 87 KB |
| [b_cutlery.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_cutlery.glb) | 197 KB |
| [b_grill.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_grill.glb) | 701 KB |
| [b_hot.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_hot.glb) | 85 KB |
| [b_jar.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_jar.glb) | 105 KB |
| [b_jar2.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_jar2.glb) | 81 KB |
| [b_knife.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_knife.glb) | 93 KB |
| [b_paddle.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_paddle.glb) | 104 KB |
| [b_pan.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_pan.glb) | 258 KB |
| [b_pet.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_pet.glb) | 74 KB |
| [b_prawn.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_prawn.glb) | 494 KB |
| [b_ribeye.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_ribeye.glb) | 286 KB |
| [b_shaker.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_shaker.glb) | 83 KB |
| [b_soy.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_soy.glb) | 109 KB |
| [b_spoon.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_spoon.glb) | 151 KB |
| [b_square.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_square.glb) | 103 KB |
| [b_squeeze.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/b_squeeze.glb) | 65 KB |
| [b_tongs.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_tongs.glb) | 224 KB |
| [b_tray.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_tray.glb) | 81 KB |
| [b_turner.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_turner.glb) | 244 KB |
| [b_tybowl.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_tybowl.glb) | 340 KB |
| [b_woodbowl.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_woodbowl.glb) | 52 KB |
| [baby_corn.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/baby_corn.glb) | 467 KB |
| [baby_corn_bit.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/baby_corn_bit.glb) | 76 KB |
| [bacon.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/bacon.glb) | 69 KB |
| [banana.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/banana.glb) | 125 KB |
| [basil.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/basil.glb) | 205 KB |
| [beef.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/beef.glb) | 73 KB |
| [bell.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/bell.glb) | 56 KB |
| [blueberry.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/blueberry.glb) | 37 KB |
| [board.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/board.glb) | 330 KB |
| [broccoli3.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/broccoli3.glb) | 457 KB |
| [bun.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/bun.glb) | 138 KB |
| [butter.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/butter.glb) | 37 KB |
| [cabbage.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/cabbage.glb) | 88 KB |
| [carrot.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/carrot.glb) | 158 KB |
| [cashew.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/cashew.glb) | 51 KB |
| [chashu.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chashu.glb) | 34 KB |
| [cheese.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/cheese.glb) | 84 KB |
| [cherry.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/cherry.glb) | 296 KB |
| [chicken.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chicken.glb) | 451 KB |
| [chili_fried.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chili_fried.glb) | 87 KB |
| [chili_green.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chili_green.glb) | 94 KB |
| [chili_red.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chili_red.glb) | 95 KB |
| [chinese_sausage.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chinese_sausage.glb) | 251 KB |
| [choco.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/choco.glb) | 41 KB |
| [chopsticks.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/chopsticks.glb) | 65 KB |
| [coriander.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/coriander.glb) | 128 KB |
| [coriander_leaf.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/coriander_leaf.glb) | 75 KB |
| [corn.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/corn.glb) | 137 KB |
| [crab.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/crab.glb) | 61 KB |
| [cucumber.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/cucumber.glb) | 50 KB |
| [cucumber_slice.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/cucumber_slice.glb) | 179 KB |
| [dough.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/dough.glb) | 32 KB |
| [duck.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/duck.glb) | 123 KB |
| [egg.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/egg.glb) | 45 KB |
| [egg_half.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/egg_half.glb) | 27 KB |
| [eggplant.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/eggplant.glb) | 51 KB |
| [fish_ball.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/fish_ball.glb) | 16 KB |
| [flat_mound.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/flat_mound.glb) | 421 KB |
| [fried_egg.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/fried_egg.glb) | 19 KB |
| [fried_garlic.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/fried_garlic.glb) | 202 KB |
| [fried_shallot.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/fried_shallot.glb) | 279 KB |
| [galangal.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/galangal.glb) | 136 KB |
| [garlic.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/garlic.glb) | 191 KB |
| [ham.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/ham.glb) | 362 KB |
| [kale.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/kale.glb) | 125 KB |
| [kale_leaf.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/kale_leaf.glb) | 91 KB |
| [krapao_egg.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/krapao_egg.glb) | 946 KB |
| [lemon_leaf.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/lemon_leaf.glb) | 42 KB |
| [lemongrass.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/lemongrass.glb) | 25 KB |
| [lettuce.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/lettuce.glb) | 250 KB |
| [lime.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/lime.glb) | 386 KB |
| [lime_half.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/lime_half.glb) | 451 KB |
| [long_bean.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/long_bean.glb) | 12 KB |
| [macaroni.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/macaroni.glb) | 44 KB |
| [mango.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/mango.glb) | 55 KB |
| [mince.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/mince.glb) | 164 KB |
| [mint.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/mint.glb) | 126 KB |
| [morning_glory.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/morning_glory.glb) | 71 KB |
| [morning_glory_leaf.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/morning_glory_leaf.glb) | 24 KB |
| [mozzarella.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/mozzarella.glb) | 17 KB |
| [mozzarella_cut.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/mozzarella_cut.glb) | 15 KB |
| [mushroom.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/mushroom.glb) | 60 KB |
| [napa.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/napa.glb) | 210 KB |
| [noodle_flat.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/noodle_flat.glb) | 157 KB |
| [noodle_thin.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/noodle_thin.glb) | 184 KB |
| [olive.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/olive.glb) | 20 KB |
| [onion.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/onion.glb) | 277 KB |
| [papaya.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/papaya.glb) | 65 KB |
| [paste.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/paste.glb) | 196 KB |
| [peanut.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/peanut.glb) | 69 KB |
| [peas.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/peas.glb) | 77 KB |
| [penne.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/penne.glb) | 32 KB |
| [pepper_sauce.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/pepper_sauce.glb) | 218 KB |
| [pineapple.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/pineapple.glb) | 233 KB |
| [pork2.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/pork2.glb) | 48 KB |
| [pork_rind.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/pork_rind.glb) | 66 KB |
| [potato.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/potato.glb) | 56 KB |
| [prawn_whole.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/prawn_whole.glb) | 297 KB |
| [pumpkin.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/pumpkin.glb) | 76 KB |
| [purple_eggplant.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/purple_eggplant.glb) | 56 KB |
| [ramekin.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/ramekin.glb) | 99 KB |
| [rice.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/rice.glb) | 206 KB |
| [rice_mound.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/rice_mound.glb) | 720 KB |
| [b_river_prawn.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_river_prawn.glb) | 2706 KB |
| [b_claw.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/b_claw.glb) | 78 KB |
| [river_cut.webp](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/river_cut.webp) | 72 KB |
| [roll.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/roll.glb) | 210 KB |
| [rosemary_cut.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/rosemary_cut.glb) | 370 KB |
| [salmon.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/salmon.glb) | 63 KB |
| [sausage.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/sausage.glb) | 33 KB |
| [seaweed.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/seaweed.glb) | 29 KB |
| [sesame.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/sesame.glb) | 225 KB |
| [shallot.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/shallot.glb) | 91 KB |
| [shiitake.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/shiitake.glb) | 75 KB |
| [shrimp.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/shrimp.glb) | 95 KB |
| [shrimp_bit.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/shrimp_bit.glb) | 263 KB |
| [slate.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/slate.glb) | 321 KB |
| [spears.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/spears.glb) | 522 KB |
| [spinach.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/spinach.glb) | 55 KB |
| [spinach_leaf.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/spinach_leaf.glb) | 29 KB |
| [spring_onion.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/spring_onion.glb) | 227 KB |
| [sprout.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/sprout.glb) | 18 KB |
| [squid.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/squid.glb) | 101 KB |
| [squid_ring.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/squid_ring.glb) | 26 KB |
| [strawberry.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/strawberry.glb) | 116 KB |
| [sweet_basil.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/sweet_basil.glb) | 76 KB |
| [sweet_basil_leaf.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/sweet_basil_leaf.glb) | 35 KB |
| [sweet_potato.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/sweet_potato.glb) | 85 KB |
| [thin_mound.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/thin_mound.glb) | 473 KB |
| [toast.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/toast.glb) | 123 KB |
| [toasted_rice.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/toasted_rice.glb) | 222 KB |
| [tofu.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/tofu.glb) | 25 KB |
| [tomato.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/tomato.glb) | 382 KB |
| [tomato_slice.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/tomato_slice.glb) | 191 KB |
| [tomato_wedge.glb](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/tomato_wedge.glb) | 116 KB |
| [tortilla.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/tortilla.glb) | 26 KB |
| [tuna.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/tuna.glb) | 85 KB |
| [udon.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/udon.glb) | 102 KB |
| [udon_mound.glb](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/udon_mound.glb) | 365 KB |

## ลายผิว .webp

[knife_wood.webp](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/knife_wood.webp) · [plank_dif.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/plank_dif.webp) · [plank_nor.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/plank_nor.webp) · [plank_rou.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/plank_rou.webp) · [prawn.webp](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/prawn.webp) · [prawn_n.webp](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/prawn_n.webp) · [t_beef.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_beef.webp) · [t_cabbage.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_cabbage.webp) · [t_carrot.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_carrot.webp) · [t_chicken.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_chicken.webp) · [t_cucumber.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_cucumber.webp) · [t_duck.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_duck.webp) · [t_galangal.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_galangal.webp) · [t_ham.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_ham.webp) · [t_lime.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_lime.webp) · [t_mango.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_mango.webp) · [t_onion.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_onion.webp) · [t_papaya.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_papaya.webp) · [t_pork.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_pork.webp) · [t_potato.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_potato.webp) · [t_pumpkin.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_pumpkin.webp) · [t_salmon.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_salmon.webp) · [t_shallot.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_shallot.webp) · [t_strawberry.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_strawberry.webp) · [t_sweet_potato.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_sweet_potato.webp) · [t_toast.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_toast.webp) · [t_tuna.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/t_tuna.webp) · [wood_dif.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/wood_dif.webp) · [wood_nor.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/wood_nor.webp) · [wood_rou.webp](https://github.com/Pungpond28/game_cook_2_player/blob/main/public/models/wood_rou.webp) · [x_tomato.webp](https://github.com/Pungpond28/game_cook_2_player/blob/feat/wok-hei-v2/public/models/x_tomato.webp)

## ต้นฉบับและเครดิต (101 รายการ)

| ชื่อ | ผู้ทำ | ลิงก์ | สัญญาอนุญาต |
|---|---|---|---|
| egg | 16874uy | https://sketchfab.com/3d-models/7507b8a916dc410eb94113c18b95a448 | CC BY 4.0 |
| Peas | aashwini381 | https://sketchfab.com/3d-models/25d4b7e3392444ce9fdadb2e22b4f7e9 | CC BY 4.0 |
| Cote de boeuf | alban | https://sketchfab.com/3d-models/8e2a4923a1064dd5abf1fd93e4878910 | CC BY 4.0 |
| FRIED EGG PBR \| GAME ASSET | ANCAP Assets | https://sketchfab.com/3d-models/8de2390c67b84532bd2b25318f656b99 | CC BY 4.0 |
| 211209- Cuisine | Andykk | https://sketchfab.com/3d-models/d8400af940bc4bfe8d172d8fe0b3cca3 | CC BY 4.0 |
| Hard Boiled Egg Cooking Set | AnxiousMoon | https://sketchfab.com/3d-models/25930d5259ad4402a29e84a00126c54d | CC BY 4.0 |
| F020 Lettuce | bimage | https://sketchfab.com/3d-models/0e3052b91eab49899344154d60d16bc1 | CC BY 4.0 |
| Simple Chocolate Bar | Blender3D | https://sketchfab.com/3d-models/6e9c67e3adc345a4b12d0e4f825851a2 | CC BY 4.0 |
| Simple Potato | Blender3D | https://sketchfab.com/3d-models/62682d8843bc4e0bb7c15dc998d4e638 | CC BY 4.0 |
| cheese wedge | czernobog | https://sketchfab.com/3d-models/5167e6bba94a4c09b4d780f625bceeda | CC BY 4.0 |
| Roast chicken | daidaiaoko | https://sketchfab.com/3d-models/004fb4d72f6c4e55a15b9025a868d1a3 | CC BY 4.0 |
| Basil | fakefurfetishferre | https://sketchfab.com/3d-models/24eb04654284458e9668b49a706ee16e | CC BY 4.0 |
| CC0 ヨシエビ 🦐 ♂ Greasyback Shrimp, M. ensis | ffishAsia-and-floraZia | https://sketchfab.com/3d-models/8680087cf63643f48b6de895ca288df6 | CC0 |
| Strawberry | gelmi.com.br | https://sketchfab.com/3d-models/dd6a424807614544835c8cc4529d6f0d | CC BY 4.0 |
| Gourmet Blueberry | inciprocal | https://sketchfab.com/3d-models/62f6c6368c484dd6a85a2a162133d2e0 | CC BY 4.0 |
| Bacon | Jeremy E. Grayson | https://sketchfab.com/3d-models/7a515b7cc7c0480facd94209b27e40a9 | CC BY 4.0 |
| Egg | joe_carrot | https://sketchfab.com/3d-models/c46d64155bae47d4a0888cdfcf8c27dc | CC BY 4.0 |
| Sushi roll | Just8 | https://sketchfab.com/3d-models/2d5107a9476d47a0b27c17f589836133 | CC BY 4.0 |
| Sausage | kaaa | https://sketchfab.com/3d-models/813ff0eecb6c499286f15f00795f2ed8 | CC BY 4.0 |
| 11th — MEAT (week 2: Food & Treats) | Kostroman | https://sketchfab.com/3d-models/a354973dd4104388ad28d4c0da7c2f2b | CC BY 4.0 |
| Salmon Sushi - Free Giveaway | KugatsuT | https://sketchfab.com/3d-models/c9eb1731c35d4f1bacdb832fcb51f775 | CC BY 4.0 |
| Pineapple | Lassi Kaukonen | https://sketchfab.com/3d-models/3debe241ac7e401aa36ae944daa1708e | CC BY 4.0 |
| Red onion | Lassi Kaukonen | https://sketchfab.com/3d-models/2e546b2c6a4c4e698fa203c7302ea3a6 | CC BY 4.0 |
| Pumpkin | Maurice Svay | https://sketchfab.com/3d-models/5866a5b13bac4a01918d2b1eb80ad2ff | CC BY 4.0 |
| Mushroom (Game Ready / 2K PBR) | Meerschaum Digital | https://sketchfab.com/3d-models/da313f2d188a44b18cfedfe28012d436 | CC BY 4.0 |
| Red Pepper | meerschaumdigital | https://sketchfab.com/3d-models/ea9f3e4b09d048988864d6d373567b9b | CC BY 4.0 |
| Garlic (Game Ready / 2K PBR) | meerschaumdigital | https://sketchfab.com/3d-models/65c61cd8b9be4d7eb66c201833cb7765 | CC BY 4.0 |
| Red Bell Pepper | meerschaumdigital | https://sketchfab.com/3d-models/7dceb5e3fa574027b6b8c6ffff8c980c | CC BY 4.0 |
| Cabbage | meerschaumdigital | https://sketchfab.com/3d-models/654306fc3ae344c7b9e7a9a40faca45b | CC BY 4.0 |
| Eggplant (Game Ready / 2K PBR) | meerschaumdigital | https://sketchfab.com/3d-models/334a3ab0383f49d1bd34575a36ddf4d6 | CC BY 4.0 |
| Carrot | meerschaumdigital | https://sketchfab.com/3d-models/4cfcef5d26834657a0e1204d2ff32523 | CC BY 4.0 |
| Cucumber (Game Ready / 2K PBR) | meerschaumdigital | https://sketchfab.com/3d-models/389e61e3fd1e4eacad0000f2e7c31f83 | CC BY 4.0 |
| Mango | meerschaumdigital | https://sketchfab.com/3d-models/e5fd174d7a2e4ac894e3e69a4550d1e2 | CC BY 4.0 |
| Mushroom (Game Ready / 2K PBR) | meerschaumdigital | https://sketchfab.com/3d-models/155b0d74385347a0ada78e8b3492fe87 | CC BY 4.0 |
| Tomato 2 | Moshe Caine | https://sketchfab.com/3d-models/201d42a9e5e54f1b836eff39a892ed88 | CC BY 4.0 |
| Meat | mtaesiri | https://sketchfab.com/3d-models/55a5a5afa9ce4a13acb14f52638f8fab | CC BY 4.0 |
| Toro sushi | Nestaeric | https://sketchfab.com/3d-models/14d73356e0484cc1936680b4b2a87cd5 | CC BY 4.0 |
| Carica papaya | openseedspace | https://sketchfab.com/3d-models/baf9b8057b5e4f2fbb4fd9299c624fd5 | CC BY 4.0 |
| Pork chop | pooiloui2 | https://sketchfab.com/3d-models/522f068840be4b31b0a1b43a5e73ee31 | CC BY 4.0 |
| Frankfurter | pooiloui2 | https://sketchfab.com/3d-models/1042b9b3532444c4bd17f7d25a68adc1 | CC BY 4.0 |
| Leek | sharkbitestudios | https://sketchfab.com/3d-models/f04ab1e3e07f42c799c9415a4767fec9 | CC BY 4.0 |
| Sliced Bread | SmallpolyArt | https://sketchfab.com/3d-models/5e8f3d6175d24aab97266f0cad5f1b7f | CC BY 4.0 |
| Peanut | yanix | https://sketchfab.com/3d-models/4a80c69306934bb39902451651d837d8 | CC BY 4.0 |
| Lemon Leaf | YouniqueĪdeaStudio | https://sketchfab.com/3d-models/0ecdce2705c649638c7d4d791899e1bd | CC BY 4.0 |
| Mint with lebel | Zinaida.Kovrova | https://sketchfab.com/3d-models/1700ea2c98e847aaba1e810510e699e0 | CC BY 4.0 |
| Cashew | ScanSource 3D | https://sketchfab.com/3d-models/886580e057f442de8d662c57e8aab76d | CC BY 4.0 |
| Asparago | ale5sia | https://sketchfab.com/3d-models/fa24dafc04ef4d8a81e0f3fe22512264 | CC BY 4.0 |
| LeafSet005, 018, 022, 023, 025 | ambientCG | https://ambientcg.com/list?q=LeafSet | CC0 |
| FoodCrossSectionSet001, 002 | ambientCG | https://ambientcg.com/list?q=FoodCrossSection | CC0 |
| Rock035 (ผิวจานหิน rock*.webp) | ambientCG | https://ambientcg.com/view?id=Rock035 | CC0 |
| Chopsticks | IronEqual | https://sketchfab.com/3d-models/68c4352aba1c4301ab409c15ce41ac66 | CC BY 4.0 |
| PB121 Butter Mid | SCANIMAT | https://sketchfab.com/3d-models/291b81868a8d4f97beffc64cb9eed6d3 | CC BY 4.0 |
| Corn | tsutomu.saito | https://sketchfab.com/3d-models/2cb1ab1a393448e1ace72808c5b1d505 | CC BY 4.0 |
| Red Chilli  - 3d Scan -  #AgisoftNatureChallenge | Muhammad Azim | https://sketchfab.com/3d-models/92b1bb0824ab4a238c5ec899729067b8 | CC BY 4.0 |
| Olive oil bottle | gaminglikewither25 | https://sketchfab.com/3d-models/786b8534b7cb4ea396cc43c710211169 | CC BY 4.0 |
| Sriracha Hot Sauce | Madelyn3D | https://sketchfab.com/3d-models/89dd128ee33b4ae989bc5dc19b5b19ab | CC BY 4.0 |
| Beer Bottle | gelmi.com.br | https://sketchfab.com/3d-models/c3de7f8b092e4092aef14d4ffc9fac7f | CC BY 4.0 |
| Sauce tube | FractDesign | https://sketchfab.com/3d-models/cf65387a4f7743d9821bda71dd73ecf4 | CC BY 4.0 |
| Glass Food Sauce Jar | firstprospect | https://sketchfab.com/3d-models/cbca3d340b7f4288892c4e0a2ca65fd7 | CC BY 4.0 |
| jam jar | Shrimp_Boy | https://sketchfab.com/3d-models/4e43eb29aa144bdbada1ec500d218a81 | CC BY 4.0 |
| Salt Shaker | swill98 | https://sketchfab.com/3d-models/c994f981028e4c4187d666e7c2620e4a | CC BY 4.0 |
| Empty Tin Cans (Open and Closed) | ADHDeveloper | https://sketchfab.com/3d-models/0f1c9ac6b35c4ad2a5e5aa2c43f7e3fa | CC BY 4.0 |
| Oatmilk - Simple Paper Drink Carton | Marc Sawyer | https://sketchfab.com/3d-models/fc0079078ca74c919b803ae4bace6fdc | CC BY 4.0 |
| Milk Bottle | Rasyinggan 3D | https://sketchfab.com/3d-models/4ccf0fa531124ac29b4c8173471f8e1b | CC BY 4.0 |
| Dark Wooden Planks | Poly Haven | https://polyhaven.com/a/dark_wooden_planks | CC0 |
| Wok Turner: Class Kitchenware | epaskach | https://sketchfab.com/3d-models/b7e62bde286047c0a769a3ea6bd3f19b | CC BY 4.0 |
| SUDIP | eeelabvisual | https://sketchfab.com/3d-models/89038877d06448f398c066b1b93228c2 | CC BY 4.0 |
| Chef's knife | Davide Specchi | https://sketchfab.com/3d-models/85ededce157545e68e51fa87768a08cb | CC BY 4.0 |
| CC0 クマエビ Green Tiger Prawn, P. semisulcatus | ffish.asia / floraZia.com | https://sketchfab.com/3d-models/af273265e0324bc4a645ebad96c254df | CC0 |
| tomato | B.F.C | https://sketchfab.com/3d-models/e1b22565fc6942a2866bdf8b51cf567a | CC BY 4.0 |
| Tomato | Businessuse | https://sketchfab.com/3d-models/a201548833ce422aa70d4685f6403e2d | CC BY 4.0 |
| Red Chili Pepper | kabage | https://sketchfab.com/3d-models/220d80c0d9a9402aabfe945982251ad6 | CC BY 4.0 |
| Slate Board | pablorsuarez | https://sketchfab.com/3d-models/66d75a0df7fa49fa8c915205c195922d | CC BY 4.0 |
| Small Black Bowl | kons127 | https://sketchfab.com/3d-models/50dfa773d29448519cc9a5fc9274ebfb | CC BY 4.0 |
| Broccoli (3d Scan) | E.Uralsky | https://sketchfab.com/3d-models/0acdfc046a5149cc890c992da89b48c0 | CC BY 4.0 |
| Cherry Tomato | Moshe Caine | https://sketchfab.com/3d-models/01e9b3bcc92545f1a2fd713c11cbc4c9 | CC BY 4.0 |
| Gourmet Steak Dinner on Wooden Board | Realidad Aumentada Empezando Desde Cero | https://sketchfab.com/3d-models/c2f0832441294260ac51633c93a05b55 | CC BY 4.0 |
| Clean Chef / Kitchen Knife | JackofSpades261 | https://sketchfab.com/3d-models/clean-chef-kitchen-knife-8706b77d20cf44169371de9e36fc6cda | CC BY 4.0 |
| Cucumber combo | Lassi Kaukonen | https://sketchfab.com/3d-models/c5a247bf34164578a03cca7649e9b8a9 | CC BY 4.0 |
| Yellow Onion | Kuutti Siitonen (Poly Haven) | https://polyhaven.com/a/yellow_onion | CC0 |
| Food Lime 01 | Oliver Harries (Poly Haven) | https://polyhaven.com/a/food_lime_01 | CC0 |
| FoodCrossSectionSet002 | ambientCG | https://ambientcg.com/view?id=FoodCrossSectionSet002 | CC0 |
| FoodCrossSectionSet001 | ambientCG | https://ambientcg.com/view?id=FoodCrossSectionSet001 | CC0 |
| Lime slices.jpg | Wikimedia Commons | https://commons.wikimedia.org/wiki/File:Lime_slices.jpg | CC0 |
| Florence Steak | Alejandro Soriano | https://sketchfab.com/3d-models/ba324110e80b4ada8da103497040a9b0 | CC BY 4.0 |
| Florence Steak - Fiorentina bistecca | Shahriar Shahrabi | https://sketchfab.com/3d-models/969285ae788c41cd914387cecf088708 | CC BY 4.0 |
| SilverCrest Panini/Grill machine | Loïc ALIX | https://sketchfab.com/3d-models/fcd515ee2cb5429191ba83fbecec375e | CC BY 4.0 |
| Côte de boeuf - prime rib | alban | https://sketchfab.com/3d-models/eb447af370b94ce5b3faf6206fe8594f | CC BY 4.0 |
| simple frying pan | The Exceptionist | https://sketchfab.com/3d-models/b78c91a755b042059c68df4b655fec40 | CC BY 4.0 |
| Cutting Board Asset (ver.2) | Kless | https://sketchfab.com/3d-models/c9094bfe4777461db55adcd323cceb60 | CC BY 4.0 |
| Tongs | AtandMi | https://sketchfab.com/3d-models/74f71d92c648446a8b9f4089bb440f4e | CC BY 4.0 |
| Metal cutlery | Okayest | https://sketchfab.com/3d-models/8f59435c14c74e9dbe82a4c488882df9 | CC BY 4.0 |
| fried eggs | truekit | https://sketchfab.com/3d-models/b5526cdddd194459be920b866b481cf9 | CC BY 4.0 |
| Macrobrachium Rosenbergii | BlueMesh | https://sketchfab.com/3d-models/fbeca11a9b524df0b43f341d4152cc69 | CC BY 4.0 |
| Matte blue pasta bowl - Free 3D Model | Horrd | https://sketchfab.com/3d-models/a4dd188c98044635a3655ecd34a9aacf | CC BY 4.0 |
| Mushrooms sliced (champignons) | shipscaptain | https://sketchfab.com/3d-models/b5cc8672d0b74474b783113699573a8a | CC BY 4.0 |
| Wooden Spoon | Poly Haven | https://polyhaven.com/a/wooden_spoon | CC0 |
| Clay Plaster | Poly Haven | https://polyhaven.com/a/clay_plaster | CC0 |
| Metal Plate 02 | Poly Haven | https://polyhaven.com/a/metal_plate_02 | CC0 |
| Ceramic Pot | Poly Haven | https://polyhaven.com/a/ceramic_pot | CC0 |
| Carved Wooden Plate | Poly Haven | https://polyhaven.com/a/carved_wooden_plate | CC0 |

## ของที่สร้างด้วยโค้ด (ไม่มีไฟล์โมเดล)

เส้นก๋วยเตี๋ยวและเส้นอื่นๆ ไข่เจียว มะเขือเปราะ แป้งทาโก้ กระทะ หม้อ ครก เตา จาน และโต๊ะ อยู่ใน `public/js/models.js`, `china.js`, `omelet.js`
