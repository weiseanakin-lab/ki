-- Client UI: HUD, shop, pigeon index, inventory, tasks, settings,
-- throw timing bar, training animation and catch popup.
-- All game values come from the server; this script only renders and sends intents.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")

local shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(shared:WaitForChild("Config"))
local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local rData = remotes:WaitForChild("DataUpdate")
local rCoins = remotes:WaitForChild("CoinsUpdate")
local rPrompt = remotes:WaitForChild("Prompt")
local rError = remotes:WaitForChild("ErrorMessage")
local rCatchResult = remotes:WaitForChild("CatchResult")
local rBuyFood = remotes:WaitForChild("BuyFood")
local rSelectFood = remotes:WaitForChild("SelectFood")
local rTrain = remotes:WaitForChild("Train")
local rThrow = remotes:WaitForChild("Throw")
local rConfirmCatch = remotes:WaitForChild("ConfirmCatch")
local rEquip = remotes:WaitForChild("Equip")
local rAutoEquip = remotes:WaitForChild("AutoEquip")
local rUnequip = remotes:WaitForChild("Unequip")
local rClaimTask = remotes:WaitForChild("ClaimTask")

local state = {
	data = nil,
	settings = { Particles = true, HidePlayers = false, Music = false, SFX = true },
	openPanel = nil,
	throwActive = false,
	throwValue = 0,
	displayStrength = 0,
}
local catchFrame = nil

-- UI helpers --------------------------------------------------------------
local gui = Instance.new("ScreenGui")
gui.Name = "PigeonGui"
gui.ResetOnSpawn = false
gui.Parent = playerGui

local function styleButton(b, accent)
	b.BackgroundColor3 = accent and Color3.fromRGB(240, 240, 240) or Color3.fromRGB(20, 20, 20)
	b.BackgroundTransparency = accent and 0.15 or 0.35
	b.BorderSizePixel = 0
	b.TextColor3 = accent and Color3.fromRGB(20, 20, 20) or Color3.fromRGB(240, 240, 240)
	b.Font = Enum.Font.GothamSemiBold
	b.TextScaled = true
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = b
end

local function makeButton(parent, text, position, size, accent, callback)
	local b = Instance.new("TextButton")
	b.Name = text
	b.Text = text
	b.Position = position
	b.Size = size or UDim2.new(0, 120, 0, 36)
	b.Parent = parent
	styleButton(b, accent)
	if callback then
		b.MouseButton1Click:Connect(callback)
	end
	return b
end

local function makeLabel(parent, text, position, size, color, scaled)
	local l = Instance.new("TextLabel")
	l.Text = text
	l.Position = position
	l.Size = size
	l.BackgroundTransparency = 1
	l.TextColor3 = color or Color3.fromRGB(240, 240, 240)
	l.Font = Enum.Font.Gotham
	l.TextScaled = scaled ~= false
	l.Parent = parent
	return l
end

local function makePanel(title, size, position)
	if state.openPanel then
		state.openPanel:Destroy()
		state.openPanel = nil
	end
	local p = Instance.new("Frame")
	p.Name = title
	p.BackgroundColor3 = Color3.fromRGB(15, 15, 15)
	p.BackgroundTransparency = 0.25
	p.BorderSizePixel = 0
	p.Size = size
	p.Position = position
	p.Parent = gui
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = p
	makeLabel(p, title, UDim2.new(0, 12, 0, 8), UDim2.new(1, -80, 0, 28), Color3.fromRGB(200, 200, 200))
	makeButton(p, "X", UDim2.new(1, -40, 0, 8), UDim2.new(0, 28, 0, 28), false, function()
		p:Destroy()
		state.openPanel = nil
	end)
	state.openPanel = p
	return p
end

local function clearFrame(frame)
	for _, child in ipairs(frame:GetChildren()) do
		if child:IsA("GuiObject") then
			child:Destroy()
		end
	end
end

