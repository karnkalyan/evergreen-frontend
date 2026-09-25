import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderService } from '../../lib/orderService';
import { shippingService } from '../../lib/shippingService';
import { countryService } from '../../lib/countryService';
import { paymentMethodService } from '../../lib/paymentMethodService';
import { websiteSettingsService } from '../../lib/websiteSettingsService';
import { Order } from '../../types';
import Button from '../../components/shared/Button';
import InvoiceModal from '../../components/shared/InvoiceModal';
import { toast } from 'react-hot-toast';

// Status Components
const OrderStatusBadge: React.FC<{ status: Order['status'] }> = ({ status }) => {
  const getStatusConfig = (status: Order['status']) => {
    const config = {
      pending: { class: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Pending' },
      confirmed: { class: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Confirmed' },
      processing: { class: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Processing' },
      shipped: { class: 'bg-purple-100 text-purple-800 border-purple-200', label: 'Shipped' },
      delivered: { class: 'bg-green-100 text-green-800 border-green-200', label: 'Delivered' },
      cancelled: { class: 'bg-red-100 text-red-800 border-red-200', label: 'Cancelled' },
      completed: { class: 'bg-green-100 text-green-800 border-green-200', label: 'Completed' },
      pending_payment: { class: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Pending Payment' }
    };
    return config[status] || config.pending;
  };

  const config = getStatusConfig(status);
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border ${config.class}`}>
      {config.label}
    </span>
  );
};

const PaymentStatusBadge: React.FC<{ status: Order['paymentStatus'] }> = ({ status }) => {
  const getStatusConfig = (status: Order['paymentStatus']) => {
    const config = {
      pending: { class: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Pending' },
      paid: { class: 'bg-green-100 text-green-800 border-green-200', label: 'Paid' },
      failed: { class: 'bg-red-100 text-red-800 border-red-200', label: 'Failed' },
      refunded: { class: 'bg-purple-100 text-purple-800 border-purple-200', label: 'Refunded' },
      partially_refunded: { class: 'bg-purple-100 text-purple-800 border-purple-200', label: 'Partially Refunded' }
    };
    return config[status] || config.pending;
  };

  const config = getStatusConfig(status);
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border ${config.class}`}>
      {config.label}
    </span>
  );
};


// Order Item Component
const OrderItem: React.FC<{ item: any; currencySymbol: string }> = ({ item, currencySymbol }) => {
  const getImageUrl = () => {
    if (item.product?.images && item.product.images.length > 0) {
      const firstImage = item.product.images[0];
      return typeof firstImage === 'string' ? firstImage : firstImage.url;
    }
    if (item.productSnapshot?.images && item.productSnapshot.images.length > 0) {
      const firstImage = item.productSnapshot.images[0];
      return typeof firstImage === 'string' ? firstImage : firstImage.url;
    }
    return '/placeholder-image.jpg';
  };

  const getProductName = () => {
    return item.product?.name || item.productName || item.productSnapshot?.name || 'Unknown Product';
  };

  const getVariantLabel = () => {
    return item.variantLabel || item.variantOption?.label || 'Standard';
  };

  const getVariantDetails = () => {
    if (item.variantOption) {
      const variant = item.variantOption;
      const variantShipping = variant.variant;
      const details = [];
      
      // Variant information
      if (variant.label) details.push(`Variant: ${variant.label}`);
      if (variant.price !== undefined) details.push(`Price: ${currencySymbol}${variant.price}`);
      if (variant.mrp !== undefined && variant.mrp !== variant.price) {
        details.push(`MRP: ${currencySymbol}${variant.mrp}`);
      }

      // Shipping information exactly from API
      if (variantShipping) {
        details.push(`Shipping: ${variantShipping.shipping}`);
        details.push(`Country: ${variantShipping.country}`);
        details.push(`Currency: ${variantShipping.currency}`);
      }

      return details;
    }
    return [`Variant: ${getVariantLabel()}`];
  };

  const getSku = () => {
    return item.product?.sku || item.productSku || item.productSnapshot?.sku || 'N/A';
  };

  const imageUrl = getImageUrl();
  const productName = getProductName();
  const variantLabel = getVariantLabel();
  const sku = getSku();
  const variantDetails = getVariantDetails();

  return (
    <div className="flex items-start space-x-4 py-4 border-b border-gray-200 last:border-b-0">
      <img 
        src={imageUrl} 
        alt={productName}
        className="w-20 h-20 object-cover rounded-lg bg-gray-100 flex-shrink-0"
        onError={(e) => {
          (e.target as HTMLImageElement).src = '/placeholder-image.jpg';
        }}
      />
      <div className="flex-1 min-w-0">
        <h4 className="text-lg font-semibold text-gray-900">{productName}</h4>
        <div className="mt-2 space-y-1">
          <p className="text-sm text-gray-600">
            <span className="font-medium">SKU:</span> {sku}
          </p>
          <p className="text-sm text-gray-600">
            <span className="font-medium">Quantity:</span> {item.quantity}
          </p>
          <div className="text-sm text-gray-600">
            <span className="font-medium">Product Details:</span>
            <ul className="mt-1 space-y-1">
              {variantDetails.map((detail, index) => (
                <li key={index} className="text-xs bg-gray-50 px-2 py-1 rounded">
                  {detail}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="text-right">
        <p className="text-lg font-semibold text-gray-900">
          {currencySymbol}{((item.unitPrice || 0) * (item.quantity || 0)).toFixed(2)}
        </p>
        <p className="text-sm text-gray-500">
          {currencySymbol}{(item.unitPrice || 0).toFixed(2)} each
        </p>
        {item.variantOption?.mrp && item.variantOption.mrp > item.unitPrice && (
          <p className="text-sm text-green-600 line-through">
            {currencySymbol}{item.variantOption.mrp.toFixed(2)}
          </p>
        )}
      </div>
    </div>
  );
};



// Order Timeline Component
const OrderTimeline: React.FC<{ history: any[] }> = ({ history }) => {
  if (!history || history.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Timeline</h3>
        <p className="text-gray-500 text-sm">No timeline events available</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Timeline</h3>
      <div className="space-y-4">
        {history.slice().reverse().map((event, index) => (
          <div key={index} className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className={`w-3 h-3 rounded-full ${
                event.newStatus === 'delivered' ? 'bg-green-500' :
                event.newStatus === 'shipped' ? 'bg-blue-500' :
                event.newStatus === 'processing' ? 'bg-yellow-500' :
                'bg-gray-500'
              }`}></div>
              {index < history.length - 1 && <div className="w-0.5 h-8 bg-gray-200 mt-1"></div>}
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900 capitalize">
                {event.newStatus.replace('_', ' ')}
              </p>
              <p className="text-sm text-gray-600 mt-1">{event.notes}</p>
              <p className="text-xs text-gray-400 mt-1">
                {new Date(event.createdAt).toLocaleDateString()} at{' '}
                {new Date(event.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Shipping Progress Component
const ShippingProgress: React.FC<{ 
  status: Order['status']; 
  trackingNumber?: string; 
  shippingMethod?: string;
  estimatedDelivery?: string;
  shippingDetails?: any;
}> = ({ status, trackingNumber, shippingMethod, estimatedDelivery, shippingDetails }) => {
  const steps = [
    { key: 'pending', label: 'Order Placed' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'processing', label: 'Processing' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'delivered', label: 'Delivered' }
  ];

  const currentStepIndex = steps.findIndex(step => step.key === status);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Shipping Progress</h3>
      
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Current Status: <span className="font-semibold capitalize">{status.replace('_', ' ')}</span></span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-2">
          {steps.map((step, index) => (
            <span 
              key={step.key} 
              className={`text-center ${index <= currentStepIndex ? 'text-blue-600 font-semibold' : ''}`}
            >
              {step.label}
            </span>
          ))}
        </div>
      </div>

      {/* Shipping Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {shippingMethod && (
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Shipping Method</h4>
            <p className="text-gray-600">{shippingMethod}</p>
            {shippingDetails && (
              <div className="mt-2 text-sm text-gray-500">
                {shippingDetails.description && <p>{shippingDetails.description}</p>}
                {shippingDetails.estimatedDays && (
                  <p>Estimated delivery: {shippingDetails.estimatedDays} days</p>
                )}
              </div>
            )}
          </div>
        )}
        
        {trackingNumber && (
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Tracking Number</h4>
            <div className="flex items-center space-x-2">
              <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">{trackingNumber}</code>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(trackingNumber);
                  toast.success('Tracking number copied!');
                }}
              >
                Copy
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Estimated Delivery */}
      {estimatedDelivery && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="flex items-center">
            <span className="text-amber-500 text-lg mr-2">📅</span>
            <div>
              <div className="font-semibold text-amber-800">Estimated Delivery</div>
              <div className="text-sm text-amber-700">
                {new Date(estimatedDelivery).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {trackingNumber && (
        <div className="mt-4">
          <Button 
            className="w-full"
            onClick={() => window.open(`https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`, '_blank')}
          >
            📦 Track Your Package
          </Button>
        </div>
      )}
    </div>
  );
};

// Address Component
const AddressCard: React.FC<{ 
  title: string; 
  address: any; 
  contactEmail?: string; 
  contactPhone?: string;
  type: 'shipping' | 'billing';
}> = ({ title, address, contactEmail, contactPhone, type }) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      
      {typeof address === 'object' ? (
        <div className="space-y-2">
          <p className="font-medium text-gray-900">{address.name}</p>
          <p className="text-gray-600">{address.streetAddress}</p>
          <p className="text-gray-600">{address.city}, {address.state} {address.zipCode}</p>
          {address.country && <p className="text-gray-600">{address.country}</p>}
        </div>
      ) : (
        <p className="text-gray-600">{address || 'Address not provided'}</p>
      )}

      {type === 'shipping' && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <h4 className="font-medium text-gray-900 mb-2">Contact Information</h4>
          {contactEmail && <p className="text-gray-600">📧 {contactEmail}</p>}
          {contactPhone && <p className="text-gray-600">📞 {contactPhone}</p>}
        </div>
      )}
    </div>
  );
};

// Payment Information Component
const PaymentInformation: React.FC<{ 
  paymentMethodCode?: string; 
  paymentStatus: Order['paymentStatus']; 
  transactionId?: string; 
  paidAt?: string;
  currency: string;
  currencySymbol: string;
  paymentMethodDetails?: any;
}> = ({ paymentMethodCode, paymentStatus, transactionId, paidAt, currency, currencySymbol, paymentMethodDetails }) => {
  const getPaymentMethodName = () => {
    if (paymentMethodDetails) {
      return paymentMethodDetails.name;
    }
    if (paymentMethodCode) {
      return paymentMethodCode.split('_').map(word => 
        word.charAt(0) + word.slice(1).toLowerCase()
      ).join(' ');
    }
    return 'Not specified';
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Information</h3>
      
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Payment Method:</span>
          <span className="font-semibold text-gray-900">
            {getPaymentMethodName()}
          </span>
        </div>

        {paymentMethodDetails?.description && (
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="text-sm text-gray-600">{paymentMethodDetails.description}</p>
          </div>
        )}

        <div className="flex justify-between items-center">
          <span className="text-gray-600">Payment Status:</span>
          <PaymentStatusBadge status={paymentStatus} />
        </div>

        <div className="flex justify-between items-center">
          <span className="text-gray-600">Currency:</span>
          <span className="font-semibold text-gray-900">
            {currency} ({currencySymbol})
          </span>
        </div>

        {transactionId && (
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Transaction ID:</span>
            <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">{transactionId}</code>
          </div>
        )}

        {paidAt && (
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Paid On:</span>
            <span className="font-semibold text-gray-900">
              {new Date(paidAt).toLocaleDateString()}
            </span>
          </div>
        )}

        {paymentStatus === 'paid' && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg mt-4">
            <div className="flex items-center">
              <span className="text-green-500 text-lg mr-2">✅</span>
              <span className="text-green-800 font-semibold">Payment Successfully Processed</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Order Summary Component
const OrderSummary: React.FC<{ 
  subtotal: number; 
  shippingAmount: number; 
  taxAmount: number; 
  discountAmount: number; 
  totalAmount: number; 
  currencySymbol: string;
  couponCode?: string;
  shippingMethodName?: string;
}> = ({ subtotal, shippingAmount, taxAmount, discountAmount, totalAmount, currencySymbol, couponCode, shippingMethodName }) => {
  const formatAmount = (amount: number) => {
    return `${currencySymbol}${amount.toFixed(2)}`;
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
      
      <div className="space-y-3">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>{formatAmount(subtotal)}</span>
        </div>
        
        <div className="flex justify-between items-center text-gray-600">
          <div>
            <span>Shipping</span>
            {shippingMethodName && (
              <span className="block text-xs text-gray-500">{shippingMethodName}</span>
            )}
          </div>
          <span className={shippingAmount === 0 ? "font-semibold text-green-600" : "font-semibold text-gray-900"}>
            {shippingAmount === 0 ? 'FREE' : formatAmount(shippingAmount)}
          </span>
        </div>
        
        <div className="flex justify-between text-gray-600">
          <span>Tax</span>
          <span>{formatAmount(taxAmount)}</span>
        </div>
        
        {discountAmount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount</span>
            <span>-{formatAmount(discountAmount)}</span>
          </div>
        )}
        
        <div className="border-t border-gray-200 pt-3">
          <div className="flex justify-between text-lg font-bold text-gray-900">
            <span>Total</span>
            <span>{formatAmount(totalAmount)}</span>
          </div>
        </div>

        {couponCode && (
          <div className="text-center text-sm text-gray-500 mt-2">
            Coupon applied: <span className="font-semibold">{couponCode}</span>
          </div>
        )}
      </div>
    </div>
  );
};

// Variant Details Component - UPDATED to show shipping and remove stock
// const VariantDetails: React.FC<{ orderItems: any[]; currencySymbol: string }> = ({ orderItems, currencySymbol }) => {
//   if (!orderItems || orderItems.length === 0) return null;

//   return (
//     <div className="bg-white rounded-lg border border-gray-200 p-6">
//       <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Variants & Shipping</h3>
//       <div className="space-y-4">
//         {orderItems.map((item, index) => {
//           const variant = item.variantOption;
//           const variantShipping = variant?.variant;
          
//           return (
//             <div key={index} className="border-b border-gray-200 pb-4 last:border-b-0">
//               <div className="flex justify-between items-start">
//                 <div className="flex-1">
//                   <h4 className="font-semibold text-gray-900">
//                     {item.product?.name || item.productName}
//                   </h4>
                  
//                   {/* Variant Information */}
//                   {variant && (
//                     <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
//                       <div className="space-y-2">
//                         <div>
//                           <span className="font-medium text-gray-600">Variant:</span>{' '}
//                           <span className="text-gray-900">{variant.label}</span>
//                         </div>
//                         <div>
//                           <span className="font-medium text-gray-600">Price:</span>{' '}
//                           <span className="text-gray-900">{currencySymbol}{variant.price}</span>
//                         </div>
//                         {variant.mrp && variant.mrp > variant.price && (
//                           <div>
//                             <span className="font-medium text-gray-600">MRP:</span>{' '}
//                             <span className="text-gray-900 line-through">{currencySymbol}{variant.mrp}</span>
//                           </div>
//                         )}
//                       </div>

//                       {/* Shipping Information - EXACTLY FROM API */}
//                       {variantShipping && (
//                         <div className="space-y-2 bg-blue-50 p-3 rounded-lg">
//                           <div className="font-medium text-blue-800 mb-2">Shipping Details</div>
//                           <div>
//                             <span className="font-medium text-blue-700">Shipping:</span>{' '}
//                             <span className="text-blue-900">{variantShipping.shipping}</span>
//                           </div>
//                           <div>
//                             <span className="font-medium text-blue-700">Country:</span>{' '}
//                             <span className="text-blue-900">{variantShipping.country}</span>
//                           </div>
//                           <div>
//                             <span className="font-medium text-blue-700">Currency:</span>{' '}
//                             <span className="text-blue-900">{variantShipping.currency}</span>
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   )}
//                 </div>
//                 <div className="text-right">
//                   <div className="text-lg font-semibold text-gray-900">
//                     {currencySymbol}{((item.unitPrice || 0) * (item.quantity || 0)).toFixed(2)}
//                   </div>
//                   <div className="text-sm text-gray-500">
//                     {item.quantity} × {currencySymbol}{(item.unitPrice || 0).toFixed(2)}
//                   </div>
//                 </div>
//               </div>
//             </div>
//           );
//         })}
//       </div>
//     </div>
//   );
// };


// Customer Support Component
const CustomerSupport: React.FC<{ companyInfo: any }> = ({ companyInfo }) => {
  const contactInfo = companyInfo?.footerContactInfo || {};
  
  return (
    <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
      <h3 className="text-lg font-bold text-blue-800 mb-2">Need Help?</h3>
      <p className="text-blue-700 text-sm mb-4">
        Have questions about your order? Our support team is here to help.
      </p>
      <div className="space-y-2 text-sm text-blue-600">
        {contactInfo.phone && (
          <p className="flex items-center">
            <span className="mr-2">📞</span>
            <strong>Phone:</strong> {contactInfo.phone}
          </p>
        )}
        {contactInfo.email && (
          <p className="flex items-center">
            <span className="mr-2">✉️</span>
            <strong>Email:</strong> {contactInfo.email}
          </p>
        )}
        {contactInfo.address && (
          <p className="flex items-center">
            <span className="mr-2">🏢</span>
            <strong>Address:</strong> {contactInfo.address}
          </p>
        )}
        <p className="flex items-center">
          <span className="mr-2">🕒</span>
          <strong>Hours:</strong> Mon-Fri, 9AM-6PM EST
        </p>
      </div>
    </div>
  );
};

// Main Customer Order Detail Page Component
const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  
  // Dynamic data states
  const [countries, setCountries] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [shippingOptions, setShippingOptions] = useState<any[]>([]);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [dynamicDataLoading, setDynamicDataLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const orderData = await orderService.getOrderById(parseInt(id));
        console.log('📦 Customer Order Data:', orderData);
        setOrder(orderData);
      } catch (err) {
        console.error('Error fetching order:', err);
        setError('Failed to load order details');
        toast.error('Failed to load order details');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id]);

  useEffect(() => {
    const fetchDynamicData = async () => {
      if (!order) return;

      try {
        setDynamicDataLoading(true);
        
        // Fetch all dynamic data in parallel
        const [countriesData, paymentMethodsData, shippingOptionsData, companyInfoData] = await Promise.all([
          countryService.getCountries(),
          paymentMethodService.getPaymentMethods(),
          shippingService.getShippingOptions(),
          websiteSettingsService.getWebsiteSettings()
        ]);

        setCountries(countriesData);
        setPaymentMethods(paymentMethodsData);
        setShippingOptions(shippingOptionsData);
        setCompanyInfo(companyInfoData);

      } catch (err) {
        console.error('Error fetching dynamic data:', err);
        toast.error('Failed to load additional order information');
      } finally {
        setDynamicDataLoading(false);
      }
    };

    fetchDynamicData();
  }, [order]);

  // Get currency symbol from countries data
  const getCurrencySymbol = () => {
    if (!order?.currency) return '$';
    
    const country = countries.find(c => c.currency === order.currency);
    return country?.currencySymbol || order.currency;
  };

  // Get payment method details
  const getPaymentMethodDetails = () => {
    if (!order?.paymentMethodCode) return null;
    
    return paymentMethods.find(pm => pm.code === order.paymentMethodCode);
  };

  // Get shipping method details
  const getShippingMethodDetails = () => {
    const rawMethod = (
      order?.shippingMethod || 
      order?.orderItems?.[0]?.variantOption?.variant?.shipping || 
      ''
    ).toLowerCase();

    if (!rawMethod) return null;
    
    return shippingOptions.find(so => {
      const name = so.name.toLowerCase();
      const code = so.code.toLowerCase();
      return name === rawMethod || 
             code === rawMethod || 
             name.includes(rawMethod) || 
             rawMethod.includes(name) ||
             code.includes(rawMethod) ||
             rawMethod.includes(code);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Order Not Found</h1>
          <p className="text-gray-600 mt-4">
            {error || "We couldn't find an order with that ID."}
          </p>
          <Link to="/account/orders" className="mt-8 inline-block">
            <Button>Back to Order History</Button>
          </Link>
        </div>
      </div>
    );
  }

  const currencySymbol = getCurrencySymbol();
  const currency = order.currency || 'USD';
  const paymentMethodDetails = getPaymentMethodDetails();
  const shippingMethodDetails = getShippingMethodDetails();
  
  const subtotal = order.subtotal || order.orderItems?.reduce(
    (acc, item) => acc + ((item.unitPrice || 0) * (item.quantity || 0)), 0
  ) || 0;

  const isFreeShipping = Boolean(order.coupon?.freeShipping);
  const effectiveShippingAmount = (() => {
    if (order.shippingAmount > 0) return order.shippingAmount;
    if (isFreeShipping) return 0;
    if (shippingMethodDetails && shippingMethodDetails.cost > 0) {
      return shippingMethodDetails.cost;
    }
    return 0;
  })();

  const effectiveTotalAmount = order.totalAmount > 0 && (order.shippingAmount > 0 || effectiveShippingAmount === 0)
    ? order.totalAmount
    : (subtotal + (order.taxAmount || 0) + effectiveShippingAmount - (order.discountAmount || 0));

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-4">
                <Link 
                  to="/account/orders" 
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  ← Back to Orders
                </Link>
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Order #{order.orderNumber}
                  </h1>
                  <p className="text-gray-500 mt-1">
                    Placed on {new Date(order.orderDate).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })} at {new Date(order.orderDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="mt-4 lg:mt-0 flex items-center space-x-4">
              <Button 
                variant="outline"
                onClick={() => setIsInvoiceOpen(true)}
              >
                Print Invoice
              </Button>
              <div className="flex items-center space-x-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Order Items & Timeline */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Items in this order ({(order.orderItems || []).length})
              </h2>
              <div className="space-y-4">
                {(order.orderItems || []).map((item, index) => (
                  <OrderItem 
                    key={`${item.productId}-${item.variantOptionId || index}`} 
                    item={item}
                    currencySymbol={currencySymbol}
                  />
                ))}
              </div>
            </div>

            {/* Variant Details - UPDATED with shipping information */}
            {/* <VariantDetails 
              orderItems={order.orderItems || []} 
              currencySymbol={currencySymbol}
            /> */}

            {/* Shipping Progress */}
            <ShippingProgress 
              status={order.status}
              trackingNumber={order.trackingNumber}
              shippingMethod={order.shippingMethod}
              estimatedDelivery={order.estimatedDelivery}
              shippingDetails={shippingMethodDetails}
            />

            {/* Order Timeline */}
            <OrderTimeline history={order.orderHistory || []} />
          </div>

          {/* Right Column - Summary & Details */}
          <div className="space-y-6">
            {/* Order Summary */}
            <OrderSummary
              subtotal={subtotal}
              shippingAmount={effectiveShippingAmount}
              taxAmount={order.taxAmount || 0}
              discountAmount={order.discountAmount || 0}
              totalAmount={effectiveTotalAmount}
              currencySymbol={currencySymbol}
              couponCode={order.couponCode}
              shippingMethodName={shippingMethodDetails?.name || order.shippingMethod}
            />

            {/* Shipping Address */}
            <AddressCard
              title="Shipping Address"
              address={order.shippingAddress}
              contactEmail={order.contactEmail}
              contactPhone={order.contactPhone}
              type="shipping"
            />

            {/* Billing Address */}
            <AddressCard
              title="Billing Address"
              address={order.billingAddress}
              type="billing"
            />

            {/* Payment Information */}
            <PaymentInformation
              paymentMethodCode={order.paymentMethodCode}
              paymentStatus={order.paymentStatus}
              transactionId={order.payment?.transactionId}
              paidAt={order.paidAt}
              currency={currency}
              currencySymbol={currencySymbol}
              paymentMethodDetails={paymentMethodDetails}
            />

            {/* Actions */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Actions</h3>
              <div className="space-y-3">
                <Button className="w-full" variant="primary" onClick={() => setIsInvoiceOpen(true)}>
                  📄 Download Invoice
                </Button>
                {order.status === 'delivered' && (
                  <Button className="w-full" variant="outline">
                    ⭐ Write a Review
                  </Button>
                )}
                <Button className="w-full" variant="ghost">
                  💬 Contact Support
                </Button>
              </div>
            </div>

            {/* Customer Support */}
            <CustomerSupport companyInfo={companyInfo} />
          </div>
        </div>
      </div>

      {/* Invoice Modal */}
      {isInvoiceOpen && (
        <InvoiceModal 
          order={order} 
          onClose={() => setIsInvoiceOpen(false)} 
        />
      )}
    </div>
  );
};

export default OrderDetailPage;