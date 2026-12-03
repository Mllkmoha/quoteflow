import "dotenv/config";

import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL_ADMIN is not configured.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const rl = createInterface({ input: stdin, output: stdout });

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(new Error("Password input requires an interactive terminal."));
      return;
    }

    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();

    let value = "";

    function cleanup() {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdout.write("\n");
    }

    function onData(buffer) {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }

        if (character >= " " && character !== "\u007f") {
          value += character;
        }
      }
    }

    stdin.on("data", onData);
  });
}

try {
  const existingUsers = await prisma.user.count();

  if (existingUsers !== 0) {
    throw new Error(
      `Admin creation blocked: ${existingUsers} user account(s) already exist.`,
    );
  }

  const name = (await rl.question("Full name: ")).trim();
  const email = (await rl.question("Email: ")).trim().toLowerCase();

  if (!name || name.length > 120) {
    throw new Error("Name must contain between 1 and 120 characters.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    throw new Error("Enter a valid email address.");
  }

  const password = await readHidden("Password (minimum 12 characters): ");

  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Password must be at least 12 characters and at most 72 bytes.");
  }

  const password_hash = await hash(password, 12);

  const user = await prisma.user.create({
    data: { name, email, password_hash },
    select: { id: true, name: true, email: true },
  });

  console.log("\nInitial admin account created successfully.");
  console.log(user);
} catch (error) {
  console.error("\nAdmin creation failed:", error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await prisma.$disconnect();
}
