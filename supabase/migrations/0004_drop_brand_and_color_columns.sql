-- Remove obsolete Brand & Color columns from site_settings (logos are now static assets under /images/brand/).
ALTER TABLE site_settings
  DROP COLUMN IF EXISTS brand_name,
  DROP COLUMN IF EXISTS logo_url,
  DROP COLUMN IF EXISTS footer_logo_url,
  DROP COLUMN IF EXISTS favicon_url,
  DROP COLUMN IF EXISTS accent_color;
