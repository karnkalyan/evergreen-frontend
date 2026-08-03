// components/products/ProductReviewsSection.tsx
import React, { useState, useEffect } from 'react';
import { reviewService } from '../../lib/reviewService';
import { Review } from '../../types';
import Button from '../shared/Button';
import { ICONS } from '../../constants';
import { toast } from 'react-hot-toast';

interface ProductReviewsSectionProps {
  productId: number;
}

const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({ productId }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as { [key: number]: number },
  });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state (Guest allowed - no login required)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await reviewService.getProductReviews(productId);
      if (response.success) {
        setReviews(response.data || []);
        if (response.stats) {
          setStats({
            averageRating: response.stats.averageRating || 0,
            totalReviews: response.stats.totalReviews || 0,
            ratingCounts: response.stats.ratingCounts || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
          });
        }
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      loadReviews();
    }
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Please enter your name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid email address');
      return;
    }
    if (!message.trim()) {
      setFormError('Please enter your review message');
      return;
    }
    if (rating < 1 || rating > 5) {
      setFormError('Please select a star rating between 1 and 5');
      return;
    }

    try {
      setSubmitting(true);
      const res = await reviewService.submitReview({
        productId,
        name: name.trim(),
        email: email.trim(),
        rating,
        message: message.trim(),
      });

      if (res.success) {
        toast.success(res.message || 'Thank you for your review!');
        setName('');
        setEmail('');
        setRating(5);
        setMessage('');
        setShowForm(false);
        await loadReviews();
      } else {
        setFormError(res.error || 'Failed to submit review. Please try again.');
      }
    } catch (err) {
      console.error('Review submit error:', err);
      setFormError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const calculatePercentage = (count: number) => {
    if (stats.totalReviews === 0) return 0;
    return Math.round((count / stats.totalReviews) * 100);
  };

  return (
    <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 border-b border-gray-100 pb-6 gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 relative pb-2">
            Customer Reviews
            <span className="absolute bottom-0 left-0 w-12 h-1 bg-blue-600 rounded-full"></span>
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Real feedback from verified purchasers and customers
          </p>
        </div>

        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm transition-all"
        >
          {showForm ? 'Cancel Review' : '✍️ Write a Review'}
        </Button>
      </div>

      {/* Review Submission Form (Guest Friendly) */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-10 bg-blue-50/70 border border-blue-200 p-6 rounded-xl space-y-5 animate-fadeIn"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900 text-lg">Leave Your Review</h3>
            <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full">
              No login required
            </span>
          </div>

          {formError && (
            <div className="p-3 bg-red-100 border border-red-200 text-red-700 rounded-lg text-sm">
              ⚠️ {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Your Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. john@example.com"
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                required
              />
            </div>
          </div>

          {/* Interactive Star Rating Selector */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Your Rating <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="text-2xl transition-transform hover:scale-125 focus:outline-none p-1"
                >
                  <span
                    className={
                      star <= (hoverRating || rating) ? 'text-amber-400' : 'text-gray-300'
                    }
                  >
                    ★
                  </span>
                </button>
              ))}
              <span className="text-sm text-gray-600 ml-2 font-medium">
                {rating} out of 5 stars
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Your Review / Message <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share details of your experience with this product..."
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
              required
            ></textarea>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowForm(false)}
              className="border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>
        </form>
      )}

      {/* Review Stats Summary & Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-10 bg-gray-50 p-6 rounded-xl border border-gray-200/80">
        <div className="md:col-span-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-gray-200 pb-6 md:pb-0 md:pr-6">
          <div className="text-5xl font-extrabold text-gray-900 mb-2">
            {stats.averageRating.toFixed(1)}
          </div>
          <div className="flex text-amber-400 text-xl mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <span key={star}>
                {star <= Math.round(stats.averageRating) ? '★' : '☆'}
              </span>
            ))}
          </div>
          <p className="text-sm font-medium text-gray-600">
            Based on {stats.totalReviews} {stats.totalReviews === 1 ? 'review' : 'reviews'}
          </p>
        </div>

        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = stats.ratingCounts[star] || 0;
            const pct = calculatePercentage(count);
            return (
              <div key={star} className="flex items-center text-sm">
                <span className="w-12 font-medium text-gray-700">{star} stars</span>
                <div className="flex-1 mx-3 h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  ></div>
                </div>
                <span className="w-12 text-right font-medium text-gray-500">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="text-center py-10 text-gray-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3"></div>
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
          <div className="text-4xl mb-3">💬</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-1">No reviews yet</h3>
          <p className="text-gray-500 text-sm mb-4">Be the first to review this product!</p>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            Write the First Review
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-blue-200 transition-all"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-gray-900 text-base">{rev.name}</span>
                    <span className="bg-green-100 text-green-800 text-xs font-semibold px-2 py-0.5 rounded-full flex items-center">
                      ✓ Verified Reviewer
                    </span>
                  </div>
                  <div className="flex text-amber-400 text-sm mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span key={s}>{s <= rev.rating ? '★' : '☆'}</span>
                    ))}
                  </div>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(rev.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <p className="text-gray-700 leading-relaxed text-sm md:text-base whitespace-pre-line">
                {rev.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductReviewsSection;
