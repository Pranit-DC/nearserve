import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const groups = {
  'Firebase client': ['NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'NEXT_PUBLIC_FIREBASE_APP_ID'],
  'Firebase Admin': process.env.FIREBASE_SERVICE_ACCOUNT ? ['FIREBASE_SERVICE_ACCOUNT'] : ['FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID'],
  'Address lookup': ['GOOGLE_MAPS_API_KEY'],
  'Image uploads': ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'],
  Payments: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
  'Web push': ['NEXT_PUBLIC_FIREBASE_VAPID_KEY', 'NEXT_PUBLIC_APP_URL'],
  'Existing assistant (optional)': ['GOOGLE_API_KEY'],
};
let missingRequired = false;
for (const [group, names] of Object.entries(groups)) {
  const missing = names.filter(name => !process.env[name]?.trim());
  console.log(`${group}: ${missing.length ? `missing ${missing.join(', ')}` : 'configured (not connectivity verified)'}`);
  if (missing.length && !group.includes('optional')) missingRequired = true;
}
if (process.env.RAZORPAY_TEST_MODE === 'true') console.log('Simulated payments requested; enabled only in development.');
process.exitCode = missingRequired ? 1 : 0;
