import { Router } from 'express';
import {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
  publishService,
  unpublishService,
  archiveService,
  restoreService,
  duplicateService,
  getServiceHealth,
} from '../controllers/service';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

/**
 * POST /services
 * Register a new service in draft status (restricted to Providers and Admins)
 */
router.post('/', authenticate, authorize('PROVIDER', 'ADMIN'), createService);

/**
 * GET /services
 * Search, filter, and paginate services public catalog
 */
router.get('/', getServices);

/**
 * GET /services/:id
 * Retrieve details for a specific service listing
 */
router.get('/:id', getServiceById);
router.get('/:id/health', getServiceHealth);

/**
 * PATCH /services/:id
 * Update listing parameters (restricted to Owner or Admin)
 */
router.patch('/:id', authenticate, updateService);

/**
 * DELETE /services/:id
 * Soft delete service listing (restricted to Owner or Admin)
 */
router.delete('/:id', authenticate, deleteService);

/**
 * POST /services/:id/publish
 * Change status to PUBLISHED
 */
router.post('/:id/publish', authenticate, publishService);

/**
 * POST /services/:id/unpublish
 * Change status to DRAFT
 */
router.post('/:id/unpublish', authenticate, unpublishService);

/**
 * POST /services/:id/archive
 * Change status to ARCHIVED
 */
router.post('/:id/archive', authenticate, archiveService);

/**
 * POST /services/:id/restore
 * Restore a soft-deleted service to active state
 */
router.post('/:id/restore', authenticate, restoreService);

/**
 * POST /services/:id/duplicate
 * Clone service configuration into a new draft listing
 */
router.post('/:id/duplicate', authenticate, duplicateService);

export default router;