-- Toast messages ----------------------------------------------------------
local toast
local function showToast(text)
	if toast then toast:Destroy() end
	toast = Instance.new("TextLabel")
	toast.BackgroundColor3 = Color3.fromRGB(20, 20, 20)
	toast.BackgroundTransparency = 0.2
	toast.BorderSizePixel = 0
	toast.Text = text
	toast.TextColor3 = Color3.fromRGB(255, 120, 120)
	toast.Font = Enum.Font.GothamSemiBold
	toast.TextScaled = true
	toast.Size = UDim2.new(0, 320, 0, 40)
	toast.Position = UDim2.new(0.5, -160, 0, 90)
	toast.Parent = gui
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = toast
	task.delay(3, function()
		if toast then toast:Destroy() toast = nil end
	end)
end

-- HUD ---------------------------------------------------------------------
local coinsLabel = makeLabel(gui, "Münzen: 0", UDim2.new(0.5, -100, 0, 10), UDim2.new(0, 200, 0, 32))
local strengthLabel = makeLabel(gui, "Stärke: 0", UDim2.new(1, -160, 0, 10), UDim2.new(0, 150, 0, 32))
local worldLabel = makeLabel(gui, "Welt 1/20", UDim2.new(1, -200, 0, 44), UDim2.new(0, 190, 0, 28), Color3.fromRGB(180, 180, 180))
local foodLabel = makeLabel(gui, "", UDim2.new(1, -220, 0, 70), UDim2.new(0, 210, 0, 28), Color3.fromRGB(180, 180, 180))

makeButton(gui, "Shop", UDim2.new(0, 10, 0, 10), nil, false, function() openShop() end)
makeButton(gui, "Tauben-Index", UDim2.new(0, 10, 0, 54), nil, false, function() openIndex() end)
makeButton(gui, "Inventar", UDim2.new(0, 10, 0, 98), nil, false, function() openInventory() end)
makeButton(gui, "Auto-Ausrüsten", UDim2.new(1, -140, 0, 100), nil, true, function()
	rAutoEquip:FireServer()
end)
makeButton(gui, "Aufgaben", UDim2.new(1, -140, 0, 144), nil, false, function() openTasks() end)
makeButton(gui, "Einstellungen", UDim2.new(1, -140, 0, 188), nil, false, function() openSettings() end)

local function updateHud()
	local d = state.data
	if not d then return end
	coinsLabel.Text = "Münzen: " .. math.floor(d.Coins)
	worldLabel.Text = "Welt " .. d.UnlockedWorld .. "/20"
	local food = Config.Foods[d.SelectedFood] or Config.Foods[1]
	foodLabel.Text = "Futter: " .. food.Name
	if d.Strength ~= state.displayStrength then
		animateStrength(state.displayStrength, d.Strength)
	end
end

function animateStrength(from, to)
	local start = os.clock()
	state.displayStrength = to
	local connection
	connection = RunService.RenderStepped:Connect(function()
		local t = math.clamp((os.clock() - start) / 0.6, 0, 1)
		local value = from + (to - from) * t
		strengthLabel.Text = "Stärke: " .. math.floor(value)
		if t >= 1 then
			connection:Disconnect()
		end
	end)
end

