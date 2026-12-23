import json
O='E:/Model/cook-duo-models/objaverse/'
json.dump([dict(id=k,src=O+k+'.glb',list=1) for k in 'corn pumpkin salmon shrimp scallion egg_set dough napa butter_ch lettuce_head tuna_sushi mint lemon_leaf basil peas coconut'.split()],open('jl.json','w'))
