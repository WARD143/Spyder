import { BlockchainService } from '../services/BlockchainService';
import { prisma } from '../config/db';

async function runTests() {
  console.log('--- STARTING ALGORAND & x402 INTEGRATION TESTS ---');

  // 1. Test Blockchain Balance Query
  console.log('\nTesting BlockchainService.getBalance...');
  const balance = await BlockchainService.getBalance('GD3W7EKK7D5OIZWCPTUX7H6MNECEJUXUIPR46Q7Q76V5V76EHE56N42F7Y');
  console.log(`✔ Balance Retrieved: ${balance.algo} ALGO (${balance.microAlgos} microAlgos)`);

  // 2. Test Blockchain Transaction Verification
  console.log('\nTesting BlockchainService.verifyTransaction (Simulated/Sandbox)...');
  const receiver = 'GD3W7EKK7D5OIZWCPTUX7H6MNECEJUXUIPR46Q7Q76V5V76EHE56N42F7Y';
  const verification = await BlockchainService.verifyTransaction(
    'sim_tx_12345_hash',
    receiver,
    10000000 // 10 ALGO
  );

  if (verification.success) {
    console.log('✔ Transaction Verification: SUCCESS (Correct)');
    console.log(`  Sender: ${verification.sender}`);
    console.log(`  Receiver: ${verification.receiver}`);
    console.log(`  Amount: ${verification.amount} microAlgos`);
  } else {
    console.error('❌ Transaction Verification: FAILED', verification.error);
    process.exit(1);
  }

  // 3. Test Database Payment status seeds
  console.log('\nTesting PaymentStatus records in SQLite...');
  const statuses = await prisma.paymentStatus.findMany();
  console.log(`✔ Found ${statuses.length} payment statuses:`, statuses.map((s) => s.name));
  
  const completedStatus = statuses.find((s) => s.name === 'COMPLETED');
  if (!completedStatus) {
    console.error('❌ COMPLETED payment status is missing from database seeds.');
    process.exit(1);
  }

  console.log('\n--- ALL ALGORAND & x402 UNIT TESTS PASSED ---');
}

runTests()
  .catch((err) => {
    console.error('Tests failed with error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