-- Shop --------------------------------------------------------------------
function openShop()
	local p = makePanel("Futter-Shop (wischen für mehr)", UDim2.new(0, 560, 0, 300), UDim2.new(0, 10, 0, 150))
	local scroll = Instance.new("ScrollingFrame")
	scroll.Size = UDim2.new(1, -20, 1, -50)
	scroll.Position = UDim2.new(0, 10, 0, 44)
	scroll.BackgroundTransparency = 1
	scroll.ScrollBarThickness = 4
	scroll.CanvasSize = UDim2.new(0, #Config.Foods * 160, 0, 0)
	scroll.Parent = p
	local d = state.data
	if not d then return end
	for i, food in ipairs(Config.Foods) do
		local locked = d.UnlockedWorld < food.World
		local owned = false
		for _, ownedIndex in ipairs(d.Foods) do
			if ownedIndex == i then owned = true end
		end
		local card = Instance.new("Frame")
		card.Size = UDim2.new(0, 150, 0, 190)
		card.Position = UDim2.new(0, (i - 1) * 160, 0, 0)
		card.BackgroundColor3 = Color3.fromRGB(35, 35, 35)
		card.BackgroundTransparency = locked and 0.4 or 0.1
		card.Parent = scroll
		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0, 8)
		corner.Parent = card
		makeLabel(card, food.Name, UDim2.new(0, 6, 0, 6), UDim2.new(1, -12, 0, 40))
		makeLabel(card, "Welt " .. food.World, UDim2.new(0, 6, 0, 48), UDim2.new(1, -12, 0, 24), Color3.fromRGB(160, 160, 160))
		if locked then
			makeLabel(card, "Gesperrt", UDim2.new(0, 6, 0, 80), UDim2.new(1, -12, 0, 30), Color3.fromRGB(255, 120, 120))
			makeLabel(card, "Benötigt Welt " .. food.World, UDim2.new(0, 6, 0, 112), UDim2.new(1, -12, 0, 40), Color3.fromRGB(160, 160, 160))
		elseif owned then
			local selected = d.SelectedFood == i
			makeButton(card, selected and "Ausgewählt" or "Auswählen", UDim2.new(0, 6, 1, -44), UDim2.new(1, -12, 0, 36), selected, function()
				rSelectFood:FireServer(i)
			end)
		else
			makeLabel(card, "Preis: " .. Config.FoodPrice(i), UDim2.new(0, 6, 0, 80), UDim2.new(1, -12, 0, 30))
			makeButton(card, "Kaufen", UDim2.new(0, 6, 1, -44), UDim2.new(1, -12, 0, 36), true, function()
				rBuyFood:FireServer(i)
			end)
		end
	end
end

-- Pigeon index --------------------------------------------------------------
function openIndex()
	local p = makePanel("Tauben-Index", UDim2.new(0, 420, 0, 420), UDim2.new(0, 10, 0, 150))
	local scroll = Instance.new("ScrollingFrame")
	scroll.Size = UDim2.new(1, -20, 1, -50)
	scroll.Position = UDim2.new(0, 10, 0, 44)
	scroll.BackgroundTransparency = 1
	scroll.CanvasSize = UDim2.new()
	scroll.Parent = p
	local d = state.data
	if not d then return end
	local discovered = {}
	for _, name in ipairs(d.Discovered) do
		discovered[name] = true
	end
	local y = 0
	for worldIndex, world in ipairs(Config.Worlds) do
		local header = makeLabel(scroll, (d.UnlockedWorld >= worldIndex and worldIndex or "?") .. ". " .. (d.UnlockedWorld >= worldIndex and world.Name or "Gesperrte Welt"),
			UDim2.new(0, 6, 0, y), UDim2.new(1, -12, 0, 26), Color3.fromRGB(255, 220, 120))
		y = y + 28
		for _, baseName in ipairs(world.Names) do
			-- names are stored with an id suffix; match by prefix
			local found = false
			for storedName, _ in pairs(discovered) do
				if storedName:find("^" .. baseName:gsub("[%^%$]", "%%%1")) then
					found = true
					break
				end
			end
			makeLabel(scroll, (found and baseName or "???") .. (found and "" or " (nicht gefunden)"),
				UDim2.new(0, 16, 0, y), UDim2.new(1, -24, 0, 22),
				found and Color3.fromRGB(240, 240, 240) or Color3.fromRGB(90, 90, 90))
			y = y + 24
		end
		y = y + 8
	end
	scroll.CanvasSize = UDim2.new(0, 0, 0, y)
end

