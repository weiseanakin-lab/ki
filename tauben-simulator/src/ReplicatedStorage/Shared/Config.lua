-- Shared game configuration. Required by both server and client.
local Config = {}

Config.SectionLength = 40 -- studs per world section in the long corridor
Config.CorridorStartZ = 400 -- corridor begins at this Z, worlds go +Z
Config.IslandSpacing = 400 -- distance between per-player islands on X
Config.MaxInventory = 200

Config.Training = {
	BaseCost = 40,
	BaseGain = 2,
	MaxLevel = 30, -- safety cap, costs/gain keep doubling per level
}

function Config.TrainingCost(level) -- level = already purchased upgrades (0-based)
	return Config.Training.BaseCost * (2 ^ level)
end

function Config.TrainingGain(level)
	return Config.Training.BaseGain * (2 ^ level)
end

Config.Rarities = {
	{ Name = "Common", Color = Color3.fromRGB(200, 200, 200), Cps = 1, Weight = 100 },
	{ Name = "Uncommon", Color = Color3.fromRGB(80, 220, 120), Cps = 2, Weight = 35 },
	{ Name = "Rare", Color = Color3.fromRGB(80, 150, 255), Cps = 5, Weight = 12 },
	{ Name = "Epic", Color = Color3.fromRGB(170, 90, 255), Cps = 12, Weight = 4 },
	{ Name = "Legendary", Color = Color3.fromRGB(255, 170, 40), Cps = 30, Weight = 1.2 },
	{ Name = "Mythic", Color = Color3.fromRGB(255, 70, 90), Cps = 70, Weight = 0.35 },
	{ Name = "Secret", Color = Color3.fromRGB(255, 215, 0), Cps = 160, Weight = 0.06 },
}

Config.Variants = {
	{ Name = "Normal", Weight = 92, CpsMult = 1 },
	{ Name = "Gold", Weight = 6, CpsMult = 2, Color = Color3.fromRGB(255, 210, 60) },
	{ Name = "Diamant", Weight = 2, CpsMult = 5, Color = Color3.fromRGB(90, 200, 255) },
}

Config.Worlds = {
	{ Name = "Gruene Wiese", Ground = Color3.fromRGB(110, 190, 90), Accent = Color3.fromRGB(70, 140, 60), Names = { "Karl", "Emma", "Berti", "Lotta", "Fred" } },
	{ Name = "Sommerwelt", Ground = Color3.fromRGB(240, 210, 90), Accent = Color3.fromRGB(250, 160, 60), Names = { "Sonny", "Maya", "Rio", "Sunny", "Pia" } },
	{ Name = "Schneewelt", Ground = Color3.fromRGB(235, 245, 255), Accent = Color3.fromRGB(170, 205, 235), Names = { "Flocke", "Snowy", "Winter", "Alba", "Niv" } },
	{ Name = "Herbstwelt", Ground = Color3.fromRGB(200, 130, 60), Accent = Color3.fromRGB(160, 80, 40), Names = { "Herbst", "Rusty", "Amber", "Falco", "Bruno" } },
	{ Name = "Dschungelwelt", Ground = Color3.fromRGB(40, 140, 70), Accent = Color3.fromRGB(20, 100, 50), Names = { "Junior", "Kaka", "Mango", "Tiko", "Verde" } },
	{ Name = "Vulkanwelt", Ground = Color3.fromRGB(90, 50, 45), Accent = Color3.fromRGB(240, 90, 30), Names = { "Ash", "Ember", "Vulca", "Pyro", "Cinder" } },
	{ Name = "Dinosaurierwelt", Ground = Color3.fromRGB(120, 150, 70), Accent = Color3.fromRGB(90, 110, 50), Names = { "Rex", "Dino", "Trike", "Raptor", "Fossil" } },
	{ Name = "Nachtwelt", Ground = Color3.fromRGB(25, 30, 60), Accent = Color3.fromRGB(60, 70, 130), Names = { "Luna", "Nyx", "Shadow", "Momo", "Darko" } },
	{ Name = "Eiswelt", Ground = Color3.fromRGB(170, 220, 245), Accent = Color3.fromRGB(120, 180, 220), Names = { "Glace", "Ice", "Frost", "Sleet", "Bora" } },
	{ Name = "Wuestenwelt", Ground = Color3.fromRGB(225, 195, 130), Accent = Color3.fromRGB(200, 160, 90), Names = { "Sahra", "Dune", "Mirage", "Zeno", "Sand" } },
	{ Name = "Pilzwelt", Ground = Color3.fromRGB(150, 110, 160), Accent = Color3.fromRGB(220, 90, 120), Names = { "Mush", "Spore", "Fungi", "Myco", "Lila" } },
	{ Name = "Unterwasserwelt", Ground = Color3.fromRGB(40, 110, 160), Accent = Color3.fromRGB(60, 180, 190), Names = { "Bubbles", "Nemo", "Aqua", "Marina", "Splash" } },
	{ Name = "Kristallwelt", Ground = Color3.fromRGB(140, 190, 220), Accent = Color3.fromRGB(190, 140, 255), Names = { "Crystal", "Shard", "Prisma", "Glimmer", "Quartz" } },
	{ Name = "Wolkenwelt", Ground = Color3.fromRGB(240, 240, 250), Accent = Color3.fromRGB(200, 210, 235), Names = { "Cloud", "Nimbus", "Cirro", "Stratus", "Misty" } },
	{ Name = "Geisterwelt", Ground = Color3.fromRGB(70, 75, 90), Accent = Color3.fromRGB(150, 255, 220), Names = { "Ghost", "Wisp", "Spook", "Ecto", "Phantom" } },
	{ Name = "Magische Welt", Ground = Color3.fromRGB(120, 70, 170), Accent = Color3.fromRGB(255, 120, 220), Names = { "Magic", "Wanda", "Spark", "Mystic", "Arcana" } },
	{ Name = "Weltraumwelt", Ground = Color3.fromRGB(15, 15, 35), Accent = Color3.fromRGB(90, 90, 200), Names = { "Cosmo", "Astro", "Nova", "Orbit", "Comet" } },
	{ Name = "Lavawelt", Ground = Color3.fromRGB(60, 25, 20), Accent = Color3.fromRGB(255, 120, 20), Names = { "Lava", "Magma", "Inferno", "Basalt", "Fuego" } },
	{ Name = "Diamantwelt", Ground = Color3.fromRGB(160, 200, 230), Accent = Color3.fromRGB(120, 230, 255), Names = { "Diamond", "Gem", "Karat", "Jewel", "Sparkle" } },
	{ Name = "Secret-Welt", Ground = Color3.fromRGB(40, 20, 50), Accent = Color3.fromRGB(255, 215, 0), Names = { "Secret", "Mystery", "Oz", "Hidden", "Legend" } },
}

