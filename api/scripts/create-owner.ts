// Super admin banata hai. Signup se yeh kabhi nahi banta.
//   npm run create-owner -w api -- email@example.com "Pura Naam"
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";
import { connectDb, disconnectDb } from "../src/lib/db";
import { User } from "../src/models";
import { hashPassword } from "../src/modules/auth";

const email = z.email("Pehle email likho").parse(process.argv[2]?.toLowerCase());
const fullName = z.string().min(1, "Email ke baad naam likho").parse(process.argv[3]);

// Password screen par na dikhe, aur command history mein bhi na jaye.
process.stdout.write("Password (kam az kam 12 huroof): ");
const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, done) => done() }), terminal: true });
const password = z.string().min(12, "Password chhota hai").parse(await rl.question(""));
rl.close();

await connectDb();
await User.create({ email, fullName, passwordHash: await hashPassword(password), isPlatformOwner: true });
console.log(`\nSuper admin ban gaya: ${email}`);
await disconnectDb();