-- Inventory -----------------------------------------------------------------
function openInventory()
	local p = makePanel("Inventar (Slot 1-4 = Gehege)", UDim2.new(0, 460, 0, 420), UDim2.new(0, 10, 0, 150))
	local scroll = Instance.new("ScrollingFrame")
	scroll.Size = UDim2.new(1, -20, 1, -50)
	scroll.Position = UDim2.new(0, 10, 0, 44)
	scroll.BackgroundTransparency = 1
	scroll.CanvasSize = UDim2.new()
	scroll.Parent = p
	local d = state.data
	if not d then return end
	if #d.Inventory == 0 then
		makeLabel(scroll, "Noch keine Tauben. Wirf Futter am Gang!", UDim2.new(0, 6, 0, 6), UDim2.new(1, -12, 0, 30), Color3.fromRGB(160, 160, 160))
		return
	end
	local y = 0
	for _, pigeon in ipairs(d.Inventory) do
		local entry = Instance.new("Frame")
		entry.Size = UDim2.new(1, -10, 0, 76)
		entry.Position = UDim2.new(0, 0, 0, y)
		entry.BackgroundTransparency = 1
		entry.Parent = scroll
		local rarityColor = Color3.fromRGB(200, 200, 200)
		for _, r in ipairs(Config.Rarities) do
			if r.Name == pigeon.Rarity then rarityColor = r.Color end
		end
		makeLabel(entry, pigeon.Name, UDim2.new(0, 6, 0, 2), UDim2.new(0.6, -6, 0, 24))
		makeLabel(entry, pigeon.Rarity .. " · " .. pigeon.Variant .. " · " .. pigeon.Cps .. " Münzen/s",
			UDim2.new(0, 6, 0, 26), UDim2.new(0.9, -6, 0, 22), rarityColor)
		for slot = 1, 4 do
			local equipped = d.Equipped[slot] == pigeon.Id
			makeButton(entry, tostring(slot), UDim2.new(0, 6 + (slot - 1) * 40, 1, -34), UDim2.new(0, 34, 0, 30), equipped, function()
				if equipped then
					rUnequip:FireServer(slot)
				else
					rEquip:FireServer(pigeon.Id, slot)
				end
			end)
		end
		y = y + 80
	end
	scroll.CanvasSize = UDim2.new(0, 0, 0, y)
end

-- Tasks ---------------------------------------------------------------------
function openTasks()
	local p = makePanel("Aufgaben", UDim2.new(0, 420, 0, 340), UDim2.new(0.5, -210, 0.5, -170))
	local d = state.data
	if not d then return end
	local y = 44
	for _, task in ipairs(Config.Tasks) do
		local claimed = false
		for _, c in ipairs(d.ClaimedTasks) do
			if c == task.Id then claimed = true end
		end
		local progress = math.min(d.Stats[task.Stat] or 0, task.Goal)
		makeLabel(p, task.Text .. " (" .. progress .. "/" .. task.Goal .. ") · Belohnung: " .. task.Reward,
			UDim2.new(0, 10, 0, y), UDim2.new(0.7, -10, 0, 30))
		if claimed then
			makeLabel(p, "Fertig", UDim2.new(1, -90, 0, y), UDim2.new(0, 80, 0, 30), Color3.fromRGB(120, 220, 140))
		elseif progress >= task.Goal then
			makeButton(p, "Abholen", UDim2.new(1, -100, 0, y - 4), UDim2.new(0, 90, 0, 30), true, function()
				rClaimTask:FireServer(task.Id)
			end)
		end
		y = y + 44
	end
end

-- Settings ------------------------------------------------------------------
local musicSound = ReplicatedStorage:FindFirstChild("PigeonMusic")
local sfxSound = ReplicatedStorage:FindFirstChild("PigeonSFX")

local function applySettings()
	if musicSound then
		if state.settings.Music then
			musicSound.Playing = true
		else
			musicSound.Playing = false
		end
	end
	if sfxSound then
		sfxSound.Volume = state.settings.SFX and 1 or 0
	end
	-- hide other players locally
	for _, p in ipairs(Players:GetPlayers()) do
		if p ~= player and p.Character then
			for _, part in ipairs(p.Character:GetDescendants()) do
				if part:IsA("BasePart") then
					part.LocalTransparencyModifier = state.settings.HidePlayers and 1 or 0
				end
			end
		end
	end
end

function openSettings()
	local p = makePanel("Einstellungen", UDim2.new(0, 320, 0, 280), UDim2.new(1, -330, 0.5, -140))
	local y = 44
	local function toggle(name, key)
		local current = state.settings[key]
		makeLabel(p, name, UDim2.new(0, 10, 0, y), UDim2.new(0.6, -10, 0, 30))
		makeButton(p, current and "An" or "Aus", UDim2.new(1, -90, 0, y - 4), UDim2.new(0, 80, 0, 30), current, function()
			state.settings[key] = not state.settings[key]
			applySettings()
			openSettings()
		end)
		y = y + 44
	end
	toggle("Partikeleffekte", "Particles")
	toggle("Andere Spieler ausblenden", "HidePlayers")
	toggle("Musik", "Music")
	toggle("Soundeffekte", "SFX")
	makeLabel(p, "Musik/Sound wirken, wenn Sounds \"PigeonMusic\"/\"PigeonSFX\"\nin Replikater Storage liegen.", UDim2.new(0, 10, 0, y), UDim2.new(1, -20, 0, 40), Color3.fromRGB(140, 140, 140))
