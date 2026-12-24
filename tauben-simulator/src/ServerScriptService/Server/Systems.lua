-- Central server system: player data, remotes and all game logic.
-- Every action is validated server-side; the client only renders.
local Systems = {}
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Data = require(script.Parent.Data)
local WorldGenerator = require(script.Parent.WorldGenerator)
local PigeonFactory = require(script.Parent.PigeonFactory)

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")

local players = {} -- player -> session table
local islandCounter = 0

-- Remotes ---------------------------------------------------------------
local remotes = ReplicatedStorage:WaitForChild("Remotes", 60)
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = ReplicatedStorage
end

local function makeRemote(name)
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new("RemoteEvent")
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local rData = makeRemote("DataUpdate")
local rCoins = makeRemote("CoinsUpdate")
local rPrompt = makeRemote("Prompt")
local rError = makeRemote("ErrorMessage")
local rCatchResult = makeRemote("CatchResult")
local rBuyFood = makeRemote("BuyFood")
local rSelectFood = makeRemote("SelectFood")
local rTrain = makeRemote("Train")
local rThrow = makeRemote("Throw")
local rConfirmCatch = makeRemote("ConfirmCatch")
local rEquip = makeRemote("Equip")
local rAutoEquip = makeRemote("AutoEquip")
local rUnequip = makeRemote("Unequip")
local rClaimTask = makeRemote("ClaimTask")

-- Helpers ---------------------------------------------------------------
local function notifyError(player, message)
	rError:FireClient(player, message)
end

local function findPigeon(data, id)
	for _, p in ipairs(data.Inventory) do
		if p.Id == id then
			return p
		end
	end
	return nil
end

local function equippedCps(data)
	local total = 0
	for _, id in ipairs(data.Equipped) do
		if id and id ~= 0 then
			local p = findPigeon(data, id)
			if p then
				total = total + (p.Cps or 0)
			end
		end
	end
	return total
end

local function snapshot(data)
	local discovered = {}
	for name, _ in pairs(data.Discovered) do
		table.insert(discovered, name)
	end
	return {
		Coins = data.Coins,
		Strength = data.Strength,
		TrainingLevel = data.TrainingLevel,
		UnlockedWorld = data.UnlockedWorld,
		Foods = data.Foods,
		SelectedFood = data.SelectedFood,
		Inventory = data.Inventory,
		Equipped = data.Equipped,
		Stats = data.Stats,
		ClaimedTasks = data.ClaimedTasks,
		Discovered = discovered,
	}
end

local function sendData(player, session)
	rData:FireClient(player, snapshot(session.Data))
end

-- Pen visuals -------------------------------------------------------------
local function refreshPen(session, slot)
	local old = session.PenModels[slot]
	if old then
		PigeonFactory.Despawn(old)
		session.PenModels[slot] = nil
	end
	local id = session.Data.Equipped[slot]
	if not id or id == 0 then
		return
	end
	local pigeon = findPigeon(session.Data, id)
	if not pigeon then
		return
	end
	local bounds = session.Island.Pens[slot]
	local pos = bounds.Center + Vector3.new(math.random(-2, 2), 0.6, math.random(-2, 2))
	local model = PigeonFactory.Create({
		World = pigeon.World,
		Variant = pigeon.Variant,
		Position = pos,
		Bounds = bounds,
	})
	session.PenModels[slot] = model
end

local function refreshAllPens(session)
	for slot = 1, 4 do
		refreshPen(session, slot)
	end
end

-- Throw / catch flow ------------------------------------------------------
local function clearPending(session)
	local pending = session.Pending
	if pending then
		if pending.PigeonModel then
			PigeonFactory.Despawn(pending.PigeonModel)
		end
		if pending.FoodPart then
			pending.FoodPart:Destroy()
		end
		session.Pending = nil
	end
end

