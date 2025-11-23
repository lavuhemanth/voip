local cjson = require 'cjson'
local api = freeswitch.API()
local destination = argv[1]
local tenant = session:getVariable("sip_to_host")

if not tenant or tenant == "" then
  tenant = session:getVariable("domain_name")
end

local ivrLookupUrl = string.format("%s/tenant/ivr/resolve?tenantSlug=%s&did=%s", session:getVariable("backend_api"), tenant, destination)
local response = api:execute("http_get", ivrLookupUrl)

if response == "" then
  session:hangup("UNALLOCATED_NUMBER")
  return
end

local payload = cjson.decode(response)

if payload.ring_group then
  session:execute("ring_ready", "")
  for _, member in ipairs(payload.ring_group) do
    session:execute("bridge", "user/" .. member .. "@" .. tenant)
  end
elseif payload.transfer_to then
  session:execute("transfer", payload.transfer_to .. " XML default")
else
  session:streamFile("ivr/ivr-welcome_to_freeswitch.wav")
end

