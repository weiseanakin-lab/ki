-- DataStore persistence for player progress.
local Data = {}
local DataStoreService = game:GetService("DataStoreService")

local store = DataStoreService:GetDataStore("PigeonSimulator_v1")

function Data.Defaults()
	return {
		Coins = 0,
		Strength = 0,
		TrainingLevel = 0,
		UnlockedWorld = 1,
		Foods = { 1 }, -- owned food indices, normal seeds always owned
		SelectedFood = 1,
		Inventory = {}, -- pigeon objects: {Id, Name, World, Rarity, Variant, Cps}
		Equipped = { 0, 0, 0, 0 }, -- pigeon ids per pen slot, 0 = empty
		Discovered = {}, -- map of pigeon name -> true
		Stats = { Caught = 0, Thrown = 0, Trained = 0 },
		ClaimedTasks = {},
		NextPigeonId = 1,
	}
end

function Data.Load(player, callback)
	local data = Data.Defaults()
	local key = "Player_" .. player.UserId
	local success, result = pcall(function()
		return store:GetAsync(key)
	end)
	if success and type(result) == "table" then
		for k, v in pairs(result) do
			data[k] = v
		end
	end
	-- sanitize loaded values
	data.Coins = tonumber(data.Coins) or 0
	data.Strength = tonumber(data.Strength) or 0
	data.TrainingLevel = tonumber(data.TrainingLevel) or 0
	data.UnlockedWorld = tonumber(data.UnlockedWorld) or 1
	data.NextPigeonId = tonumber(data.NextPigeonId) or 1
	if type(data.Inventory) ~= "table" then data.Inventory = {} end
	if type(data.Foods) ~= "table" then data.Foods = { 1 } end
	if type(data.Equipped) ~= "table" then data.Equipped = { 0, 0, 0, 0 } end
	if type(data.Discovered) ~= "table" then data.Discovered = {} end
	if type(data.Stats) ~= "table" then data.Stats = { Caught = 0, Thrown = 0, Trained = 0 } end
	if type(data.ClaimedTasks) ~= "table" then data.ClaimedTasks = {} end
	callback(data)
end

function Data.Save(player, data)
	local key = "Player_" .. player.UserId
	pcall(function()
		store:SetAsync(key, data)
	end)
end

return Data