-- 24 food types. Price: index 1 = free, afterwards 120 * 3^(index-2).
-- World = world that must be reached to unlock the food.
Config.Foods = {
	{ Name = "Normale Koerner", World = 1 },
	{ Name = "Goldene Koerner", World = 1 },
	{ Name = "Brot", World = 1 },
	{ Name = "Baguette", World = 2 },
	{ Name = "Mais", World = 2 },
	{ Name = "Sonnenblumenkerne", World = 3 },
	{ Name = "Hafer", World = 3 },
	{ Name = "Erbsen", World = 4 },
	{ Name = "Weizen", World = 4 },
	{ Name = "Leinsamen", World = 5 },
	{ Name = "Hirse", World = 5 },
	{ Name = "Kuerbiskerne", World = 6 },
	{ Name = "Sesam", World = 7 },
	{ Name = "Hanfsamen", World = 8 },
	{ Name = "Chiasamen", World = 9 },
	{ Name = "Buchweizen", World = 10 },
	{ Name = "Gerste", World = 11 },
	{ Name = "Roggen", World = 12 },
	{ Name = "Dinkel", World = 13 },
	{ Name = "Emmer", World = 14 },
	{ Name = "Kichererbsen", World = 15 },
	{ Name = "Lupinen", World = 16 },
	{ Name = "Kakaonibs", World = 17 },
	{ Name = "Sternanis", World = 20 },
}

function Config.FoodPrice(index) -- 1-based index
	if index <= 1 then
		return 0
	end
	return 120 * (3 ^ (index - 2))
end

Config.Tasks = {
	{ Id = "catch1", Text = "Fange deine erste Taube", Stat = "caught", Goal = 1, Reward = 100 },
	{ Id = "throw10", Text = "Wirf 10-mal Futter", Stat = "thrown", Goal = 10, Reward = 400 },
	{ Id = "train5", Text = "Trainiere 5 Wiederholungen", Stat = "trained", Goal = 5, Reward = 500 },
	{ Id = "catch10", Text = "Fange 10 Tauben", Stat = "caught", Goal = 10, Reward = 1000 },
}

function Config.PickWeighted(list, world)
	-- world shifts odds toward rarer entries (higher index = rarer).
	local total = 0
	local weights = {}
	for i, entry in ipairs(list) do
		local w = entry.Weight * ((world or 1) ^ ((i - 1) * 0.6))
		weights[i] = w
		total = total + w
	end
	local roll = math.random() * total
	for i, entry in ipairs(list) do
		roll = roll - weights[i]
		if roll <= 0 then
			return entry, i
		end
	end
	return list[#list], #list
end

return Config
