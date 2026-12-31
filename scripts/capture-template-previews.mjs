import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OUTPUT_DIR = path.join(ROOT_DIR, "public", "images", "previews");
const MANIFEST_PATH = path.join(ROOT_DIR, "lib", "template-previews.json");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, ".env"));
loadEnvFile(path.join(ROOT_DIR, ".env.local"));

function getCloudinaryConfig() {
  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (cloudinaryUrl) {
    try {
      const parsed = new URL(cloudinaryUrl);
      if (
        parsed.protocol === "cloudinary:" &&
        parsed.username &&
        parsed.password &&
        parsed.hostname
      ) {
        return {
          cloudName: parsed.hostname,
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      // fall through
    }
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }
  return null;
}

async function uploadPreviewToCloudinary(slug, variant, buffer) {
  const config = getCloudinaryConfig();
  if (!config) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "elve/previews";
  const publicId = `${slug}-${variant}`;
  const overwrite = "true";

  // Params must be sorted alphabetically for Cloudinary signature
  const paramsToSign = `folder=${folder}&overwrite=${overwrite}&public_id=${publicId}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign)
    .digest("hex");

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(buffer)], { type: "image/webp" }),
    `${publicId}.webp`
  );
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  form.append("public_id", publicId);
  form.append("overwrite", overwrite);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    config.cloudName
  )}/image/upload`;

  const response = await fetch(endpoint, { method: "POST", body: form });
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Gagal upload ke Cloudinary (${response.status}): ${errText}`
    );
  }
  const payload = await response.json();
  if (!payload.secure_url) {
    throw new Error("Cloudinary tidak mengembalikan secure_url.");
  }
  return payload.secure_url;
}

const DEFAULT_SLUGS = [
  "dayak-modern",
  "sekar-kedaton",
  "puri-udayana",
  "villa-oliva",
  "nila-pendopo",
  "yunshan-noir",
  "yunshan-pavilion",
  "haru-minka",
  "taman-botanical",
];

const OPEN_BUTTON_PATTERN =
  /buka undangan|tap to open|open invitation|lihat undangan/i;

function parseArgs(argv) {
  const urlArg = argv.find((a) => a.startsWith("--url="));
  const slugsArg = argv.find((a) => a.startsWith("--slugs="));
  const waitArg = argv.find((a) => a.startsWith("--wait="));

  return {
    baseUrl: (urlArg?.slice("--url=".length) || "https://byelve.com").replace(
      /\/+$/,
      ""
    ),
    slugs: slugsArg
      ? slugsArg
          .slice("--slugs=".length)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : DEFAULT_SLUGS,
    settleMs: waitArg ? Number(waitArg.slice("--wait=".length)) || 3600 : 3600,
  };
}

async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch {
    console.error(
      "Playwright belum terpasang.\nJalankan dulu:\n  npm i -D playwright && npx playwright install chromium"
    );
    process.exit(1);
  }
}

async function hideDemoChrome(page) {
  await page.evaluate(() => {
    const candidates = document.querySelectorAll("button, a, div, span");
    for (const el of candidates) {
      const text = (el.textContent || "").trim();
      const style = window.getComputedStyle(el);
      if (style.position === "fixed") {
        if (
          /edit data demo|live preview/i.test(text) ||
          /^\s*(menu|auto|jeda|play|pause)\s*$/i.test(text)
        ) {
          el.style.setProperty("display", "none", "important");
        }
      }
    }
    // Also hide floating editor chrome pills explicitly by exact text
    for (const el of document.querySelectorAll("button, div")) {
      const t = (el.textContent || "").trim();
      if (
        (t === "Edit Data Demo" || t.startsWith("Live Preview ·")) &&
        el.getBoundingClientRect().height < 64
      ) {
        el.style.setProperty("opacity", "0", "important");
        el.style.setProperty("pointer-events", "none", "important");
      }
    }
  });
}

async function clickOpenInvitation(page) {
  const button = page
    .locator("button, a, [role='button']")
    .filter({ hasText: OPEN_BUTTON_PATTERN })
    .first();

  try {
    await button.waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(600);
    await button.click({ force: true });
    await page.waitForTimeout(1000);
    // If still visible (e.g. preloader absorbed first click), click once more
    if (await button.isVisible().catch(() => false)) {
      await button.click({ force: true }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

async function saveWebp(buffer, outPath, width) {
  const webpBuffer = await sharp(buffer)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  fs.writeFileSync(outPath, webpBuffer);
  return webpBuffer;
}

async function captureVariant(browser, { url, slug, variant, width, height, settleMs }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: variant === "mobile" ? 2 : 1,
    isMobile: variant === "mobile",
    hasTouch: variant === "mobile",
  });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(1800);

    const clicked = await clickOpenInvitation(page);
    await page.waitForTimeout(clicked ? settleMs : 2000);
    await hideDemoChrome(page);
    await page.waitForTimeout(200);

    const pngBuffer = await page.screenshot({
      type: "png",
      fullPage: false,
      timeout: 30000,
    });

    const outPath = path.join(OUTPUT_DIR, `${slug}-${variant}.webp`);
    const webpBuffer = await saveWebp(
      pngBuffer,
      outPath,
      variant === "desktop" ? 1200 : 720
    );
    const stat = fs.statSync(outPath);
    let cloudUrl = null;
    if (getCloudinaryConfig()) {
      cloudUrl = await uploadPreviewToCloudinary(slug, variant, webpBuffer);
    }
    console.log(
      `  [${variant}] saved ${path.relative(ROOT_DIR, outPath)} (${Math.round(
        stat.size / 1024
      )} KB)${cloudUrl ? ` -> uploaded to Cloudinary` : " [local only]"}${
        clicked ? "" : " [no open btn found]"
      }`
    );
    return { ok: true, cloudUrl };
  } finally {
    await context.close();
  }
}

async function main() {
  const { baseUrl, slugs, settleMs } = parseArgs(process.argv.slice(2));
  const { chromium } = await loadPlaywright();

  const hasCloudinary = Boolean(getCloudinaryConfig());
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log(
    `Capturing ${slugs.length} templates from ${baseUrl} (Cloudinary: ${
      hasCloudinary ? "ACTIVE" : "not configured, local only"
    }) ...\n`
  );

  const browser = await chromium.launch({ headless: true });
  const succeeded = new Set();
  const capturedUrls = {};

  try {
    for (const slug of slugs) {
      const url = `${baseUrl}/demo/${slug}`;
      console.log(`-> ${slug} (${url})`);
      try {
        const desktop = await captureVariant(browser, {
          url,
          slug,
          variant: "desktop",
          width: 1280,
          height: 800,
          settleMs,
        });
        const mobile = await captureVariant(browser, {
          url,
          slug,
          variant: "mobile",
          width: 390,
          height: 844,
          settleMs,
        });
        if (desktop.ok && mobile.ok) {
          succeeded.add(slug);
          if (desktop.cloudUrl || mobile.cloudUrl) {
            capturedUrls[slug] = {
              ...(desktop.cloudUrl ? { desktop: desktop.cloudUrl } : {}),
              ...(mobile.cloudUrl ? { mobile: mobile.cloudUrl } : {}),
            };
          }
        }
      } catch (err) {
        console.error(`  FAILED ${slug}:`, err?.message || err);
      }
    }
  } finally {
    await browser.close();
  }

  // Merge with any previously captured slugs/urls
  let existingSlugs = [];
  let existingUrls = {};
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
      existingSlugs = Array.isArray(prev.slugs) ? prev.slugs : [];
      existingUrls =
        prev.urls && typeof prev.urls === "object" ? prev.urls : {};
    } catch {
      existingSlugs = [];
      existingUrls = {};
    }
  }

  const mergedUrls = { ...existingUrls };
  for (const [slug, pair] of Object.entries(capturedUrls)) {
    mergedUrls[slug] = {
      ...(mergedUrls[slug] || {}),
      ...pair,
    };
  }

  const allSlugs = [...new Set([...existingSlugs, ...succeeded])].filter(
    (slug) =>
      (mergedUrls[slug]?.desktop && mergedUrls[slug]?.mobile) ||
      (fs.existsSync(path.join(OUTPUT_DIR, `${slug}-desktop.webp`)) &&
        fs.existsSync(path.join(OUTPUT_DIR, `${slug}-mobile.webp`)))
  );

  const sortedUrls = {};
  for (const slug of allSlugs.sort()) {
    if (mergedUrls[slug]) {
      sortedUrls[slug] = mergedUrls[slug];
    }
  }

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        slugs: allSlugs.sort(),
        urls: sortedUrls,
      },
      null,
      2
    ) + "\n"
  );

  console.log(
    `\nDone! ${allSlugs.length} templates listed in lib/template-previews.json (${Object.keys(sortedUrls).length} on Cloudinary)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
