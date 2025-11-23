CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS core;

CREATE TABLE IF NOT EXISTS core.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug CITEXT NOT NULL UNIQUE,
    domain CITEXT UNIQUE,
    plan TEXT NOT NULL DEFAULT 'basic',
    status TEXT NOT NULL DEFAULT 'trial',
    billing_customer_id TEXT,
    stripe_subscription_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES core.organizations (id) ON DELETE CASCADE,
    email CITEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    extension TEXT,
    role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.phone_numbers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    user_id UUID REFERENCES core.users (id),
    e164_number TEXT NOT NULL UNIQUE,
    country TEXT NOT NULL,
    region TEXT,
    friendly_name TEXT,
    capabilities TEXT[] NOT NULL DEFAULT ARRAY['voice'],
    provider TEXT NOT NULL DEFAULT 'twilio',
    provider_sid TEXT NOT NULL,
    price_per_month NUMERIC(10, 2) NOT NULL DEFAULT 0,
    assigned_extension TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.sms_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    user_id UUID REFERENCES core.users (id),
    from_number TEXT NOT NULL,
    to_number TEXT NOT NULL,
    direction TEXT NOT NULL,
    body TEXT NOT NULL,
    provider_sid TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    cost_usd NUMERIC(12, 4) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (organization_id, provider_sid)
);

CREATE TABLE IF NOT EXISTS core.extensions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    user_id UUID REFERENCES core.users (id),
    extension TEXT NOT NULL,
    ring_timeout INTEGER NOT NULL DEFAULT 30,
    allow_external BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (organization_id, extension)
);

CREATE TABLE IF NOT EXISTS core.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    stripe_customer_id TEXT NOT NULL,
    stripe_subscription_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    status TEXT NOT NULL,
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.subscription_usage_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    metric TEXT NOT NULL,
    stripe_subscription_item_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (organization_id, metric),
    UNIQUE (stripe_subscription_item_id)
);

CREATE TABLE IF NOT EXISTS core.live_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    call_id TEXT NOT NULL,
    user_id UUID REFERENCES core.users (id),
    from_number TEXT NOT NULL,
    to_number TEXT NOT NULL,
    direction TEXT NOT NULL,
    status TEXT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS core.call_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    user_id UUID REFERENCES core.users (id),
    call_id TEXT NOT NULL,
    from_number TEXT NOT NULL,
    to_number TEXT NOT NULL,
    direction TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    cost_usd NUMERIC(12, 4) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'in_progress',
    recording_url TEXT,
    transcript TEXT,
    ticket_id TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.recordings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    call_id TEXT NOT NULL,
    user_id UUID REFERENCES core.users (id),
    storage_provider TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    media_url TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    size_bytes BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.ivr_flows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    entry_node_id TEXT NOT NULL,
    nodes JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action TEXT NOT NULL,
    user_id UUID REFERENCES core.users (id),
    organization_id UUID REFERENCES core.organizations (id),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.usage_counters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES core.organizations (id) ON DELETE CASCADE,
    metric TEXT NOT NULL,
    quantity BIGINT NOT NULL DEFAULT 0,
    bucket_start TIMESTAMPTZ NOT NULL,
    bucket_end TIMESTAMPTZ NOT NULL,
    UNIQUE (organization_id, metric, bucket_start)
);

ALTER TABLE core.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.phone_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.sms_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.extensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.call_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.ivr_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.subscription_usage_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.live_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.usage_counters ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_isolation ON core.users
USING (
    organization_id = current_setting('app.current_org', true)::uuid
    OR role = 'super_admin'
);

CREATE POLICY numbers_isolation ON core.phone_numbers
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY sms_isolation ON core.sms_messages
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY extensions_isolation ON core.extensions
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY subscriptions_isolation ON core.subscriptions
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY subscription_usage_items_isolation ON core.subscription_usage_items
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY live_calls_isolation ON core.live_calls
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY call_logs_isolation ON core.call_logs
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY recordings_isolation ON core.recordings
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY ivr_isolation ON core.ivr_flows
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE POLICY usage_isolation ON core.usage_counters
USING (organization_id = current_setting('app.current_org', true)::uuid);

CREATE OR REPLACE FUNCTION core.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS organizations_updated_at ON core.organizations;
CREATE TRIGGER organizations_updated_at
    BEFORE UPDATE ON core.organizations
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS users_updated_at ON core.users;
CREATE TRIGGER users_updated_at
    BEFORE UPDATE ON core.users
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS phone_numbers_updated_at ON core.phone_numbers;
CREATE TRIGGER phone_numbers_updated_at
    BEFORE UPDATE ON core.phone_numbers
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS sms_messages_updated_at ON core.sms_messages;
CREATE TRIGGER sms_messages_updated_at
    BEFORE UPDATE ON core.sms_messages
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS extensions_updated_at ON core.extensions;
CREATE TRIGGER extensions_updated_at
    BEFORE UPDATE ON core.extensions
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS subscriptions_updated_at ON core.subscriptions;
CREATE TRIGGER subscriptions_updated_at
    BEFORE UPDATE ON core.subscriptions
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS call_logs_updated_at ON core.call_logs;
CREATE TRIGGER call_logs_updated_at
    BEFORE UPDATE ON core.call_logs
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS recordings_updated_at ON core.recordings;
CREATE TRIGGER recordings_updated_at
    BEFORE UPDATE ON core.recordings
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

DROP TRIGGER IF EXISTS ivr_flows_updated_at ON core.ivr_flows;
CREATE TRIGGER ivr_flows_updated_at
    BEFORE UPDATE ON core.ivr_flows
    FOR EACH ROW EXECUTE FUNCTION core.touch_updated_at();

CREATE OR REPLACE FUNCTION core.set_tenant_context(tenant UUID)
RETURNS void AS $$
BEGIN
    PERFORM set_config('app.current_org', tenant::text, true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION core.touch_usage_counter(p_org UUID, p_metric TEXT, p_bucket_start TIMESTAMPTZ, p_bucket_end TIMESTAMPTZ, p_quantity BIGINT)
RETURNS void AS $$
BEGIN
    INSERT INTO core.usage_counters (organization_id, metric, bucket_start, bucket_end, quantity)
    VALUES (p_org, p_metric, p_bucket_start, p_bucket_end, p_quantity)
    ON CONFLICT (organization_id, metric, bucket_start)
    DO UPDATE SET quantity = core.usage_counters.quantity + excluded.quantity;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE VIEW core.call_volume_by_day AS
SELECT
    organization_id,
    date_trunc('day', created_at) AS day,
    count(*) AS total_calls,
    sum(duration_seconds) AS total_duration
FROM core.call_logs
GROUP BY 1,2;

