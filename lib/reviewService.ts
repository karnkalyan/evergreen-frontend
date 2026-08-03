// lib/reviewService.ts
import { apiRequest, publicApiRequest } from './api';
import { Review, ReviewStatus } from '../types';

export interface SubmitReviewData {
  productId: number;
  name: string;
  email: string;
  rating: number;
  message: string;
}

export interface ProductReviewsResponse {
  success: boolean;
  data: Review[];
  stats: {
    averageRating: number;
    totalReviews: number;
    ratingCounts: { [key: number]: number };
  };
}

export interface AdminReviewsResponse {
  success: boolean;
  data: Review[];
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    totalCount: number;
  };
  stats: {
    total: number;
    approved: number;
    pending: number;
    hidden: number;
  };
}

export const reviewService = {
  // Public - submit a new review (no auth needed)
  submitReview: async (reviewData: SubmitReviewData): Promise<{ success: boolean; message?: string; data?: Review; error?: string }> => {
    try {
      const response = await publicApiRequest('/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData),
      });
      return response;
    } catch (error: any) {
      console.error('Error submitting review:', error);
      return { success: false, error: error?.message || 'Failed to submit review' };
    }
  },

  // Public - get approved reviews for a product
  getProductReviews: async (productId: number): Promise<ProductReviewsResponse> => {
    try {
      const response = await publicApiRequest(`/reviews/product/${productId}`);
      return response;
    } catch (error: any) {
      console.error('Error fetching product reviews:', error);
      return {
        success: false,
        data: [],
        stats: {
          averageRating: 0,
          totalReviews: 0,
          ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        },
      };
    }
  },

  // Admin - get paginated reviews for management
  getAdminReviews: async (params: { page?: number; limit?: number; status?: string; search?: string } = {}): Promise<AdminReviewsResponse> => {
    try {
      const query = new URLSearchParams();
      if (params.page) query.append('page', params.page.toString());
      if (params.limit) query.append('limit', params.limit.toString());
      if (params.status) query.append('status', params.status);
      if (params.search) query.append('search', params.search);

      const response = await apiRequest(`/reviews/admin?${query.toString()}`);
      return response;
    } catch (error: any) {
      console.error('Error fetching admin reviews:', error);
      return {
        success: false,
        data: [],
        pagination: { page: 1, limit: 10, totalPages: 1, totalCount: 0 },
        stats: { total: 0, approved: 0, pending: 0, hidden: 0 },
      };
    }
  },

  // Admin - update review status (APPROVED / PENDING / HIDDEN)
  updateReviewStatus: async (reviewId: number, status: ReviewStatus): Promise<{ success: boolean; message?: string; data?: Review; error?: string }> => {
    try {
      const response = await apiRequest(`/reviews/admin/${reviewId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      return response;
    } catch (error: any) {
      console.error('Error updating review status:', error);
      return { success: false, error: error?.message || 'Failed to update review status' };
    }
  },

  // Admin - delete/remove review
  deleteReview: async (reviewId: number): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      const response = await apiRequest(`/reviews/admin/${reviewId}`, {
        method: 'DELETE',
      });
      return response;
    } catch (error: any) {
      console.error('Error deleting review:', error);
      return { success: false, error: error?.message || 'Failed to delete review' };
    }
  },
};
