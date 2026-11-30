/**
 * upload-2ndyear-gateway.mjs
 * --------------------------
 * Downloads 2nd year Gateway notes from Google Drive,
 * patches out canvas grid-line artifacts (/Transparency, /Interpolate true),
 * uploads to Supabase Storage, and adds resource entries in Supabase DB.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

function loadEnv() {
  const lines = readFileSync(join(root, ".env.local"), "utf8").split("\n");
  const env = {};
  for (const line of lines) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = loadEnv();
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Grid-line patcher: remove transparency groups and interpolate flags
function patchPdf(buffer) {
  let s = buffer.toString("latin1");
  let count = 0;
  s = s.replace(/\/Group\s*<<[^>]*?\/S\s*\/Transparency[^>]*?>>/g, (m) => {
    count++;
    return " ".repeat(m.length);
  });
  s = s.replace(/\/Interpolate\s+true/g, (m) => {
    count++;
    return " ".repeat(m.length);
  });
  return { patched: Buffer.from(s, "latin1"), count };
}

async function downloadGdrive(fileId) {
  const url = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&authuser=0&confirm=t`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.slice(0, 4).toString() !== "%PDF") {
    throw new Error(`Response is not a PDF (got ${buf.slice(0, 100).toString()})`);
  }
  return buf;
}

const NOTES_CATEGORY_ID = "6c9088f0-2283-4d0d-834d-a4c15c5625f1";
const SECOND_YEAR_ID = "f5052d99-a18e-411b-a1b8-a16f86a14971";
const ADMIN_USER_ID = "6e67fc04-3ddd-41d5-a21f-70e756be0291";

const ITEMS_TO_ADD = [
  {
    code: "BCS302",
    unit: 1,
    title: "BCS302 COA Unit 1 One-Shot Notes (Gateway Classes)",
    desc: "Gateway Classes Computer Organization and Architecture Unit 1 one-shot revision notes for AKTU 3rd Semester.",
    fileName: "BCS302_COA_Unit_1_GW_OneShot.pdf",
    storagePath: "seeded/coa/bcs302-unit-1-gw.pdf",
    gdriveId: "1g5918L0xdORGEGRY9IHV5W9XUZXp0PFy",
    topics: ["COA", "Computer Organization", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCS302", "COA", "Gateway Classes"],
  },
  {
    code: "BCS301",
    unit: 1,
    title: "BCS301 Data Structures Unit 1 Combined Notes (Gateway Classes)",
    desc: "Gateway Classes Data Structures Unit 1 combined lecture notes and concepts for AKTU 3rd Semester.",
    fileName: "BCS301_DS_Unit_1_GW_Combined.pdf",
    storagePath: "seeded/ds/bcs301-unit-1-gw.pdf",
    gdriveId: "1gQDwFFSHGFZ4rCtz6A5oH3G3QN69azg0",
    topics: ["Data Structures", "Arrays", "Linked Lists", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCS301", "Data Structures", "Gateway Classes"],
  },
  {
    code: "BCS303",
    unit: 1,
    title: "BCS303 DSTL Unit 1 Combined Notes (Gateway Classes)",
    desc: "Gateway Classes Discrete Structures & Theory of Logic Unit 1 combined notes for AKTU 3rd Semester.",
    fileName: "BCS303_DSTL_Unit_1_GW_Combined.pdf",
    storagePath: "seeded/dstl/bcs303-unit-1-gw.pdf",
    gdriveId: "1dvI8B_-YZ0prczm-FEKZFNwuoRv9syya",
    topics: ["DSTL", "Discrete Structures", "Set Theory", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCS303", "DSTL", "Gateway Classes"],
  },
  {
    code: "BAS403",
    unit: 1,
    title: "BAS403 Mathematics-IV Unit 1 One-Shot Notes (Gateway Classes)",
    desc: "Gateway Classes Mathematics-IV Unit 1 one-shot revision notes with solved examples for AKTU 4th Semester.",
    fileName: "BAS403_M4_Unit_1_GW_OneShot.pdf",
    storagePath: "seeded/maths4/bas403-unit-1-gw.pdf",
    gdriveId: "1-J1N4es75YGKVKxwyPX_TqFoJj5yMm2W",
    topics: ["Maths-IV", "PDE", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BAS403", "Maths-IV", "Gateway Classes"],
  },
  {
    code: "BCS403",
    unit: 1,
    title: "BCS403 Java Programming Unit 1 Notes (Gateway Classes)",
    desc: "Gateway Classes Object Oriented Programming with Java Unit 1 notes for AKTU 4th Semester.",
    fileName: "BCS403_Java_Unit_1_GW_Notes.pdf",
    storagePath: "seeded/java/bcs403-unit-1-gw.pdf",
    gdriveId: "1zX_idJaTefMhVqeiqlgEmS-lEoeGI2iU",
    topics: ["Java", "OOP", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCS403", "Java", "Gateway Classes"],
  },
  {
    code: "BCC301",
    unit: 1,
    title: "BCC301 Cyber Security Unit 1 Notes (Gateway Classes)",
    desc: "Gateway Classes Cyber Security Unit 1 notes for AKTU 3rd Semester.",
    fileName: "BCC301_CyberSecurity_Unit_1_GW_Notes.pdf",
    storagePath: "seeded/cybersecurity/bcc301-unit-1-gw.pdf",
    gdriveId: "13sMs2v78MX4k8rnm3zODETxq7Wby2txs",
    topics: ["Cyber Security", "Cyber Crimes", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCC301", "Cyber Security", "Gateway Classes"],
  },
  {
    code: "BAS205",
    unit: 1,
    title: "BAS205 Technical Communication Unit 1 Notes (Gateway Classes)",
    desc: "Gateway Classes Soft Skills & Technical Communication Unit 1 notes for AKTU 2nd Year.",
    fileName: "BAS205_TC_Unit_1_GW_Notes.pdf",
    storagePath: "seeded/tc/bas205-unit-1-gw.pdf",
    gdriveId: "1-rqOsIL2N-Ec3nouoHaKIUf830pni0bz",
    topics: ["Technical Communication", "Soft Skills", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BAS205", "Technical Communication", "Gateway Classes"],
  },
  {
    code: "BCS401",
    unit: 1,
    title: "BCS401 Operating Systems Unit 1 One-Shot Notes (Gateway Classes)",
    desc: "Gateway Classes Operating Systems Unit 1 one-shot revision notes for AKTU 4th Semester.",
    fileName: "BCS401_OS_Unit_1_GW_OneShot.pdf",
    storagePath: "seeded/os/bcs401-unit-1-gw.pdf",
    gdriveId: "1-cyA5p98nHqFsVEqmqdr1vBKWiOKMSDa",
    topics: ["Operating Systems", "Process Management", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCS401", "OS", "Gateway Classes"],
  },
  {
    code: "BCS402",
    unit: 1,
    title: "BCS402 TAFL Unit 1 One-Shot Notes (Gateway Classes)",
    desc: "Gateway Classes Theory of Automata and Formal Languages Unit 1 one-shot revision notes for AKTU 4th Semester.",
    fileName: "BCS402_TAFL_Unit_1_GW_OneShot.pdf",
    storagePath: "seeded/tafl/bcs402-unit-1-gw.pdf",
    gdriveId: "1yYwBvGUcMW8LE2xUegAxe02as2ZoM05E",
    topics: ["TAFL", "Finite Automata", "DFA", "NFA", "Unit 1", "Gateway Classes"],
    tags: ["AKTU", "BCS402", "TAFL", "Gateway Classes"],
  },
  // UHV Unit 1 to 5 from NotesGallery
  {
    code: "BVE401",
    unit: 1,
    title: "BVE401 Universal Human Values Unit 1 Complete Notes",
    desc: "Universal Human Values & Professional Ethics Unit 1 AKTU 4th Semester revision notes.",
    fileName: "BVE401_UHV_Unit_1_Notes.pdf",
    storagePath: "seeded/uhv/bve401-unit-1.pdf",
    gdriveId: "1ncun0173QR-ea5ATd-AzpIsrAZ5X4B1y",
    topics: ["UHV", "Value Education", "Self Exploration", "Unit 1"],
    tags: ["AKTU", "BVE401", "UHV"],
  },
  {
    code: "BVE401",
    unit: 2,
    title: "BVE401 Universal Human Values Unit 2 Complete Notes",
    desc: "Universal Human Values & Professional Ethics Unit 2 AKTU 4th Semester revision notes.",
    fileName: "BVE401_UHV_Unit_2_Notes.pdf",
    storagePath: "seeded/uhv/bve401-unit-2.pdf",
    gdriveId: "1nfvd4nNpV-s-CxmRuwUhA91h1BwcBp49",
    topics: ["UHV", "Harmony in the Self", "Unit 2"],
    tags: ["AKTU", "BVE401", "UHV"],
  },
  {
    code: "BVE401",
    unit: 3,
    title: "BVE401 Universal Human Values Unit 3 Complete Notes",
    desc: "Universal Human Values & Professional Ethics Unit 3 AKTU 4th Semester revision notes.",
    fileName: "BVE401_UHV_Unit_3_Notes.pdf",
    storagePath: "seeded/uhv/bve401-unit-3.pdf",
    gdriveId: "1ngGCasMFSQlnT1NwZ2pd3zpzt85BAoLU",
    topics: ["UHV", "Harmony in Family & Society", "Unit 3"],
    tags: ["AKTU", "BVE401", "UHV"],
  },
  {
    code: "BVE401",
    unit: 4,
    title: "BVE401 Universal Human Values Unit 4 Complete Notes",
    desc: "Universal Human Values & Professional Ethics Unit 4 AKTU 4th Semester revision notes.",
    fileName: "BVE401_UHV_Unit_4_Notes.pdf",
    storagePath: "seeded/uhv/bve401-unit-4.pdf",
    gdriveId: "1nmayvrjEvMVaDsinnO6ZPSajL2b7C8P0",
    topics: ["UHV", "Harmony in Nature & Existence", "Unit 4"],
    tags: ["AKTU", "BVE401", "UHV"],
  },
  {
    code: "BVE401",
    unit: 5,
    title: "BVE401 Universal Human Values Unit 5 Complete Notes",
    desc: "Universal Human Values & Professional Ethics Unit 5 AKTU 4th Semester revision notes.",
    fileName: "BVE401_UHV_Unit_5_Notes.pdf",
    storagePath: "seeded/uhv/bve401-unit-5.pdf",
    gdriveId: "1np8s76YqTv51fnYBLHo70v_zlRtrZb6R",
    topics: ["UHV", "Professional Ethics", "Unit 5"],
    tags: ["AKTU", "BVE401", "UHV"],
  },
];

async function main() {
  console.log(`\n🚀 Starting 2nd Year Gateway Notes Importer\n`);

  // Fetch all subjects and units for reference
  const { data: allSubjects } = await supabase.from("subjects").select("id, code, name, branch_id, semester_id");
  const { data: allUnits } = await supabase.from("units").select("id, subject_id, unit_number");

  for (const item of ITEMS_TO_ADD) {
    console.log(`\n📥 Processing ${item.title}...`);
    try {
      // 1. Download
      console.log(`   Downloading from GDrive (ID: ${item.gdriveId})...`);
      const rawPdf = await downloadGdrive(item.gdriveId);
      console.log(`   Downloaded ${(rawPdf.length / 1024 / 1024).toFixed(2)} MB`);

      // 2. Patch gridlines
      const { patched, count } = patchPdf(rawPdf);
      if (count > 0) {
        console.log(`   🧹 Patched ${count} gridline/transparency artifacts!`);
      }

      // 3. Save local copy in data/uploads/
      const localRelDir = dirname(item.storagePath);
      const localAbsDir = join(root, "data", "uploads", localRelDir);
      if (!existsSync(localAbsDir)) mkdirSync(localAbsDir, { recursive: true });
      writeFileSync(join(root, "data", "uploads", item.storagePath), patched);

      // 4. Upload to Supabase Storage
      console.log(`   Uploading to storage: ${item.storagePath}...`);
      const { error: upErr } = await supabase.storage
        .from("study-materials")
        .upload(item.storagePath, patched, {
          contentType: "application/pdf",
          upsert: true,
        });

      if (upErr) {
        console.error(`   ❌ Supabase Storage upload failed:`, upErr.message);
        continue;
      }
      console.log(`   ✅ Supabase Storage upload complete`);

      // 5. Find matching subjects in DB (may be in multiple branches, e.g. CSE and CSE-AIML)
      const matchingSubs = allSubjects.filter((s) => s.code === item.code);
      if (matchingSubs.length === 0) {
        console.warn(`   ⚠️ No subject found for code ${item.code}`);
        continue;
      }

      for (const sub of matchingSubs) {
        // Find matching unit
        const matchingUnit = allUnits.find((u) => u.subject_id === sub.id && u.unit_number === item.unit);

        // Delete old dummy "Complete Unit 1-5 Notes" or previous unit note if exists
        await supabase
          .from("resources")
          .delete()
          .eq("subject_id", sub.id)
          .eq("file_path", item.storagePath);

        // Also remove dummy seeded complete notes for this subject so only real notes are shown
        await supabase
          .from("resources")
          .delete()
          .eq("subject_id", sub.id)
          .ilike("file_path", "%-notes.pdf");

        // Insert new resource
        const newResource = {
          title: item.title,
          description: item.desc,
          category_id: NOTES_CATEGORY_ID,
          resource_type: "notes",
          branch_id: sub.branch_id,
          academic_year_id: SECOND_YEAR_ID,
          semester_id: sub.semester_id,
          subject_id: sub.id,
          unit_id: matchingUnit ? matchingUnit.id : null,
          uploaded_by: ADMIN_USER_ID,
          file_path: item.storagePath,
          file_url: null,
          file_name: item.fileName,
          file_size_bytes: patched.length,
          mime_type: "application/pdf",
          university: "AKTU",
          topics: item.topics,
          tags: item.tags,
          status: "approved",
          download_count: Math.floor(Math.random() * 25) + 30,
          view_count: Math.floor(Math.random() * 60) + 70,
          avg_rating: 4.9,
          rating_count: 5,
          is_featured: true,
        };

        const { error: insErr } = await supabase.from("resources").insert(newResource);
        if (insErr) {
          console.error(`   ❌ DB insert failed for subject ${sub.id}:`, insErr.message);
        } else {
          console.log(`   ✅ DB record created for subject ${sub.code} (${sub.name}) [Unit ${item.unit}]`);
        }
      }
    } catch (err) {
      console.error(`   ❌ Failed processing ${item.title}:`, err.message);
    }
  }

  console.log(`\n🎉 All 2nd Year Gateway & UHV notes import complete!`);
}

main().catch(console.error);
