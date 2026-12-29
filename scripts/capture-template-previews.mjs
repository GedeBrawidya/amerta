import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OUTPUT_DIR = path.join(ROOT_DIR, "public", "images", "previews");
const MANIFEST_PATH = path.join(ROOT_DIR, "lib", "template-previews.json");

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
  await sharp(buffer)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(outPath);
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
    await saveWebp(pngBuffer, outPath, variant === "desktop" ? 1200 : 720);
    const stat = fs.statSync(outPath);
    console.log(
      `  [${variant}] saved ${path.relative(ROOT_DIR, outPath)} (${Math.round(
        stat.size / 1024
      )} KB)${clicked ? "" : " [no open btn found]"}`
    );
    return true;
  } finally {
    await context.close();
  }
}

async function main() {
  const { baseUrl, slugs, settleMs } = parseArgs(process.argv.slice(2));
  const { chromium } = await loadPlaywright();

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log(`Capturing ${slugs.length} templates from ${baseUrl} ...\n`);

  const browser = await chromium.launch({ headless: true });
  const succeeded = new Set();

  try {
    for (const slug of slugs) {
      const url = `${baseUrl}/demo/${slug}`;
      console.log(`-> ${slug} (${url})`);
      try {
        const okDesktop = await captureVariant(browser, {
          url,
          slug,
          variant: "desktop",
          width: 1280,
          height: 800,
          settleMs,
        });
        const okMobile = await captureVariant(browser, {
          url,
          slug,
          variant: "mobile",
          width: 390,
          height: 844,
          settleMs,
        });
        if (okDesktop && okMobile) {
          succeeded.add(slug);
        }
      } catch (err) {
        console.error(`  FAILED ${slug}:`, err?.message || err);
      }
    }
  } finally {
    await browser.close();
  }

  // Merge with any previously captured slugs that still have both files on disk
  let existingSlugs = [];
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
      existingSlugs = Array.isArray(prev.slugs) ? prev.slugs : [];
    } catch {
      existingSlugs = [];
    }
  }

  const allSlugs = [...new Set([...existingSlugs, ...succeeded])].filter(
    (slug) =>
      fs.existsSync(path.join(OUTPUT_DIR, `${slug}-desktop.webp`)) &&
      fs.existsSync(path.join(OUTPUT_DIR, `${slug}-mobile.webp`))
  );

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        slugs: allSlugs.sort(),
      },
      null,
      2
    ) + "\n"
  );

  console.log(
    `\nDone! ${allSlugs.length} templates listed in lib/template-previews.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
