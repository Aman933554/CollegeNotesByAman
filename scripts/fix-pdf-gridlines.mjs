/**
 * fix-pdf-gridlines.mjs
 * ---------------------
 * Downloads Samsung-generated PDFs from Supabase Storage,
 * patches out the transparency group and /Interpolate true
 * that cause horizontal/vertical grid lines in browsers,
 * then re-uploads the fixed version.
 *
 * Run: node scripts/fix-pdf-gridlines.mjs
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

// Load env
function loadEnv() {
  const envPath = join(root, ".env.local");
  const lines = readFileSync(envPath, "utf8").split("\n");
  const env = {};
  for (const line of lines) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = loadEnv();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// All Samsung-generated PDFs that have transparency group + /Interpolate true
const PATHS_TO_PATCH = [
  // DAA — Samsung creator confirmed with grid lines visible
  "seeded/daa/bcs503-unit-1-gw.pdf",
  "seeded/daa/bcs503-unit-2-gw.pdf",
  "seeded/daa/bcs503-unit-3-gw.pdf",
  // OOSD — Samsung creator
  "seeded/oosd/bcse52-unit-1-gw.pdf",
  "seeded/oosd/bcse52-unit-2-gw.pdf",
  "seeded/oosd/bcse52-unit-3-gw.pdf",
  "seeded/oosd/bcse52-unit-4-gw.pdf",
  "seeded/oosd/bcse52-unit-5-gw.pdf",
  // DBMS — Samsung creator (units 1 & 2)
  "seeded/dbms/bcs501-unit-1-gw.pdf",
  "seeded/dbms/bcs501-unit-2-gw.pdf",
];

/**
 * Patch a PDF buffer:
 * 1. Replace /Group<<...Transparency...>> with spaces (preserves byte offsets)
 * 2. Replace /Interpolate true with spaces
 * Both replacements use latin1 so binary data is preserved correctly.
 */
function patchPdf(buffer) {
  let s = buffer.toString("latin1");
  let count = 0;

  // Pattern 1: transparency group — exact string seen in Samsung PDFs
  // Allow slight variations: /Group<<...S/Transparency>>
  s = s.replace(/\/Group\s*<<[^>]*?\/S\s*\/Transparency[^>]*?>>/g, (m) => {
    count++;
    return " ".repeat(m.length);
  });

  // Pattern 2: /Interpolate true (with optional space before)
  s = s.replace(/\/Interpolate\s+true/g, (m) => {
    count++;
    return " ".repeat(m.length);
  });

  return { patched: Buffer.from(s, "latin1"), count };
}

async function main() {
  console.log(`\n🔧 PDF Grid-Line Patcher`);
  console.log(`📡 Supabase: ${supabaseUrl}`);
  console.log(`📦 Bucket: study-materials`);
  console.log(`📄 Files to patch: ${PATHS_TO_PATCH.length}\n`);

  let success = 0;
  let skipped = 0;
  let failed = 0;

  for (const storagePath of PATHS_TO_PATCH) {
    process.stdout.write(`  → ${storagePath} ... `);

    // 1. Download
    const { data: blob, error: dlErr } = await admin.storage
      .from("study-materials")
      .download(storagePath);

    if (dlErr || !blob) {
      console.log(`❌ Download failed: ${dlErr?.message ?? "no data"}`);
      failed++;
      continue;
    }

    const original = Buffer.from(await blob.arrayBuffer());

    // 2. Patch
    const { patched, count } = patchPdf(original);

    if (count === 0) {
      console.log(`⏭  No patterns found — already clean or different format`);
      skipped++;
      continue;
    }

    // 3. Re-upload
    const { error: upErr } = await admin.storage
      .from("study-materials")
      .upload(storagePath, patched, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (upErr) {
      console.log(`❌ Upload failed: ${upErr.message}`);
      failed++;
      continue;
    }

    console.log(`✅ Patched (${count} replacements, ${(patched.length / 1024 / 1024).toFixed(2)} MB)`);
    success++;
  }

  console.log(`\n📊 Results:`);
  console.log(`   ✅ Patched: ${success}`);
  console.log(`   ⏭  Skipped (already clean): ${skipped}`);
  console.log(`   ❌ Failed: ${failed}`);

  if (failed > 0) {
    console.log(`\n⚠️  Some files failed. Check errors above.`);
    process.exit(1);
  } else {
    console.log(`\n🎉 Done! Grid-line fix applied successfully.`);
  }
}

main().catch((err) => {
  console.error("\n💥 Unexpected error:", err);
  process.exit(1);
});