end

-- Throw timing bar ----------------------------------------------------------
local throwFrame = Instance.new("Frame")
throwFrame.BackgroundColor3 = Color3.fromRGB(15, 15, 15)
throwFrame.BackgroundTransparency = 0.3
throwFrame.BorderSizePixel = 0
throwFrame.Size = UDim2.new(0, 320, 0, 56)
throwFrame.Position = UDim2.new(0.5, -160, 1, -90)
throwFrame.Visible = false
throwFrame.Parent = gui
local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 8)
corner.Parent = throwFrame
makeLabel(throwFrame, "Im richtigen Moment klicken / Leertaste!", UDim2.new(0, 8, 0, 2), UDim2.new(1, -16, 0, 22), Color3.fromRGB(200, 200, 200))
local barBg = Instance.new("Frame")
barBg.BackgroundColor3 = Color3.fromRGB(60, 60, 60)
barBg.Size = UDim2.new(1, -16, 0, 14)
barBg.Position = UDim2.new(0, 8, 0, 30)
barBg.Parent = throwFrame
local barFill = Instance.new("Frame")
barFill.BackgroundColor3 = Color3.fromRGB(240, 240, 240)
barFill.Size = UDim2.new(0, 0, 1, 0)
barFill.Parent = barBg

local throwConnection
local function stopThrow()
	if not state.throwActive then return end
	state.throwActive = false
	if throwConnection then throwConnection:Disconnect() throwConnection = nil end
	rThrow:FireServer(state.throwValue)
	throwFrame.Visible = false
end

local function startThrow()
	state.throwActive = true
	state.throwValue = 0
	throwFrame.Visible = true
	local start = os.clock()
	if throwConnection then throwConnection:Disconnect() end
	throwConnection = RunService.RenderStepped:Connect(function()
		local t = os.clock() - start
		-- ping-pong between 0 and 20, one full cycle ~1.2s
		local cycle = (t % 1.2) / 1.2
		local pingpong = cycle < 0.5 and (cycle * 2) or (2 - cycle * 2)
		state.throwValue = math.floor(pingpong * 20 + 0.5)
		barFill.Size = UDim2.new(0, 304 * (state.throwValue / 20), 1, 0)
	end)
end

UserInputService.InputBegan:Connect(function(input, gameProcessed)
	local isClick = input.UserInputType == Enum.UserInputType.MouseButton1
		or input.UserInputType == Enum.UserInputType.Touch
		or input.KeyCode == Enum.KeyCode.Space
	if not isClick then return end
	if state.throwActive then
		stopThrow()
	elseif catchFrame then
		catchFrame:Destroy()
		catchFrame = nil
	end
end)

-- Training animation ----------------------------------------------------------
local function playTraining(position)
	local character = player.Character
	if not character then return end
	local root = character:FindFirstChild("HumanoidRootPart")
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not root or not humanoid then return end
	if state.training then return end
	state.training = true
	humanoid.WalkSpeed = 0
	root.Anchored = true
	local startCFrame = root.CFrame
	local standCFrame = CFrame.new(position + Vector3.new(0, -1, 2)) * CFrame.lookAt(position + Vector3.new(0, -1, 2), position)
	local upCFrame = standCFrame * CFrame.new(0, 3, 0)
	local function tweenTo(cf, time)
		local tween = TweenService:Create(root, TweenInfo.new(time), { CFrame = cf })
		tween:Play()
		tween.Completed:Wait()
	end
	tweenTo(standCFrame, 0.25)
	tweenTo(upCFrame, 0.25)
	tweenTo(standCFrame, 0.25)
	tweenTo(startCFrame, 0.25)
	root.Anchored = false
	humanoid.WalkSpeed = 16
	state.training = nil
	rTrain:FireServer()
end

