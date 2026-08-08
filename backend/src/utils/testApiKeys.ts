import { ApiKeyService } from '../services/ApiKeyService';
import { RateLimitingService } from '../services/RateLimitingService';
import { prisma } from '../config/db';

async function runTests() {
  console.log('--- STARTING PHASE 6 API ACCESS MANAGEMENT INTEGRATION TESTS ---');

  try {
    // 1. Fetch a user and a service to associate the test key with
    const testUser = await prisma.user.findFirst({ include: { role: true } });
    const testService = await prisma.service.findFirst();

    if (!testUser) {
      console.error('Error: No users found in database. Run database seed first.');
      process.exit(1);
    }
    if (!testService) {
      console.error('Error: No services found in database. Run database seed first.');
      process.exit(1);
    }

    console.log(`Using Test User ID: ${testUser.id} (${testUser.role.name})`);
    console.log(`Using Test Service ID: ${testService.id} (${testService.name})`);

    // 2. Test Key Generation
    console.log('\nTesting API Key generation...');
    const name = 'Test Verification Key';
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 10); // 10 days in future
    const scopes = ['READ', 'INVOKE'];

    const result = await ApiKeyService.generateKey(
      name,
      testService.id,
      testUser.id,
      expiresAt,
      scopes
    );

    const plaintextKey = result.apiKey;
    const keyId = result.record?.id;

    console.log(`✔ Key generated successfully.`);
    console.log(`  Plaintext Key: ${plaintextKey}`);
    console.log(`  Key Hash: ${result.record?.keyHash}`);
    console.log(`  Display Prefix: ${result.record?.displayPrefix}`);
    console.log(`  Scopes: ${result.record?.scopes}`);

    // 3. Test Key Validation (Success)
    console.log('\nTesting API Key validation (valid)...');
    const validCheck = await ApiKeyService.validateKey(plaintextKey, 'INVOKE');
    console.log(`✔ Key validation result: ${validCheck.isValid ? 'VALID' : 'INVALID'}`);
    if (!validCheck.isValid) throw new Error('Expected key to be valid');

    // 4. Test Key Scope matching
    console.log('\nTesting scope permissions checks...');
    const scopeCheck1 = await ApiKeyService.validateKey(plaintextKey, 'READ');
    console.log(`✔ READ scope matching: ${scopeCheck1.isValid ? 'AUTHORIZED' : 'DENIED'}`);
    if (!scopeCheck1.isValid) throw new Error('Expected key to have READ scope');

    const scopeCheck2 = await ApiKeyService.validateKey(plaintextKey, 'ADMIN');
    console.log(`✔ ADMIN scope matching: ${scopeCheck2.isValid ? 'AUTHORIZED' : 'DENIED'}`);
    if (scopeCheck2.isValid) throw new Error('Expected key to NOT have ADMIN scope');

    // 5. Test Key Rotation
    console.log('\nTesting API Key rotation...');
    const rotated = await ApiKeyService.rotateKey(keyId!, testUser.id, testUser.role.name);
    const newPlaintext = rotated.apiKey;

    console.log(`✔ Key rotated successfully.`);
    console.log(`  New Plaintext Key: ${newPlaintext}`);
    console.log(`  New Display Prefix: ${rotated.record?.displayPrefix}`);

    // Verify old key is now invalid
    console.log('Checking old key status (should be invalid)...');
    const oldKeyCheck = await ApiKeyService.validateKey(plaintextKey);
    console.log(`✔ Old key status: ${oldKeyCheck.isValid ? 'VALID (Error)' : 'INVALID (Correct)'}`);
    if (oldKeyCheck.isValid) throw new Error('Expected rotated old key to be invalid');

    // Verify new key is valid
    console.log('Checking new key status (should be valid)...');
    const newKeyCheck = await ApiKeyService.validateKey(newPlaintext, 'INVOKE');
    console.log(`✔ New key status: ${newKeyCheck.isValid ? 'VALID' : 'INVALID'}`);
    if (!newKeyCheck.isValid) throw new Error('Expected rotated new key to be valid');

    // 6. Test Rate Limiting sliding window
    console.log('\nTesting Rate Limiting sliding window (Max 5 requests allowed in loop)...');
    
    // Set a mock rate limit configuration in db
    await prisma.rateLimit.upsert({
      where: { key: `rl:key:${keyId}` },
      update: { requestsLimit: 5, windowSeconds: 10 },
      create: {
        key: `rl:key:${keyId}`,
        type: 'API_KEY',
        targetId: keyId!,
        requestsLimit: 5,
        windowSeconds: 10,
      },
    });

    let allowedCount = 0;
    let blockedCount = 0;

    for (let i = 0; i < 7; i++) {
      const rlCheck = await RateLimitingService.checkRateLimit({
        apiKeyId: keyId,
        userId: testUser.id,
        serviceId: testService.id,
      });

      if (rlCheck.allowed) {
        allowedCount++;
      } else {
        blockedCount++;
      }
    }

    console.log(`✔ Requests allowed: ${allowedCount}`);
    console.log(`✔ Requests blocked: ${blockedCount}`);
    if (allowedCount !== 5 || blockedCount !== 2) {
      throw new Error(`Expected exactly 5 allowed and 2 blocked, but got: allowed=${allowedCount}, blocked=${blockedCount}`);
    }

    // 7. Clean up test key
    console.log('\nTesting API Key Revocation...');
    await ApiKeyService.revokeKey(keyId!, testUser.id, testUser.role.name);
    console.log('✔ Key revoked.');

    // Verify status revoked
    const revokedCheck = await ApiKeyService.validateKey(newPlaintext);
    console.log(`✔ Revoked key validation: ${revokedCheck.isValid ? 'VALID' : 'REVOKED (Correct)'}`);
    if (revokedCheck.isValid) throw new Error('Expected revoked key to be invalid');

    console.log('\n--- ALL API ACCESS MANAGEMENT TESTS COMPLETED SUCCESSFULLY ---');
    process.exit(0);

  } catch (err) {
    console.error('\n❌ Test execution failed with error:', err);
    process.exit(1);
  }
}

runTests();
