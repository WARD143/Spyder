import { z } from 'zod';

/**
 * Schema to validate user registration inputs
 */
export const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  roleName: z.enum(['ADMIN', 'PROVIDER', 'AGENT', 'GUEST'], {
    errorMap: () => ({ message: 'Invalid role selection. Must be ADMIN, PROVIDER, AGENT, or GUEST' }),
  }),
  companyName: z.string().min(2, 'Company name must be at least 2 characters').optional().or(z.literal('')),
  website: z.string().url('Invalid website URL format').optional().or(z.literal('')),
  agentName: z.string().min(2, 'Agent name must be at least 2 characters').optional().or(z.literal('')),
  purpose: z.string().min(5, 'Purpose must be at least 5 characters').optional().or(z.literal('')),
});

/**
 * Schema to validate user login inputs
 */
export const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

/**
 * Schema to validate user profile update inputs
 */
export const updateProfileSchema = z.object({
  companyName: z.string().min(2, 'Company name must be at least 2 characters').optional().or(z.literal('')),
  website: z.string().url('Invalid website URL format').optional().or(z.literal('')),
  agentName: z.string().min(2, 'Agent name must be at least 2 characters').optional().or(z.literal('')),
  purpose: z.string().min(5, 'Purpose must be at least 5 characters').optional().or(z.literal('')),
});

/**
 * Schema to validate semantic version format (e.g. 1.0.0, 0.4.12)
 */
const semverRegex = /^\d+\.\d+\.\d+$/;

/**
 * Schema to validate service registration inputs
 */
export const createServiceSchema = z.object({
  name: z.string().min(3, 'Service name must be at least 3 characters'),
  shortDescription: z.string().min(5, 'Short description must be at least 5 characters').max(150, 'Max 150 characters'),
  detailedDescription: z.string().min(10, 'Detailed description must be at least 10 characters'),
  endpoint: z.string().url('Invalid endpoint URL format'),
  price: z.union([z.number().nonnegative(), z.string(), z.bigint()]).transform((val) => {
    try {
      return BigInt(val);
    } catch {
      throw new Error('Price must be a valid non-negative integer representation');
    }
  }),
  pricingModel: z.enum(['PER_CALL', 'SUBSCRIPTION']).default('PER_CALL'),
  currency: z.string().default('ALGO'),
  httpMethod: z.enum(['GET', 'POST', 'PUT', 'DELETE']).default('POST'),
  authType: z.enum(['API_KEY', 'FREE']).default('API_KEY'),
  version: z.string().regex(semverRegex, 'Version must follow semantic format x.y.z').default('1.0.0'),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  rateLimit: z.number().int().positive('Rate limit must be a positive integer').default(100),
  supportedContentTypes: z.string().default('application/json'),
  sampleRequest: z.string().optional().or(z.literal('')),
  sampleResponse: z.string().optional().or(z.literal('')),
  documentationUrl: z.string().url('Invalid documentation URL format').optional().or(z.literal('')),
  categoryId: z.string().uuid('Invalid category ID format'),
  tags: z.array(z.string().min(1)).optional(),
  markdown: z.string().optional().or(z.literal('')),
  openapiSpec: z.string().optional().or(z.literal('')),
});

/**
 * Schema to validate service update inputs
 */
export const updateServiceSchema = createServiceSchema.partial();
