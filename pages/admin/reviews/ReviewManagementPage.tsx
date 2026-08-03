// pages/admin/reviews/ReviewManagementPage.tsx
import React, { useState, useEffect } from 'react';
import { Review, ReviewStatus } from '../../../types';
import { reviewService } from '../../../lib/reviewService';
import Button from '../../../components/shared/Button';
import TableControls from '../../../components/admin/TableControls';
import AdminPagination from '../../../components/admin/AdminPagination';
import { toast } from 'react-hot-toast';
import { Search, Filter, Star, Eye, EyeOff, Trash2, CheckCircle2, AlertCircle, MessageSquare } from 'lucide-react';

const ReviewManagementPage: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    hidden: 0,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const ITEMS_PER_PAGE = 10;

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const response = await reviewService.getAdminReviews({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: searchTerm.trim() || undefined,
      });

      if (response.success) {
        setReviews(response.data || []);
        if (response.pagination) {
          setTotalPages(response.pagination.totalPages || 1);
        }
        if (response.stats) {
          setStats(response.stats);
        }
      } else {
        toast.error('Failed to load reviews');
      }
    } catch (error) {
      console.error('Error fetching admin reviews:', error);
      toast.error('Error fetching reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [currentPage, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchReviews();
  };

  const handleStatusChange = async (reviewId: number, newStatus: ReviewStatus) => {
    try {
      const res = await reviewService.updateReviewStatus(reviewId, newStatus);
      if (res.success) {
        toast.success(`Review status changed to ${newStatus}`);
        fetchReviews();
      } else {
        toast.error(res.error || 'Failed to update status');
      }
    } catch (error) {
      console.error('Status update error:', error);
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (reviewId: number) => {
    try {
      const res = await reviewService.deleteReview(reviewId);
      if (res.success) {
        toast.success('Review removed successfully');
        setDeleteConfirmId(null);
        fetchReviews();
      } else {
        toast.error(res.error || 'Failed to remove review');
      }
    } catch (error) {
      console.error('Delete review error:', error);
      toast.error('Failed to delete review');
    }
  };

  const renderStatusBadge = (status: ReviewStatus) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle2 className="w-3 h-3 mr-1 text-green-600" />
            Approved / Visible
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <AlertCircle className="w-3 h-3 mr-1 text-yellow-600" />
            Pending Review
          </span>
        );
      case 'HIDDEN':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            <EyeOff className="w-3 h-3 mr-1 text-gray-500" />
            Hidden
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-7 h-7 text-blue-600" />
            Product Reviews Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage customer feedback, show or hide reviews, and delete inappropriate content.
          </p>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Reviews</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</h3>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            💬
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Approved & Visible</p>
            <h3 className="text-2xl font-bold text-green-600 mt-1">{stats.approved}</h3>
          </div>
          <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center font-bold">
            ✓
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Pending Moderation</p>
            <h3 className="text-2xl font-bold text-yellow-600 mt-1">{stats.pending}</h3>
          </div>
          <div className="w-10 h-10 rounded-full bg-yellow-50 text-yellow-600 flex items-center justify-center font-bold">
            ⏳
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Hidden Reviews</p>
            <h3 className="text-2xl font-bold text-gray-600 mt-1">{stats.hidden}</h3>
          </div>
          <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold">
            🙈
          </div>
        </div>
      </div>

      {/* Table Controls (Search & Filter) */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {['ALL', 'APPROVED', 'PENDING', 'HIDDEN'].map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === status
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {status === 'ALL'
                  ? 'All Reviews'
                  : status === 'APPROVED'
                  ? 'Approved'
                  : status === 'PENDING'
                  ? 'Pending'
                  : 'Hidden'}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <form onSubmit={handleSearch} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search name, email, product..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <Button type="submit" size="sm" className="bg-blue-600 text-white">
              Search
            </Button>
          </form>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3"></div>
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-700">No reviews found</h3>
            <p className="text-xs text-gray-500 mt-1">Try clearing filters or search query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold border-b border-gray-200">
                  <th className="py-3.5 px-4">Reviewer</th>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Rating</th>
                  <th className="py-3.5 px-4">Message</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-sm">
                {reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-gray-50 transition-colors">
                    {/* Reviewer info */}
                    <td className="py-4 px-4 font-medium text-gray-900">
                      <div>{rev.name}</div>
                      <div className="text-xs text-gray-500">{rev.email}</div>
                    </td>

                    {/* Product info */}
                    <td className="py-4 px-4">
                      {rev.product ? (
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-blue-600 max-w-xs truncate block">
                            {rev.product.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">Product #{rev.productId}</span>
                      )}
                    </td>

                    {/* Rating stars */}
                    <td className="py-4 px-4">
                      <div className="flex items-center text-amber-400 font-bold text-xs">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span key={star}>{star <= rev.rating ? '★' : '☆'}</span>
                        ))}
                        <span className="ml-1 text-gray-700">({rev.rating})</span>
                      </div>
                    </td>

                    {/* Message snippet */}
                    <td className="py-4 px-4 max-w-md">
                      <p className="text-gray-700 text-xs md:text-sm line-clamp-2" title={rev.message}>
                        {rev.message}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4 whitespace-nowrap">{renderStatusBadge(rev.status)}</td>

                    {/* Created Date */}
                    <td className="py-4 px-4 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(rev.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2">
                        {rev.status === 'APPROVED' ? (
                          <button
                            onClick={() => handleStatusChange(rev.id, 'HIDDEN')}
                            title="Hide Review"
                            className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <EyeOff className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(rev.id, 'APPROVED')}
                            title="Approve / Show Review"
                            className="p-1.5 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}

                        {deleteConfirmId === rev.id ? (
                          <div className="flex items-center space-x-1">
                            <button
                              onClick={() => handleDelete(rev.id)}
                              className="px-2 py-1 bg-red-600 text-white rounded text-xs font-semibold"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirmId(rev.id)}
                            title="Delete Review"
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!loading && reviews.length > 0 && (
          <div className="p-4 border-t border-gray-200">
            <AdminPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewManagementPage;
