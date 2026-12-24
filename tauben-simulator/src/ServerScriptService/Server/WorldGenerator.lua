-- Builds the game world at runtime: one small island per player (4 pens,
-- training pole, food shop stand, spawn point) and a single long corridor
-- with 20 visually distinct world sections plus the red throw line.
local WorldGenerator = {}
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local corridorBuilt = false
local corridor = nil

local function part(parent, name, size, color, position, collide)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = collide ~= false
	p.CFrame = CFrame.new(position)
	p.Parent = parent
	return p
end

local function makePrompt(parent, name, text, position)
	local trigger = part(parent, name, Vector3.new(4, 4, 4), Color3.new(1, 1, 1), position, false)
	trigger.Transparency = 1
	trigger.CanCollide = false
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = text
	prompt.ObjectText = "Halte"
	prompt.RequiresLineOfSight = false
	prompt.Parent = trigger
	return trigger
end

local function buildPen(parent, center)
	-- 8x8 pen with a simple fence; returns inner bounds for pigeons.
	local ground = part(parent, "PenGround", Vector3.new(8, 0.4, 8), Color3.fromRGB(150, 120, 80), center + Vector3.new(0, -0.2, 0))
	ground.CanCollide = true
	local fenceColor = Color3.fromRGB(230, 230, 230)
	local h = 3
	for i = -1, 1, 2 do
		part(parent, "FenceX", Vector3.new(8, h, 0.3), fenceColor, center + Vector3.new(0, h / 2, i * 4))
		part(parent, "FenceZ", Vector3.new(0.3, h, 8), fenceColor, center + Vector3.new(i * 4, h / 2, 0))
	end
	return {
		Min = center + Vector3.new(-3, 0.5, -3),
		Max = center + Vector3.new(3, 0.5, 3),
		Center = center,
	}
end

function WorldGenerator.BuildIsland(player, index)
	local base = Vector3.new(index * Config.IslandSpacing, 20, 0)
	local island = Instance.new("Model")
	island.Name = "Island_" .. player.Name
	island.Parent = workspace

	part(island, "Ground", Vector3.new(70, 2, 60), Color3.fromRGB(110, 190, 90), base)
	-- friendly mountains with grass around the island edge
	for i = 0, 7 do
		local angle = (i / 8) * math.pi * 2
		local pos = base + Vector3.new(math.cos(angle) * 38, 6, math.sin(angle) * 32)
		local mountain = Instance.new("Part")
		mountain.Name = "Mountain"
		mountain.Shape = Enum.PartType.Cone
		mountain.Size = Vector3.new(14, 14, 14)
		mountain.Color = Color3.fromRGB(90, 160, 80)
		mountain.Anchored = true
		mountain.CanCollide = false
		mountain.CFrame = CFrame.new(pos)
		mountain.Parent = island
	end

	local pens = {}
	for i = 0, 3 do
		local center = base + Vector3.new(-12 + i * 8, 1.2, -8)
		pens[i + 1] = buildPen(island, center)
	end

	local trainPos = base + Vector3.new(24, 1, -8)
	part(island, "TrainGround", Vector3.new(10, 0.4, 10), Color3.fromRGB(180, 170, 150), trainPos + Vector3.new(0, -0.8, 0))
	local pole = part(island, "TrainPole", Vector3.new(0.6, 12, 0.6), Color3.fromRGB(200, 200, 210), trainPos + Vector3.new(0, 6, 0))
	pole.CanCollide = false
	makePrompt(island, "TrainPrompt_" .. player.UserId, "Trainieren", trainPos + Vector3.new(0, 2, 2))

	local shopPos = base + Vector3.new(-24, 1, -8)
	part(island, "ShopStand", Vector3.new(6, 4, 4), Color3.fromRGB(240, 200, 90), shopPos + Vector3.new(0, 2, 0))
	part(island, "ShopSign", Vector3.new(6, 2, 0.5), Color3.fromRGB(250, 250, 250), shopPos + Vector3.new(0, 5, 0))
	makePrompt(island, "ShopPrompt_" .. player.UserId, "Futter-Shop", shopPos + Vector3.new(0, 2, 3))

	local spawn = Instance.new("Model")
	spawn.Name = "SpawnLocation"
	local spawnPart = part(spawn, "Spawn", Vector3.new(4, 1, 4), Color3.new(1, 1, 1), base + Vector3.new(0, 2, 14), false)
	spawnPart.CanCollide = false
	spawnPart.Transparency = 1
	spawn.PrimaryPart = spawnPart
	spawn.Parent = workspace
	player.SpawnLocation = spawn

	return {
		Base = base,
		Pens = pens,
		TrainPos = trainPos,
		ShopPos = shopPos,
		Model = island,
		Spawn = spawn,
	}
end

function WorldGenerator.BuildCorridor()
	if corridorBuilt then
		return corridor
	end
	corridorBuilt = true
	local start = Vector3.new(0, 20, Config.CorridorStartZ)
	local model = Instance.new("Model")
	model.Name = "LongCorridor"
	model.Parent = workspace

	for i = 1, 20 do
		local world = Config.Worlds[i]
		local z = start.Z + (i - 0.5) * Config.SectionLength
		local center = Vector3.new(start.X, start.Y, z)
		part(model, "World_" .. i, Vector3.new(16, 2, Config.SectionLength), world.Ground, center)
		-- simple themed decoration per section
		for d = 0, 2 do
			local dz = start.Z + (i - 1) * Config.SectionLength + 8 + d * 12
			local side = d % 2 == 0 and -1 or 1
			part(model, "Decor", Vector3.new(2, 4 + d, 2), world.Accent, Vector3.new(start.X + side * 6, start.Y + 2 + (4 + d) / 2, dz), false)
		end
		local anchor = part(model, "LabelAnchor", Vector3.new(1, 1, 1), Color3.new(1, 1, 1), center + Vector3.new(0, 8, 0), false)
		anchor.Transparency = 1
		anchor.CanCollide = false
		local label = Instance.new("BillboardGui")
		label.Name = "WorldLabel"
		label.Size = UDim2.new(0, 200, 0, 50)
		label.Adornee = anchor
		label.StudsOffset = Vector3.new(0, 2, 0)
		local text = Instance.new("TextLabel")
		text.Size = UDim2.new(1, 0, 1, 0)
		text.BackgroundTransparency = 1
		text.Text = i .. ". " .. world.Name
		text.TextColor3 = Color3.new(1, 1, 1)
		text.TextScaled = true
		text.Font = Enum.Font.GothamBold
		text.Parent = label
		label.Parent = anchor
	end

	-- red throw line right before the corridor
	local linePos = Vector3.new(start.X, start.Y + 0.2, start.Z - 3)
	part(model, "ThrowLine", Vector3.new(16, 0.4, 1), Color3.fromRGB(230, 40, 40), linePos, false)
	makePrompt(model, "ThrowPrompt", "Futter werfen", linePos + Vector3.new(0, 2, -2))

	corridor = { Start = start, LinePos = linePos, Model = model }
	return corridor
end

function WorldGenerator.GetCorridor()
	return corridor
end

return WorldGenerator
