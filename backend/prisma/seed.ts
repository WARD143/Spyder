import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding platform data with featured module services...');

  // 1. Seed Roles
  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN' },
  });

  const providerRole = await prisma.role.upsert({
    where: { name: 'PROVIDER' },
    update: {},
    create: { name: 'PROVIDER' },
  });

  const agentRole = await prisma.role.upsert({
    where: { name: 'AGENT' },
    update: {},
    create: { name: 'AGENT' },
  });

  const guestRole = await prisma.role.upsert({
    where: { name: 'GUEST' },
    update: {},
    create: { name: 'GUEST' },
  });

  // 2. Seed Users
  const adminPassHash = await bcrypt.hash('AdminPass123!', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@aether.registry' },
    update: {},
    create: {
      email: 'admin@aether.registry',
      passwordHash: adminPassHash,
      roleId: adminRole.id,
    },
  });

  const providerPassHash = await bcrypt.hash('provider@aether.registry', 10);
  const providerUser = await prisma.user.upsert({
    where: { email: 'provider@aether.registry' },
    update: {},
    create: {
      email: 'provider@aether.registry',
      passwordHash: providerPassHash,
      roleId: providerRole.id,
    },
  });

  const agentPassHash = await bcrypt.hash('agent@aether.registry', 10);
  const agentUser = await prisma.user.upsert({
    where: { email: 'agent@aether.registry' },
    update: {},
    create: {
      email: 'agent@aether.registry',
      passwordHash: agentPassHash,
      roleId: agentRole.id,
    },
  });

  // 3. Seed Profiles
  const providerProfile = await prisma.providerProfile.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: {
      userId: providerUser.id,
      companyName: 'Aether Provider Inc.',
      website: 'https://provider.aether.registry',
    },
  });

  await prisma.agentProfile.upsert({
    where: { userId: agentUser.id },
    update: {},
    create: {
      userId: agentUser.id,
      agentName: 'Aether Translation Agent',
      purpose: 'Translates payload values between standards',
    },
  });

  // 4. Seed Categories
  const langCategory = await prisma.category.upsert({
    where: { name: 'Language' },
    update: {},
    create: { name: 'Language' },
  });

  const utilCategory = await prisma.category.upsert({
    where: { name: 'Utility' },
    update: {},
    create: { name: 'Utility' },
  });

  const dataCategory = await prisma.category.upsert({
    where: { name: 'Data Feed' },
    update: {},
    create: { name: 'Data Feed' },
  });

  const analyticsCategory = await prisma.category.upsert({
    where: { name: 'Analytics' },
    update: {},
    create: { name: 'Analytics' },
  });

  const aiCategory = await prisma.category.upsert({
    where: { name: 'AI Engine' },
    update: {},
    create: { name: 'AI Engine' },
  });

  const securityCategory = await prisma.category.upsert({
    where: { name: 'Security' },
    update: {},
    create: { name: 'Security' },
  });

  const mediaCategory = await prisma.category.upsert({
    where: { name: 'Media & Vision' },
    update: {},
    create: { name: 'Media & Vision' },
  });

  const defiCategory = await prisma.category.upsert({
    where: { name: 'Finance & DeFi' },
    update: {},
    create: { name: 'Finance & DeFi' },
  });

  // 5. Seed ServiceStatus and ServiceVisibility
  const draftStatus = await prisma.serviceStatus.upsert({
    where: { name: 'DRAFT' },
    update: {},
    create: { name: 'DRAFT' },
  });

  const publishedStatus = await prisma.serviceStatus.upsert({
    where: { name: 'PUBLISHED' },
    update: {},
    create: { name: 'PUBLISHED' },
  });

  const archivedStatus = await prisma.serviceStatus.upsert({
    where: { name: 'ARCHIVED' },
    update: {},
    create: { name: 'ARCHIVED' },
  });

  const publicVisibility = await prisma.serviceVisibility.upsert({
    where: { name: 'PUBLIC' },
    update: {},
    create: { name: 'PUBLIC' },
  });

  const privateVisibility = await prisma.serviceVisibility.upsert({
    where: { name: 'PRIVATE' },
    update: {},
    create: { name: 'PRIVATE' },
  });

  // Seed PaymentStatus records
  await prisma.paymentStatus.upsert({
    where: { name: 'PENDING' },
    update: {},
    create: { name: 'PENDING' },
  });

  await prisma.paymentStatus.upsert({
    where: { name: 'COMPLETED' },
    update: {},
    create: { name: 'COMPLETED' },
  });

  await prisma.paymentStatus.upsert({
    where: { name: 'FAILED' },
    update: {},
    create: { name: 'FAILED' },
  });

  await prisma.paymentStatus.upsert({
    where: { name: 'REFUNDED' },
    update: {},
    create: { name: 'REFUNDED' },
  });

  // 6. Clean up old services/endpoints/tags
  await prisma.service.deleteMany({});
  await prisma.tag.deleteMany({});

  const createTagRelation = (name: string) => ({
    tag: {
      connectOrCreate: {
        where: { name },
        create: { name },
      },
    },
  });

  // Service 1: Translation Core API
  const s1 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'Translation Core API',
      slug: 'translation',
      shortDescription: 'High throughput semantic text parser and translator payload converter.',
      detailedDescription: 'An enterprise-grade JSON conversion and schema mapping API designed for autonomous agents. Translates unstructured text into structured representations according to target specs.',
      endpoint: 'http://localhost:5000/api/services/translation',
      price: BigInt(10000000), // 10 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '1.0.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 50,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ text: "Hello agent", target: "es" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", translated: "Hola agente" }, null, 2),
      documentationUrl: 'http://localhost:5000/api/docs',
      healthStatus: 'HEALTHY',
      categoryId: langCategory.id,
      tags: { create: [createTagRelation('translation'), createTagRelation('utility'), createTagRelation('nlp')] },
      versions: { create: [{ version: '1.0.0', changelog: 'Initial stable release of Translation Core API.' }] },
      documentation: { create: { markdown: '# Translation Core API Documentation\n\nWelcome to the Translation Core API.' } },
      analytics: { create: { views: 340, invocationsCount: 2450, totalRevenue: BigInt(24500000000), averageLatencyMs: 85 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/translation', httpMethod: 'POST' } }
    },
  });

  // Service 2: File Compressor Node
  const s2 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'File Compressor Node',
      slug: 'file-compressor-node',
      shortDescription: 'Lossless compression for raw file data transfers.',
      detailedDescription: 'Implements gzip/bzip compression mechanisms on base64 payloads to optimize agent-to-agent binary transfers.',
      endpoint: 'http://localhost:5000/api/services/compress',
      price: BigInt(50000000), // 50 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '1.2.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 20,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ data: "SGVsbG8gV29ybGQ=" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", sizeReductionRatio: "45.0%" }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: utilCategory.id,
      tags: { create: [createTagRelation('compress'), createTagRelation('utility')] },
      versions: { create: [{ version: '1.2.0', changelog: 'Added Brotli compression.' }] },
      documentation: { create: { markdown: '# File Compressor Node\n\nLossless compression algorithms.' } },
      analytics: { create: { views: 210, invocationsCount: 890, totalRevenue: BigInt(44500000000), averageLatencyMs: 140 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/compress', httpMethod: 'POST' } }
    },
  });

  // Service 3: Vector Embeddings Generator
  const s3 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'Vector Embeddings Generator',
      slug: 'vector-embeddings-generator',
      shortDescription: 'High-dimensional 1536-d text embedding generator for vector indexing.',
      detailedDescription: 'Converts unstructured text strings into normalized 1536-dimensional embedding vectors for semantic search, retrieval-augmented generation (RAG), and agent memory stores.',
      endpoint: 'http://localhost:5000/api/services/embeddings',
      price: BigInt(15000000), // 15 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '2.1.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 100,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ input: "Query vector search payload", model: "aether-embed-v2" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", dimensions: 1536, embedding: [-0.0241, 0.8123, -0.4019] }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: aiCategory.id,
      tags: { create: [createTagRelation('embeddings'), createTagRelation('ai'), createTagRelation('rag')] },
      versions: { create: [{ version: '2.1.0', changelog: 'Upgraded model matrix to 1536-d accuracy.' }] },
      documentation: { create: { markdown: '# Vector Embeddings Generator\n\nGenerates dense vector representations for agent search.' } },
      analytics: { create: { views: 420, invocationsCount: 1840, totalRevenue: BigInt(27600000000), averageLatencyMs: 95 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/embeddings', httpMethod: 'POST' } }
    },
  });

  // Service 4: AI Sentiment & Emotion Analyzer
  const s4 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'AI Sentiment & Emotion Analyzer',
      slug: 'ai-sentiment-analyzer',
      shortDescription: 'Multi-label emotion detection and sentiment scoring for feedback payloads.',
      detailedDescription: 'Analyzes agent incoming dialogue, support tickets, and market sentiment. Returns confidence metrics across joy, fear, sadness, and anger.',
      endpoint: 'http://localhost:5000/api/services/sentiment',
      price: BigInt(2000000), // 2 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '1.0.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 150,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ text: "The network execution was exceptionally fast and reliable!" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", analysis: { sentiment: "POSITIVE", score: 0.88 } }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: analyticsCategory.id,
      tags: { create: [createTagRelation('sentiment'), createTagRelation('analytics'), createTagRelation('nlp')] },
      versions: { create: [{ version: '1.0.0', changelog: 'Initial release.' }] },
      documentation: { create: { markdown: '# AI Sentiment Analyzer\n\nNLP classifier endpoint.' } },
      analytics: { create: { views: 310, invocationsCount: 1420, totalRevenue: BigInt(2840000000), averageLatencyMs: 65 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/sentiment', httpMethod: 'POST' } }
    },
  });

  // Service 5: Smart Contract Auditor AI
  const s5 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'Smart Contract Auditor AI',
      slug: 'smart-contract-auditor-ai',
      shortDescription: 'Automated static analysis & reentrancy check engine for TEAL smart contracts.',
      detailedDescription: 'Performs deep symbolic execution on Algorand TEAL and PyTeal smart contracts, detecting reentrancy, unhandled asset transfers, and logic bugs.',
      endpoint: 'http://localhost:5000/api/services/audit',
      price: BigInt(100000000), // 100 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '3.0.1',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 10,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ code: "# TEAL v8\ntxn Amount\npushint 1000", targetLang: "TEAL" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", auditReport: { securityScore: 92, riskLevel: "LOW" } }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: securityCategory.id,
      tags: { create: [createTagRelation('security'), createTagRelation('audit'), createTagRelation('teal')] },
      versions: { create: [{ version: '3.0.1', changelog: 'Support for TEAL v9 opcodes.' }] },
      documentation: { create: { markdown: '# Smart Contract Auditor\n\nStatic security scanner.' } },
      analytics: { create: { views: 580, invocationsCount: 420, totalRevenue: BigInt(42000000000), averageLatencyMs: 450 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/audit', httpMethod: 'POST' } }
    },
  });

  // Service 6: On-Chain Risk & Fraud Score Oracle
  const s6 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'On-Chain Risk & Fraud Score Oracle',
      slug: 'on-chain-risk-score-oracle',
      shortDescription: 'Real-time credit risk, transaction anomaly, and sybil scoring for wallet addresses.',
      detailedDescription: 'Queries graph neural networks to score Algorand addresses for suspicious activity, sanction lists, and bot likelihood before initiating agent transfers.',
      endpoint: 'http://localhost:5000/api/services/risk-score',
      price: BigInt(8000000), // 8 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'GET',
      authType: 'FREE',
      version: '1.4.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 200,
      supportedContentTypes: 'application/json',
      sampleRequest: 'GET /api/services/risk-score?address=ALGO_SENDER_WALLET_SAMPLE',
      sampleResponse: JSON.stringify({ status: "success", riskMetrics: { riskScore: 12, riskCategory: "VERY_LOW_RISK" } }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: dataCategory.id,
      tags: { create: [createTagRelation('oracle'), createTagRelation('risk'), createTagRelation('blockchain')] },
      versions: { create: [{ version: '1.4.0', changelog: 'Added real-time OFAC sanction list crosscheck.' }] },
      documentation: { create: { markdown: '# On-Chain Risk Oracle\n\nFraud and risk scoring API.' } },
      analytics: { create: { views: 290, invocationsCount: 1980, totalRevenue: BigInt(15840000000), averageLatencyMs: 40 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/risk-score', httpMethod: 'GET' } }
    },
  });

  // Service 7: OCR Document & Invoice Parser
  const s7 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'OCR Document & Invoice Parser',
      slug: 'ocr-document-invoice-parser',
      shortDescription: 'Extracts key-value pairs, invoices, and tabular data from PDF/images into JSON.',
      detailedDescription: 'Computer vision engine designed for autonomous procurement agents. Parses invoices, receipts, and contracts with 99% layout precision.',
      endpoint: 'http://localhost:5000/api/services/ocr-parser',
      price: BigInt(12000000), // 12 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '2.0.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 30,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ documentUrl: "https://example.com/invoice.pdf", documentType: "INVOICE" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", extractedData: { invoiceNumber: "INV-2026-9812", totalAmount: 162.00 } }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: utilCategory.id,
      tags: { create: [createTagRelation('ocr'), createTagRelation('parser'), createTagRelation('utility')] },
      versions: { create: [{ version: '2.0.0', changelog: 'Multilingual document support.' }] },
      documentation: { create: { markdown: '# OCR Document Parser\n\nInvoice and table extraction.' } },
      analytics: { create: { views: 180, invocationsCount: 760, totalRevenue: BigInt(9120000000), averageLatencyMs: 310 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/ocr-parser', httpMethod: 'POST' } }
    },
  });

  // Service 8: Generative Image & Super-Res Engine
  const s8 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'Generative Image & Super-Res Engine',
      slug: 'generative-image-super-res-engine',
      shortDescription: 'Generative image creation and 4x super-resolution upscaling for agent assets.',
      detailedDescription: 'Diffusion-based microservice that creates high resolution visual representations, marketing assets, and dynamic diagrams on-demand.',
      endpoint: 'http://localhost:5000/api/services/image-gen',
      price: BigInt(25000000), // 25 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'POST',
      authType: 'API_KEY',
      version: '1.5.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 15,
      supportedContentTypes: 'application/json',
      sampleRequest: JSON.stringify({ prompt: "Futuristic AI node ecosystem", resolution: "1024x1024" }, null, 2),
      sampleResponse: JSON.stringify({ status: "success", imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe" }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: mediaCategory.id,
      tags: { create: [createTagRelation('image'), createTagRelation('media'), createTagRelation('generation')] },
      versions: { create: [{ version: '1.5.0', changelog: 'Added 4x latent upscaling.' }] },
      documentation: { create: { markdown: '# Generative Image Engine\n\nGenerates media assets for agent workflows.' } },
      analytics: { create: { views: 490, invocationsCount: 1120, totalRevenue: BigInt(28000000000), averageLatencyMs: 1420 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/image-gen', httpMethod: 'POST' } }
    },
  });

  // Service 9: ASA Token Swap Liquidity Oracle
  const s9 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'ASA Token Swap Liquidity Oracle',
      slug: 'asa-token-swap-liquidity-oracle',
      shortDescription: 'Real-time DEX liquidity aggregator and optimal route pricing oracle for ASAs.',
      detailedDescription: 'Provides autonomous arbitrage and settlement agents with real-time slippage, optimal routing across Tinyman and Pact AMMs, and execution quotes.',
      endpoint: 'http://localhost:5000/api/services/swap-oracle',
      price: BigInt(3000000), // 3 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'GET',
      authType: 'FREE',
      version: '1.1.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 300,
      supportedContentTypes: 'application/json',
      sampleRequest: 'GET /api/services/swap-oracle?from=ALGO&to=USDC&amount=10',
      sampleResponse: JSON.stringify({ status: "success", quote: { pair: "ALGO/USDC", expectedOutput: "2.8500" } }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: defiCategory.id,
      tags: { create: [createTagRelation('defi'), createTagRelation('oracle'), createTagRelation('dex')] },
      versions: { create: [{ version: '1.1.0', changelog: 'Added Pact liquidity pool routing.' }] },
      documentation: { create: { markdown: '# ASA Token Swap Oracle\n\nDEX pricing quotes.' } },
      analytics: { create: { views: 360, invocationsCount: 3120, totalRevenue: BigInt(9360000000), averageLatencyMs: 35 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/swap-oracle', httpMethod: 'GET' } }
    },
  });

  // Service 10: Weather Data Oracle (Published)
  const s10 = await prisma.service.create({
    data: {
      providerProfileId: providerProfile.id,
      name: 'Weather Data Oracle',
      slug: 'weather-data-oracle',
      shortDescription: 'Real-time global weather parameters structured as JSON.',
      detailedDescription: 'Fetch atmospheric pressure, humidity, temperatures, and wind logs for coordinates globally. Updated every 10 minutes.',
      endpoint: 'http://localhost:5000/api/services/weather',
      price: BigInt(5000000), // 5 ALGO
      pricingModel: 'PER_CALL',
      currency: 'ALGO',
      httpMethod: 'GET',
      authType: 'FREE',
      version: '1.0.0',
      status: 'PUBLISHED',
      statusId: publishedStatus.id,
      visibility: 'PUBLIC',
      visibilityId: publicVisibility.id,
      rateLimit: 200,
      supportedContentTypes: 'application/json',
      sampleRequest: 'GET /api/services/weather?lat=37.7749&lon=-122.4194',
      sampleResponse: JSON.stringify({ status: "success", weather: { temperatureCelsius: 18.5, condition: "Clear Skies" } }, null, 2),
      healthStatus: 'HEALTHY',
      categoryId: dataCategory.id,
      tags: { create: [createTagRelation('weather'), createTagRelation('oracle'), createTagRelation('data')] },
      versions: { create: [{ version: '1.0.0', changelog: 'Production stable release.' }] },
      documentation: { create: { markdown: '# Weather Oracle\n\nProduction weather API.' } },
      analytics: { create: { views: 240, invocationsCount: 1650, totalRevenue: BigInt(8250000000), averageLatencyMs: 50 } },
      endpointRelation: { create: { url: 'http://localhost:5000/api/services/weather', httpMethod: 'GET' } }
    },
  });

  // 7. Seed Reviews
  await prisma.review.createMany({
    data: [
      {
        serviceId: s1.id,
        userId: agentUser.id,
        rating: 5,
        title: 'Outstanding translator agent tool!',
        comment: 'Very reliable and fast translations. The latency is super low (average 85ms) and error rates are non-existent.',
      },
      {
        serviceId: s1.id,
        userId: adminUser.id,
        rating: 4,
        title: 'Solid enterprise-grade schema mapping',
        comment: 'Great features. The API is clean and complies perfectly with schema mapping standards.',
      },
      {
        serviceId: s2.id,
        userId: agentUser.id,
        rating: 5,
        title: 'Perfect compression efficiency',
        comment: 'Saved over 45% bandwidth for our agent transfer payloads. Highly recommended!',
      },
      {
        serviceId: s3.id,
        userId: agentUser.id,
        rating: 5,
        title: 'Essential RAG embedding generator',
        comment: 'Accurate 1536-dimensional embeddings for our AI memory store. Extremely fast response time.',
      },
      {
        serviceId: s5.id,
        userId: adminUser.id,
        rating: 5,
        title: 'Caught critical TEAL vulnerability',
        comment: 'Detected an unchecked asset transfer before smart contract deployment. Saved our protocol!',
      },
      {
        serviceId: s6.id,
        userId: agentUser.id,
        rating: 5,
        title: 'Blazing fast risk scoring',
        comment: '40ms average response time makes it seamless to verify counterparty wallets before payment.',
      },
    ],
  });

  console.log('Seeding completed successfully!');
  console.log({
    admin: adminUser.email,
    provider: providerUser.email,
    agent: agentUser.email,
    featuredServicesCount: 10,
  });
}

main()
  .catch((e) => {
    console.error('Error occurred seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
