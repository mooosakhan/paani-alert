// Super admin ka password bhool gaye to naya dalta hai. Sirf super admin par chalta hai.
//   npm run reset-owner -w api -- email@example.com
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";
import { connectDb, disconnectDb } from "../src/lib/db";
import { Session, User } from "../src/models";
import { hashPassword } from "../src/modules/auth";

const email = z.email("Pehle email likho").parse(process.argv[2]?.toLowerCase());

await connectDb();
const user = await User.findOne({ email, isPlatformOwner: true });
if (!user) {
  console.error(`Is email ka koi super admin nahi: ${email}`);
  await disconnectDb();
  process.exit(1);
}

// Password screen par na dikhe, is liye do baar poochte hain
const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, done) => done() }), terminal: true });
const ask = async (label: string) => {
  process.stdout.write(label);
  const answer = await rl.question("");
  process.stdout.write("\n");
  return answer;
};
let password = "";
while (!password) {
  const first = await ask("Naya password (kam az kam 12 huroof, screen par nahi dikhega): ");
  if (first.length < 12) console.log(`Chhota hai: ${first.length} huroof. Dobara likho.`);
  else if ((await ask("Wahi password dobara: ")) !== first) console.log("Dono aik jaise nahi. Dobara likho.");
  else password = first;
}
rl.close();

await User.updateOne({ _id: user._id, isPlatformOwner: true }, { passwordHash: await hashPassword(password) });
await Session.deleteMany({ userId: user._id }); // purane sab login band
console.log(`Password badal gaya: ${email}`);
await disconnectDb();
