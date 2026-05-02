// prisma/seed.js
// Run: node prisma/seed.js
// Creates a test user for local development

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding ClutchIQ database...");

  // Test free user
  const freeUser = await prisma.user.upsert({
    where:  { email: "free@test.com" },
    update: {},
    create: {
      email:        "free@test.com",
      passwordHash: await bcrypt.hash("password123", 12),
      name:         "Free Tester",
      playerTag:    "#2PP",
      playerName:   "ClashKing99",
      subscriptionTier:   "free",
      subscriptionStatus: "active",
    },
  });

  // Test Climb user
  const climbUser = await prisma.user.upsert({
    where:  { email: "climb@test.com" },
    update: {},
    create: {
      email:        "climb@test.com",
      passwordHash: await bcrypt.hash("password123", 12),
      name:         "Climb Tester",
      playerTag:    "#ABC123",
      subscriptionTier:   "climb",
      subscriptionStatus: "active",
      currentPeriodEnd:   new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Test Pro user (ELITES1 holder)
  const proUser = await prisma.user.upsert({
    where:  { email: "pro@test.com" },
    update: {},
    create: {
      email:        "pro@test.com",
      passwordHash: await bcrypt.hash("password123", 12),
      name:         "Pro Tester",
      playerTag:    "#PROUSER",
      subscriptionTier:   "pro",
      subscriptionStatus: "active",
      currentPeriodEnd:   new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  console.log("✅ Seeded users:");
  console.log(`   free@test.com  → Free tier  (pass: password123)`);
  console.log(`   climb@test.com → Climb tier (pass: password123)`);
  console.log(`   pro@test.com   → Pro tier   (pass: password123)`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
