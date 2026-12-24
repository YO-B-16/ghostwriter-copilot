import { hashPassword } from "../src/lib/auth/password";

const password = process.argv[2];

if (!password) {
  console.error('Usage: npm run hash-password -- "your-password"');
  process.exit(1);
}

try {
  console.log(hashPassword(password));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
