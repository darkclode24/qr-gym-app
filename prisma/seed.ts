import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { getPrice } from "../src/lib/pricing";

const prisma = new PrismaClient();

async function main() {
  const adminUsername = "admin";
  const adminPassword = "admin123";

  const hashedPassword = await bcrypt.hash(adminPassword, 10);
  await prisma.admin.upsert({
    where: { username: adminUsername },
    update: {
      password: hashedPassword,
    },
    create: {
      username: adminUsername,
      password: hashedPassword,
    },
  });
  console.log("Admin account ensured with default credentials.");

  // Initialize PublicIdCounter if not exists
  const currentYear = new Date().getFullYear();
  const existingCounter = await prisma.publicIdCounter.findUnique({
    where: { id: "counter" },
  });

  if (!existingCounter) {
    await prisma.publicIdCounter.create({
      data: {
        id: "counter",
        year: currentYear,
        counter: 0,
      },
    });
    console.log("Public ID Counter initialized.");
  } else {
    console.log("Public ID Counter already exists.");
  }

  // Backfill existing approved members with Payment & MembershipRenewal records
  const approvedMembers = await prisma.member.findMany({
    where: {
      status: "APPROVED",
      payments: {
        none: {}
      }
    }
  });

  if (approvedMembers.length > 0) {
    console.log(`Found ${approvedMembers.length} approved members with no payments. Backfilling...`);
    for (const member of approvedMembers) {
      const amount = getPrice(member.userType, member.membershipType);
      const paidAt = member.validFrom || member.createdAt;

      await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.create({
          data: {
            memberId: member.id,
            amount: amount,
            paymentMethod: "CASH",
            notes: "Backfilled from migration",
            paidAt: paidAt,
            createdAt: paidAt,
          }
        });

        await tx.membershipRenewal.create({
          data: {
            memberId: member.id,
            paymentId: payment.id,
            previousValidFrom: null,
            previousValidUntil: null,
            newValidFrom: member.validFrom || member.createdAt,
            newValidUntil: member.validUntil || member.createdAt,
            membershipType: member.membershipType,
            renewalType: "INITIAL",
            createdAt: paidAt,
          }
        });
      });
    }
    console.log("Historical payments and renewals backfilled successfully.");
  } else {
    console.log("No backfill needed.");
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
