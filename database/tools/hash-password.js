/**
 * hash-password.js
 * Tool băm và kiểm tra mật khẩu bằng bcryptjs với cost factor 10.
 *
 * Cách dùng:
 *   node hash-password.js
 *     -> Băm mật khẩu mặc định "Fnb@2026"
 *   node hash-password.js "MatKhauTuyChon"
 *     -> Băm mật khẩu tùy chọn
 *   node hash-password.js --verify "Fnb@2026" "$2a$10$..."
 *     -> Kiểm tra mật khẩu plain-text khớp với hash
 */

const bcrypt = require('bcryptjs');

const COST_ROUNDS = 10;
const DEFAULT_PASSWORD = 'Fnb@2026';

function hashPassword(password) {
  const salt = bcrypt.genSaltSync(COST_ROUNDS);
  return bcrypt.hashSync(password, salt);
}

function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

function main() {
  const args = process.argv.slice(2);

  if (args.length >= 3 && args[0] === '--verify') {
    const plain = args[1];
    const hash = args[2];
    const isValid = verifyPassword(plain, hash);
    console.log(`[VERIFY] Plain: "${plain}"`);
    console.log(`[VERIFY] Hash:  "${hash}"`);
    console.log(`[VERIFY] Result: ${isValid ? 'MATCH (HOP LE)' : 'MISMATCH (KHONG KHOP)'}`);
    process.exit(isValid ? 0 : 1);
  }

  const passwordToHash = args[0] && !args[0].startsWith('--') ? args[0] : DEFAULT_PASSWORD;
  const hash = hashPassword(passwordToHash);

  console.log('====================================================');
  console.log('  F&B Chain Database - Bcrypt Password Hash Utility');
  console.log('====================================================');
  console.log(`Password:    ${passwordToHash}`);
  console.log(`Cost rounds: ${COST_ROUNDS}`);
  console.log(`Bcrypt Hash: ${hash}`);
  console.log('----------------------------------------------------');
  const selfCheck = verifyPassword(passwordToHash, hash);
  console.log(`Self-check verification: ${selfCheck ? 'PASSED' : 'FAILED'}`);
  console.log('====================================================');
}

main();
