const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
const outputPath = path.join(__dirname, 'env.js');

if (!fs.existsSync(envPath)) {
  console.warn('⚠️  File .env tidak ditemukan. Akan membuat env.js dengan object kosong.');
  fs.writeFileSync(outputPath, 'export const ENV = {};\n');
  process.exit(0);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
const envLines = envContent.split('\n');

const envObject = {};

envLines.forEach(line => {
  const trimmed = line.trim();
  // Abaikan komentar dan baris kosong
  if (!trimmed || trimmed.startsWith('#')) return;

  const separatorIdx = trimmed.indexOf('=');
  if (separatorIdx === -1) return;

  const key = trimmed.substring(0, separatorIdx).trim();
  let value = trimmed.substring(separatorIdx + 1).trim();

  // Hapus tanda kutip jika ada (quotes di awal dan akhir)
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.substring(1, value.length - 1);
  }

  envObject[key] = value;
});

const fileContent = `// File ini di-generate otomatis oleh generate-env.js\n// JANGAN DI-EDIT SECARA MANUAL!\n\nexport const ENV = ${JSON.stringify(envObject, null, 2)};\n`;

fs.writeFileSync(outputPath, fileContent);
console.log('✅ Berhasil men-generate env.js dari file .env');