-- Catch popup -----------------------------------------------------------------
local function showCatch(pigeon)
	if catchFrame then catchFrame:Destroy() end
	catchFrame = Instance.new("Frame")
	catchFrame.BackgroundColor3 = Color3.fromRGB(15, 15, 15)
	catchFrame.BackgroundTransparency = 0.2
	catchFrame.BorderSizePixel = 0
	catchFrame.Size = UDim2.new(0, 260, 0, 150)
	catchFrame.Position = UDim2.new(0.5, -130, 0.5, -75)
	catchFrame.Parent = gui
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = catchFrame

	local icon = makeLabel(catchFrame, "🕊", UDim2.new(0, 10, 0, 10), UDim2.new(0, 50, 0, 50))
	local rarityColor = Color3.fromRGB(200, 200, 200)
	for _, r in ipairs(Config.Rarities) do
		if r.Name == pigeon.Rarity then rarityColor = r.Color end
	end
	makeLabel(catchFrame, pigeon.Name, UDim2.new(0, 66, 0, 12), UDim2.new(1, -76, 0, 26))
	makeLabel(catchFrame, pigeon.Rarity, UDim2.new(0, 66, 0, 38), UDim2.new(1, -76, 0, 22), rarityColor)
	makeLabel(catchFrame, "Variante: " .. pigeon.Variant, UDim2.new(0, 66, 0, 60), UDim2.new(1, -76, 0, 22), Color3.fromRGB(180, 180, 180))
	makeLabel(catchFrame, pigeon.Cps .. " Münzen/s", UDim2.new(0, 66, 0, 82), UDim2.new(1, -76, 0, 22), Color3.fromRGB(255, 220, 120))
	local hint = makeLabel(catchFrame, "", UDim2.new(0, 10, 1, -34), UDim2.new(1, -20, 0, 28), Color3.fromRGB(160, 160, 160))

	-- plop + spin-in animation
	catchFrame.Size = UDim2.new(0, 0, 0, 0)
	local tween = TweenService:Create(catchFrame, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Size = UDim2.new(0, 260, 0, 150) })
	tween:Play()
	local spin = TweenService:Create(icon, TweenInfo.new(0.6), { Rotation = 360 })
	spin:Play()

	if state.settings.Particles and (pigeon.Variant == "Diamant" or pigeon.Rarity == "Legendary" or pigeon.Rarity == "Mythic" or pigeon.Rarity == "Secret") then
		for i = 1, 6 do
			local spark = makeLabel(catchFrame, "✦", UDim2.new(0.5, 0, 0.5, 0), UDim2.new(0, 20, 0, 20), rarityColor)
			local angle = (i / 6) * math.pi * 2
			local t = TweenService:Create(spark, TweenInfo.new(0.6), {
				Position = UDim2.new(0.5, math.cos(angle) * 120, 0.5, math.sin(angle) * 60),
				TextTransparency = 1,
			})
			t:Play()
			task.delay(0.7, function() if spark.Parent then spark:Destroy() end end)
		end
	end

	task.delay(1, function()
		if catchFrame then
			hint.Text = "Klicke irgendwo, um zu bestätigen oder zu verlassen."
		end
	end)
end

-- Server events ---------------------------------------------------------------
rData.OnClientEvent:Connect(function(data)
	state.data = data
	updateHud()
	if state.openPanel then
		local title = state.openPanel.Name
		if title == "Futter-Shop (wischen für mehr)" then openShop()
		elseif title == "Tauben-Index" then openIndex()
		elseif title:find("Inventar") then openInventory()
		elseif title == "Aufgaben" then openTasks()
		end
	end
end)

rCoins.OnClientEvent:Connect(function(coins)
	if state.data then
		state.data.Coins = coins
		coinsLabel.Text = "Münzen: " .. math.floor(coins)
	end
end)

rError.OnClientEvent:Connect(function(message)
	showToast(message)
end)

rPrompt.OnClientEvent:Connect(function(payload)
	if payload.Kind == "train" then
		playTraining(payload.Position)
	elseif payload.Kind == "shop" then
		openShop()
	elseif payload.Kind == "throw" then
		startThrow()
	elseif payload.Kind == "catch" then
		rConfirmCatch:FireServer()
	end
end)

rCatchResult.OnClientEvent:Connect(function(pigeon)
	showCatch(pigeon)
end)

applySettings()