local function doThrow(player, session, timing)
	timing = math.clamp(tonumber(timing) or 0, 0, 20)
	local data = session.Data
	clearPending(session)
	data.Stats.Thrown = data.Stats.Thrown + 1

	local corridor = WorldGenerator.GetCorridor()
	local distance = (10 + math.sqrt(data.Strength) * 6) * (1 + timing / 100)
	local worldIndex = math.clamp(math.floor(distance / Config.SectionLength) + 1, 1, 20)
	data.UnlockedWorld = math.max(data.UnlockedWorld, worldIndex)
	local rarity = Config.PickWeighted(Config.Rarities, worldIndex)
	local variant = Config.PickWeighted(Config.Variants, 1)

	local target = Vector3.new(
		corridor.Start.X + math.random(-4, 4),
		corridor.Start.Y + 1,
		corridor.Start.Z + (worldIndex - 0.5) * Config.SectionLength + math.random(-8, 8)
	)

	local food = Instance.new("Part")
	food.Name = "Food"
	food.Size = Vector3.new(0.8, 0.8, 0.8)
	food.Color = Color3.fromRGB(240, 200, 90)
	food.Anchored = true
	food.CanCollide = false
	food.CFrame = CFrame.new(corridor.LinePos + Vector3.new(0, 2, 0))
	food.Parent = workspace

	local duration = math.clamp(distance / 60, 0.5, 3)
	local tween = TweenService:Create(food, TweenInfo.new(duration, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { CFrame = CFrame.new(target) })
	tween:Play()
	task.wait(duration)
	if not food.Parent then
		return
	end

	local bounds = { Min = target + Vector3.new(-3, 0, -3), Max = target + Vector3.new(3, 0, 3) }
	local spawnPos = target + Vector3.new(0, 0, 6)
	local pigeonModel
	pigeonModel = PigeonFactory.Create({
		World = worldIndex,
		Variant = variant.Name,
		Position = spawnPos,
		Bounds = bounds,
		Target = target,
		OnFed = function()
			if session.Pending and session.Pending.PigeonModel == pigeonModel then
				rPrompt:FireClient(player, { Kind = "catch" })
			end
		end,
	})
	session.Pending = {
		PigeonModel = pigeonModel,
		FoodPart = food,
		World = worldIndex,
		Rarity = rarity.Name,
		Variant = variant.Name,
		Cps = rarity.Cps * variant.CpsMult,
	}
end

local function doConfirmCatch(player, session)
	local pending = session.Pending
	if not pending then
		return
	end
	local data = session.Data
	local worldIndex = pending.World
	local world = Config.Worlds[worldIndex]
	local baseName = world.Names[math.random(#world.Names)]
	local pigeon = {
		Id = data.NextPigeonId,
		Name = baseName .. " #" .. data.NextPigeonId,
		World = worldIndex,
		Rarity = pending.Rarity,
		Variant = pending.Variant,
		Cps = pending.Cps,
	}
	data.NextPigeonId = data.NextPigeonId + 1
	data.Discovered[pigeon.Name] = true
	data.Stats.Caught = data.Stats.Caught + 1
	if #data.Inventory < Config.MaxInventory then
		table.insert(data.Inventory, pigeon)
	end

	clearPending(session)
	rCatchResult:FireClient(player, pigeon)
	sendData(player, session)
end

-- Remote handlers ---------------------------------------------------------
local function setupRemotes()
	rBuyFood.OnServerEvent:Connect(function(player, index)
		local session = players[player]
		if not session then return end
		index = tonumber(index) or 0
		local data = session.Data
		if index < 1 or index > #Config.Foods then return end
		local food = Config.Foods[index]
		if data.UnlockedWorld < food.World then
			notifyError(player, "Diese Futtersorte benötigt Welt " .. food.World)
			return
		end
		for _, owned in ipairs(data.Foods) do
			if owned == index then
				data.SelectedFood = index
				sendData(player, session)
				return
			end
		end
		local price = Config.FoodPrice(index)
		if data.Coins < price then
			notifyError(player, "Nicht genug Münzen (benötigt: " .. price .. ")")
			return
		end
		data.Coins = data.Coins - price
		table.insert(data.Foods, index)
		data.SelectedFood = index
		sendData(player, session)
	end)

	rSelectFood.OnServerEvent:Connect(function(player, index)
		local session = players[player]
		if not session then return end
		index = tonumber(index) or 0
		for _, owned in ipairs(session.Data.Foods) do
			if owned == index then
				session.Data.SelectedFood = index
				sendData(player, session)
				return
			end
		end
	end)

	rTrain.OnServerEvent:Connect(function(player)
		local session = players[player]
		if not session then return end
		local data = session.Data
		if data.TrainingLevel >= Config.Training.MaxLevel then
			notifyError(player, "Training wurde maximiert")
			return
		end
		local cost = Config.TrainingCost(data.TrainingLevel)
		if data.Coins < cost then
			notifyError(player, "Nicht genug Münzen (benötigt: " .. cost .. ")")
			return
		end
		local gain = Config.TrainingGain(data.TrainingLevel)
		data.Coins = data.Coins - cost
		data.TrainingLevel = data.TrainingLevel + 1
		data.Strength = data.Strength + gain
		data.Stats.Trained = data.Stats.Trained + 1
		sendData(player, session)
	end)

	rThrow.OnServerEvent:Connect(function(player, timing)
		local session = players[player]
		if not session then return end
		doThrow(player, session, timing)
		sendData(player, session)
	end)

	rConfirmCatch.OnServerEvent:Connect(function(player)
		local session = players[player]
		if session then
			doConfirmCatch(player, session)
		end
	end)

	rEquip.OnServerEvent:Connect(function(player, pigeonId, slot)
		local session = players[player]
		if not session then return end
		pigeonId = tonumber(pigeonId) or 0
		slot = tonumber(slot) or 0
		if slot < 1 or slot > 4 then return end
		if not findPigeon(session.Data, pigeonId) then return end
		session.Data.Equipped[slot] = pigeonId
		refreshPen(session, slot)
		sendData(player, session)
	end)

	rUnequip.OnServerEvent:Connect(function(player, slot)
		local session = players[player]
		if not session then return end
		slot = tonumber(slot) or 0
		if slot < 1 or slot > 4 then return end
		session.Data.Equipped[slot] = 0
		refreshPen(session, slot)
		sendData(player, session)
	end)

	rAutoEquip.OnServerEvent:Connect(function(player)
		local session = players[player]
		if not session then return end
		local data = session.Data
		local sorted = {}
		for _, p in ipairs(data.Inventory) do
			table.insert(sorted, p)
		end
		table.sort(sorted, function(a, b) return a.Cps > b.Cps end)
		for slot = 1, 4 do
			data.Equipped[slot] = sorted[slot] and sorted[slot].Id or 0
		end
		refreshAllPens(session)
		sendData(player, session)
	end)

	rClaimTask.OnServerEvent:Connect(function(player, taskId)
		local session = players[player]
		if not session then return end
		local data = session.Data
		for _, claimed in ipairs(data.ClaimedTasks) do
			if claimed == taskId then return end
		end
		for _, task in ipairs(Config.Tasks) do
			if task.Id == taskId then
				if (data.Stats[task.Stat] or 0) >= task.Goal then
					data.Coins = data.Coins + task.Reward
					table.insert(data.ClaimedTasks, taskId)
					sendData(player, session)
				end
				return
			end
		end
	end)
end

-- Player session ----------------------------------------------------------
local function setupPlayer(player)
	islandCounter = islandCounter + 1
	local session = {
		Data = Data.Defaults(),
		Island = WorldGenerator.BuildIsland(player, islandCounter),
		PenModels = { nil, nil, nil, nil },
		Pending = nil,
	}
	players[player] = session

	-- wire this player's proximity prompts
	for _, child in ipairs(session.Island.Model:GetChildren()) do
		local prompt = child:FindFirstChildOfClass("ProximityPrompt")
		if prompt then
			prompt.Triggered:Connect(function(p)
				if p ~= player then return end
				if child.Name:find("TrainPrompt") then
					rPrompt:FireClient(player, { Kind = "train", Position = session.Island.TrainPos })
				elseif child.Name:find("ShopPrompt") then
					rPrompt:FireClient(player, { Kind = "shop" })
				end
			end)
		end
	end

	Data.Load(player, function(data)
		if players[player] ~= session then return end
		session.Data = data
		refreshAllPens(session)
		sendData(player, session)
	end)
end

function Systems.Init()
	WorldGenerator.BuildCorridor()
	setupRemotes()

	local corridor = WorldGenerator.GetCorridor()
	local throwTrigger = corridor.Model:FindFirstChild("ThrowPrompt")
	if throwTrigger then
		local prompt = throwTrigger:FindFirstChildOfClass("ProximityPrompt")
		if prompt then
			prompt.Triggered:Connect(function(player)
				if players[player] then
					rPrompt:FireClient(player, { Kind = "throw", Position = corridor.LinePos })
				end
			end)
		end
	end

	Players.PlayerAdded:Connect(setupPlayer)
	Players.PlayerRemoving:Connect(function(player)
		local session = players[player]
		if session then
			Data.Save(player, session.Data)
			clearPending(session)
			for _, model in ipairs(session.PenModels) do
				if model then PigeonFactory.Despawn(model) end
			end
			session.Island.Model:Destroy()
			session.Island.Spawn:Destroy()
			players[player] = nil
		end
	end)

	for _, player in ipairs(Players:GetPlayers()) do
		setupPlayer(player)
	end

	-- per-second income from equipped pigeons + pigeon animations + autosave
	local accent = 0
	RunService.Heartbeat:Connect(function(dt)
		PigeonFactory.UpdateAll(dt)
		accent = accent + dt
		if accent >= 1 then
			accent = 0
			for player, session in pairs(players) do
				local cps = equippedCps(session.Data)
				if cps > 0 then
					session.Data.Coins = session.Data.Coins + cps
					rCoins:FireClient(player, session.Data.Coins)
				end
			end
		end
	end)

	game:BindToClose(function()
		for player, session in pairs(players) do
			Data.Save(player, session.Data)
		end
	end)

	task.spawn(function()
		while true do
			task.wait(60)
			for player, session in pairs(players) do
				Data.Save(player, session.Data)
			end
		end
	end)
end

return Systems
