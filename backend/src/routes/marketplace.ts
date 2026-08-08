import { Router } from 'express';
import {
  getMarketplaceHome,
  getFeaturedServices,
  getTrendingServices,
  getNewServices,
  getPopularServices,
  getProvidersList,
  getProviderById,
  getProviderTrustReport,
  getSearchSuggestions,
  getRecommendedServices,
  createReview,
  updateReview,
  deleteReview,
  voteReviewHelpful,
  createBookmark,
  deleteBookmark,
  getBookmarks,
  compareServices,
} from '../controllers/marketplace';
import { authenticate } from '../middleware/auth';

const router = Router();

// Marketplace Landing lists
router.get('/marketplace', getMarketplaceHome);
router.get('/marketplace/featured', getFeaturedServices);
router.get('/marketplace/trending', getTrendingServices);
router.get('/marketplace/new', getNewServices);
router.get('/marketplace/popular', getPopularServices);

// Autocomplete and Suggestions
router.get('/services/search', getSearchSuggestions);
router.get('/services/recommended', getRecommendedServices);

// Providers Catalog
router.get('/providers', getProvidersList);
router.get('/providers/:id', getProviderById);
router.get('/providers/:id/trust', getProviderTrustReport);

// Reviews management (requires authenticate)
router.post('/reviews', authenticate, createReview);
router.patch('/reviews/:id', authenticate, updateReview);
router.delete('/reviews/:id', authenticate, deleteReview);
router.post('/reviews/:id/vote', authenticate, voteReviewHelpful);

// Bookmarks management (requires authenticate)
router.post('/bookmarks', authenticate, createBookmark);
router.delete('/bookmarks/:id', authenticate, deleteBookmark);
router.get('/bookmarks', authenticate, getBookmarks);

// Product comparison
router.post('/compare', compareServices);

export default router;
