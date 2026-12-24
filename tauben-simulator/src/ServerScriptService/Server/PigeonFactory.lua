-- Creates blocky pigeons with idle/walk/peck/flap animations and simple
-- bounded wandering. All parts are anchored; movement is done via CFrame
-- updates from a single heartbeat loop (see UpdateAll).
local PigeonFactory = {}
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local active = {}

local function newPart(parent, name, size, color, position)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = false
	p.CFrame = CFrame.new(position)
	p.Parent = parent
	return p
end

local function randomPoint(bounds)
	return Vector3.new(
		math.random() * (bounds.Max.X - bounds.Min.X) + bounds.Min.X,
		bounds.Min.Y,
		math.random() * (bounds.Max.Z - bounds.Min.Z) + bounds.Min.Z
	)
end

function PigeonFactory.Create(opts)
	-- opts: World (1..20), Variant (name), Position, Bounds {Min,Max},
	--       Target (optional fixed point), OnFed (optional callback after peck)
	local world = Config.Worlds[opts.World] or Config.Worlds[1]
	local variant = opts.Variant or "Normal"
	local bodyColor = world.Ground:lerp(world.Accent, 0.5)
	if variant == "Gold" then
		bodyColor = Config.Variants[2].Color
	elseif variant == "Diamant" then
		bodyColor = Config.Variants[3].Color
	end

	local model = Instance.new("Model")
	model.Name = "Pigeon"

	local body = newPart(model, "Body", Vector3.new(1.2, 0.8, 1.6), bodyColor, opts.Position)
	local head = newPart(model, "Head", Vector3.new(0.7, 0.7, 0.7), bodyColor:lerp(Color3.new(1, 1, 1), 0.25), opts.Position)
	newPart(model, "Beak", Vector3.new(0.2, 0.2, 0.3), Color3.fromRGB(240, 160, 60), opts.Position)
	local wingL = newPart(model, "WingL", Vector3.new(0.15, 0.5, 1.0), bodyColor:lerp(Color3.new(0, 0, 0), 0.15), opts.Position)
	local wingR = newPart(model, "WingR", Vector3.new(0.15, 0.5, 1.0), bodyColor:lerp(Color3.new(0, 0, 0), 0.15), opts.Position)
	newPart(model, "Tail", Vector3.new(0.8, 0.15, 0.6), bodyColor:lerp(Color3.new(0, 0, 0), 0.25), opts.Position)
	model.PrimaryPart = body

	if variant ~= "Normal" then
		for _, p in ipairs(model:GetChildren()) do
			if p:IsA("Part") then
				p.Material = Enum.Material.Neon
			end
		end
	end

	local state = {
		Model = model,
		Body = body,
		Head = head,
		WingL = wingL,
		WingR = wingR,
		Bounds = opts.Bounds,
		Target = opts.Target or randomPoint(opts.Bounds),
		OnFed = opts.OnFed,
		Fed = false,
		Mode = "walk",
		Timer = 0,
		IdleDuration = 2,
	}
	active[model] = state
	model.Parent = workspace
	model:PivotTo(CFrame.new(opts.Position))
	return model, state
end

function PigeonFactory.Despawn(model)
	active[model] = nil
	model:Destroy()
end

function PigeonFactory.SetTarget(state, point)
	state.Target = point
	state.Mode = "walk"
end

local function update(state, dt)
	state.Timer = state.Timer + dt
	local body = state.Body

	if state.Mode == "walk" then
		local pos = body.Position
		local toTarget = Vector3.new(state.Target.X - pos.X, 0, state.Target.Z - pos.Z)
		local dist = toTarget.Magnitude
		if dist < 0.3 then
			state.Mode = "idle"
			state.Timer = 0
			state.IdleDuration = math.random(10) / 5 + 1
		else
			local dir = toTarget.Unit
			local newPos = pos + dir * math.min(dist, dt * 3)
			local bob = math.sin(state.Timer * 14) * 0.05
			body.CFrame = CFrame.new(newPos + Vector3.new(0, bob, 0)) * CFrame.lookAt(Vector3.new(0, 0, 0), dir)
		end
	elseif state.Mode == "idle" then
		if state.Timer >= state.IdleDuration then
			local roll = math.random()
			if roll < 0.65 then
				state.Target = randomPoint(state.Bounds)
				state.Mode = "walk"
				state.Timer = 0
			elseif roll < 0.85 then
				state.Mode = "peck"
				state.Timer = 0
			else
				state.Mode = "flap"
				state.Timer = 0
			end
		end
	elseif state.Mode == "peck" then
		if state.Timer >= 0.7 then
			if state.OnFed and not state.Fed then
				state.Fed = true
				state.OnFed()
			end
			state.Mode = "idle"
			state.Timer = 0
			state.IdleDuration = 2
		end
	elseif state.Mode == "flap" then
		if state.Timer >= 0.5 then
			state.Mode = "idle"
			state.Timer = 0
			state.IdleDuration = 2
		end
	end

	-- Attach head and wings to the body every frame.
	local headOffset = CFrame.new(0, 0.5, 0.8)
	if state.Mode == "idle" then
		headOffset = headOffset * CFrame.fromEulerAngles(0, math.sin(state.Timer * 2) * 0.6, 0)
	elseif state.Mode == "peck" then
		local dip = math.sin(math.min(state.Timer / 0.7, 1) * math.pi) * 0.9
		headOffset = CFrame.new(0, 0.5 - dip, 0.8) * CFrame.fromEulerAngles(dip, 0, 0)
	end
	state.Head.CFrame = body.CFrame * headOffset

	local flap = 0
	if state.Mode == "flap" then
		flap = math.sin(state.Timer * 40) * 0.8
	end
	state.WingL.CFrame = body.CFrame * CFrame.new(-0.65, 0.1, 0) * CFrame.fromEulerAngles(0, 0, flap)
	state.WingR.CFrame = body.CFrame * CFrame.new(0.65, 0.1, 0) * CFrame.fromEulerAngles(0, 0, -flap)
end

function PigeonFactory.UpdateAll(dt)
	for model, state in pairs(active) do
		if model.Parent then
			update(state, dt)
		else
			active[model] = nil
		end
	end
end

return PigeonFactory
