local logger = require("logger")
local millennium = require("millennium")

local VALID_MODES = {
    text = true,
    highlight = true,
    hide = true,
}

local VALID_FLAG_KEYS = {
    ignoreLocalization = true,
    ignoreCode = true,
    ignoreConceptArt = true,
    ignoreMarketing = true,
    ignoreEarlyAccess = true,
    ignorePreRelease = true,
}

local function to_bool(v)
    return v == true or v == 1 or v == "true"
end

local function build_settings_snapshot()
    local mode = millennium.config.get("filterMode")
    if type(mode) ~= "string" or not VALID_MODES[mode] then
        mode = "text"
    end

    return {
        filterMode = mode,
        ignoreLocalization = to_bool(millennium.config.get("ignoreLocalization")),
        ignoreCode = to_bool(millennium.config.get("ignoreCode")),
        ignoreConceptArt = to_bool(millennium.config.get("ignoreConceptArt")),
        ignoreMarketing = to_bool(millennium.config.get("ignoreMarketing")),
        ignoreEarlyAccess = to_bool(millennium.config.get("ignoreEarlyAccess")),
        ignorePreRelease = to_bool(millennium.config.get("ignorePreRelease")),
        cacheRevision = tonumber(millennium.config.get("cacheRevision")) or 1,
    }
end

---@ffi
---Return the current plugin filter configuration and cache revision
---@return table
function getSettings()
    return build_settings_snapshot()
end

---@ffi
---Update active display mode ("text", "highlight", or "hide")
---@param mode string
---@return table
function setFilterMode(mode)
    if VALID_MODES[mode] then
        millennium.config.set("filterMode", mode)
    else
        logger:warn("Ignored invalid filterMode: " .. tostring(mode))
    end
    return build_settings_snapshot()
end

---@ffi
---Update a category exception boolean flag
---@param key string
---@param enabled boolean
---@return table
function setFilterFlag(key, enabled)
    if VALID_FLAG_KEYS[key] then
        millennium.config.set(key, to_bool(enabled))
    else
        logger:warn("Ignored unknown filter flag key: " .. tostring(key))
    end
    return build_settings_snapshot()
end

---@ffi
---Return total checked and flagged game counters
---@return table
function getStats()
    return {
        totalChecked = tonumber(millennium.config.get("totalChecked")) or 0,
        totalFlagged = tonumber(millennium.config.get("totalFlagged")) or 0,
    }
end

---@ffi
---Increment scan counters by the given delta
---@param checked integer
---@param flagged integer
---@return table
function incrementStats(checked, flagged)
    local totalChecked = (tonumber(millennium.config.get("totalChecked")) or 0) + (tonumber(checked) or 0)
    local totalFlagged = (tonumber(millennium.config.get("totalFlagged")) or 0) + (tonumber(flagged) or 0)
    millennium.config.set("totalChecked", totalChecked)
    millennium.config.set("totalFlagged", totalFlagged)
    return {
        totalChecked = totalChecked,
        totalFlagged = totalFlagged,
    }
end

---@ffi
---Reset scan counters to zero
---@return table
function resetStats()
    millennium.config.set("totalChecked", 0)
    millennium.config.set("totalFlagged", 0)
    return {
        totalChecked = 0,
        totalFlagged = 0,
    }
end

---@ffi
---Increment cache revision so Store webkit pages purge cached disclosures
---@return integer
function bumpCacheRevision()
    local nextRev = (tonumber(millennium.config.get("cacheRevision")) or 1) + 1
    millennium.config.set("cacheRevision", nextRev)
    return nextRev
end

local function read_icon_from_disk()
    local candidates = {}
    if debug and debug.getinfo then
        local src = debug.getinfo(1, "S").source
        if type(src) == "string" and src:sub(1, 1) == "@" then
            local dir = src:sub(2):match("^(.*)[/\\][^/\\]+$")
            if dir then
                local root = dir:match("^(.*)[/\\][^/\\]+$")
                if root then
                    candidates[#candidates + 1] = root .. "/resources/iconsvg.svg"
                end
            end
        end
    end
    local install_path = millennium.get_install_path and millennium.get_install_path()
    if type(install_path) == "string" and install_path ~= "" then
        candidates[#candidates + 1] = install_path .. "/plugins/steam-ai-disclosure-filter/resources/iconsvg.svg"
        candidates[#candidates + 1] = install_path .. "/plugins/com.steamai.disclosurefilter/resources/iconsvg.svg"
    end
    for _, path in ipairs(candidates) do
        local f = io.open(path, "rb")
        if f then
            local data = f:read("*a")
            f:close()
            if data and data ~= "" then
                return data
            end
        end
    end
    return ""
end

---@ffi
---Read the bundled warning SVG icon asset
---@return string
function getWarningIconSvg()
    if millennium.assets and millennium.assets.read then
        local ok, data = pcall(millennium.assets.read, "resources/iconsvg.svg")
        if ok and type(data) == "string" and data ~= "" then
            return data
        end
    end
    return read_icon_from_disk()
end

logger:info("Registered Steam AI Disclosure Filter RPC functions")
