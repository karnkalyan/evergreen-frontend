import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Button from '../components/shared/Button';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { orderService } from '../lib/orderService';
import { paymentMethodService, PaymentMethod } from '../lib/paymentMethodService';
import { websiteSettingsService } from '../lib/websiteSettingsService';
import { shippingService, Shipping } from '../lib/shippingService';
import { CreateOrderRequest } from '../types';

const currencySymbols: Record<string, string> = {
  USD: '$',
  GBP: 'GBP ',
  EUR: 'EUR ',
  INR: 'INR ',
  NPR: 'NPR ',
};

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { cartItems, subtotal, discountAmount, itemCount, appliedPromo, clearCart } = useCart();

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPayment, setSelectedPayment] = useState('');
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(true);
  const [shippingOptions, setShippingOptions] = useState<Shipping[]>([]);
  const [selectedShippingCode, setSelectedShippingCode] = useState<string>('');
  const [loadingShipping, setLoadingShipping] = useState(true);
  const [checkoutMode, setCheckoutMode] = useState<'guest' | 'login'>('guest');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [showThanks, setShowThanks] = useState(false);
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    country: '',
    streetAddress: '',
    city: '',
    state: '',
    zipCode: '',
    email: user?.email || '',
    whatsapp: user?.phoneNumber || '',
    telegram: '',
    notes: '',
  });

  const currencyCode = cartItems[0]?.variantDetail?.currency || 'USD';
  const currencySymbol = currencySymbols[currencyCode] || '$';
  const activePaymentMethods = paymentMethods.filter(method => method.isActive);
  const selectedMethod = activePaymentMethods.find(method => method.code === selectedPayment);

  // Derive selected shipping option matching cart item variant or default
  const selectedShippingOption = useMemo(() => {
    if (!shippingOptions.length) return null;
    if (selectedShippingCode) {
      const match = shippingOptions.find(opt => opt.code === selectedShippingCode);
      if (match) return match;
    }
    const itemShipping = cartItems[0]?.variantDetail?.shipping;
    if (itemShipping) {
      const match = shippingOptions.find(
        opt => opt.code.toLowerCase() === itemShipping.toLowerCase() ||
               opt.name.toLowerCase() === itemShipping.toLowerCase()
      );
      if (match) return match;
    }
    return shippingOptions.find(opt => opt.isDefault) || shippingOptions[0];
  }, [shippingOptions, selectedShippingCode, cartItems]);

  const isFreeShipping = Boolean(appliedPromo?.freeShipping);
  const shippingAmount = isFreeShipping ? 0 : (selectedShippingOption?.cost ?? 0);
  const merchantFee = selectedMethod?.processingFee
    ? (subtotal - discountAmount) * (selectedMethod.processingFee / 100)
    : 0;
  const totalAmount = subtotal - discountAmount + shippingAmount + merchantFee;

  const requiredFields = useMemo(() => [
    form.firstName,
    form.lastName,
    form.country,
    form.streetAddress,
    form.city,
    form.state,
    form.zipCode,
    form.email,
    form.whatsapp,
  ], [form]);

  useEffect(() => {
    const loadCheckoutMode = async () => {
      try {
        setLoadingSettings(true);
        const settings = await websiteSettingsService.getWebsiteSettings();
        setCheckoutMode(settings?.checkoutMode === 'login' ? 'login' : 'guest');
      } catch (error) {
        console.error('Error loading checkout settings:', error);
        setCheckoutMode('guest');
      } finally {
        setLoadingSettings(false);
      }
    };

    loadCheckoutMode();
  }, []);

  useEffect(() => {
    const loadPaymentMethods = async () => {
      try {
        setLoadingPaymentMethods(true);
        const methods = await paymentMethodService.getPaymentMethods();
        const activeMethods = methods.filter(method => method.isActive);
        setPaymentMethods(methods);
        setSelectedPayment(activeMethods.find(method => method.isDefault)?.code || activeMethods[0]?.code || '');
      } catch (error) {
        console.error('Error fetching payment methods:', error);
        toast.error('Failed to load payment methods');
      } finally {
        setLoadingPaymentMethods(false);
      }
    };

    loadPaymentMethods();
  }, []);

  useEffect(() => {
    const loadShippingOptions = async () => {
      try {
        setLoadingShipping(true);
        const options = await shippingService.getShippingOptions();
        setShippingOptions(options);

        // Pre-select based on cart item variant shipping
        const itemShipping = cartItems[0]?.variantDetail?.shipping;
        if (itemShipping) {
          const matched = options.find(
            opt => opt.code.toLowerCase() === itemShipping.toLowerCase() ||
                   opt.name.toLowerCase() === itemShipping.toLowerCase()
          );
          if (matched) {
            setSelectedShippingCode(matched.code);
            return;
          }
        }

        const defaultOpt = options.find(o => o.isDefault) || options[0];
        if (defaultOpt) {
          setSelectedShippingCode(defaultOpt.code);
        }
      } catch (error) {
        console.error('Error fetching shipping options in CheckoutPage:', error);
      } finally {
        setLoadingShipping(false);
      }
    };

    loadShippingOptions();
  }, [cartItems]);

  useEffect(() => {
    if (isAuthenticated && user) {
      setForm(prev => ({
        ...prev,
        firstName: prev.firstName || user.firstName || '',
        lastName: prev.lastName || user.lastName || '',
        email: prev.email || user.email || '',
        whatsapp: prev.whatsapp || user.phoneNumber || '',
      }));
    }
  }, [isAuthenticated, user]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const formatMoney = (value: number) => `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handlePlaceOrder = async () => {
    if (checkoutMode === 'login' && !isAuthenticated) {
      toast.error('Please login to place an order');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    if (requiredFields.some(value => !String(value).trim())) {
      toast.error('Please complete all required billing details');
      return;
    }

    if (!selectedPayment) {
      toast.error('Please select a payment method');
      return;
    }

    const customerName = `${form.firstName} ${form.lastName}`.trim();
    const address = {
      name: customerName,
      streetAddress: form.streetAddress,
      city: form.city,
      state: form.state,
      zipCode: form.zipCode,
    };

    const orderData: CreateOrderRequest = {
      userId: user?.id,
      paymentMethod: selectedPayment,
      currency: currencyCode,
      shippingAddress: { ...address, country: form.country } as any,
      billingAddress: { ...address, country: form.country } as any,
      contactEmail: form.email,
      contactPhone: form.whatsapp,
      telegramUsername: form.telegram,
      orderNotes: form.notes,
      shippingMethod: selectedShippingOption?.name || selectedShippingOption?.code || cartItems[0]?.variantDetail?.shipping || 'Standard Shipping',
      shippingOptionId: selectedShippingOption?.id,
      subtotal,
      taxAmount: merchantFee,
      shippingAmount,
      discountAmount,
      totalAmount,
      items: cartItems.map(item => ({
        productId: item.product.id,
        variantOptionId: item.variantDetail.id || undefined,
        quantity: item.quantity,
      })),
      couponCode: appliedPromo?.code,
    };

    try {
      setPlacingOrder(true);
      const loadingToast = toast.loading('Submitting your order...');
      await orderService.createOrder(orderData);
      toast.success('Order submitted successfully', { id: loadingToast });
      clearCart();
      setShowThanks(true);
    } catch (error: any) {
      console.error('Order placement error:', error);
      toast.error(error?.message || 'Failed to submit order');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="container mx-auto px-4 py-10">
        {loadingSettings ? (
          <div className="mb-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            Loading checkout settings...
          </div>
        ) : checkoutMode === 'login' && !isAuthenticated ? (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <span>Login is required for checkout.</span>
            <Button size="sm" onClick={() => navigate('/login', { state: { from: '/checkout' } })}>Login to Checkout</Button>
          </div>
        ) : null}
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          After your order is placed, our team will contact you by email to provide the payment information.
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
              <button className="text-sm text-primaryEnd font-semibold mb-6" type="button">
                Have a coupon? Click here to enter your code
              </button>

              <h1 className="text-2xl font-bold text-slate-900 mb-6">Billing Details</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="First name *" className="p-3 border border-slate-300 rounded-lg" />
                <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Last name *" className="p-3 border border-slate-300 rounded-lg" />
                <input name="country" value={form.country} onChange={handleChange} placeholder="Country / Region *" className="p-3 border border-slate-300 rounded-lg md:col-span-2" />
                <input name="streetAddress" value={form.streetAddress} onChange={handleChange} placeholder="House number and street name *" className="p-3 border border-slate-300 rounded-lg md:col-span-2" />
                <input name="city" value={form.city} onChange={handleChange} placeholder="Town / City *" className="p-3 border border-slate-300 rounded-lg" />
                <input name="state" value={form.state} onChange={handleChange} placeholder="State *" className="p-3 border border-slate-300 rounded-lg" />
                <input name="zipCode" value={form.zipCode} onChange={handleChange} placeholder="ZIP Code *" className="p-3 border border-slate-300 rounded-lg" />
                <input name="email" value={form.email} onChange={handleChange} placeholder="Email address *" type="email" className="p-3 border border-slate-300 rounded-lg" />
                <input name="whatsapp" value={form.whatsapp} onChange={handleChange} placeholder="WhatsApp Number *" className="p-3 border border-slate-300 rounded-lg" />
                <input name="telegram" value={form.telegram} onChange={handleChange} placeholder="Telegram Username (optional)" className="p-3 border border-slate-300 rounded-lg" />
                <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Order notes (optional)" rows={4} className="p-3 border border-slate-300 rounded-lg md:col-span-2" />
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Shipping Method</h2>
              <p className="text-sm text-slate-600 mb-5">Select your delivery option.</p>
              {loadingShipping ? (
                <div className="text-slate-500">Loading shipping options...</div>
              ) : shippingOptions.length === 0 ? (
                <div className="text-slate-500">Standard Shipping</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {shippingOptions.filter(o => o.isActive).map(option => {
                    const isSelected = selectedShippingOption?.code === option.code;
                    return (
                      <label key={option.id || option.code} className={`border rounded-lg p-4 cursor-pointer transition-colors ${isSelected ? 'border-primaryEnd bg-blue-50' : 'border-slate-300 hover:border-slate-400'}`}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center">
                            <input
                              type="radio"
                              name="shipping"
                              value={option.code}
                              checked={isSelected}
                              onChange={() => setSelectedShippingCode(option.code)}
                              className="mr-3"
                            />
                            <span className="font-semibold text-slate-900">{option.name}</span>
                          </div>
                          <span className="font-semibold text-slate-700">
                            {isFreeShipping || option.cost === 0 ? (
                              <span className="text-green-600">FREE</span>
                            ) : (
                              formatMoney(option.cost)
                            )}
                          </span>
                        </div>
                        {option.description && (
                          <p className="text-xs text-slate-500 ml-6">{option.description}</p>
                        )}
                        {option.estimatedDays ? (
                          <p className="text-xs text-slate-400 ml-6 mt-1">⏱️ Estimated: {option.estimatedDays} business days</p>
                        ) : null}
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Payment Method</h2>
              <p className="text-sm text-slate-600 mb-5">20% Merchant Fee will be added to Zelle, Cash App, Venmo when configured in admin payment settings.</p>
              {loadingPaymentMethods ? (
                <div className="text-slate-500">Loading payment methods...</div>
              ) : activePaymentMethods.length === 0 ? (
                <div className="text-slate-500">No payment methods available. Please contact support.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activePaymentMethods.map(method => (
                    <label key={method.id} className={`border rounded-lg p-4 cursor-pointer ${selectedPayment === method.code ? 'border-primaryEnd bg-blue-50' : 'border-slate-300'}`}>
                      <input type="radio" name="payment" value={method.code} checked={selectedPayment === method.code} onChange={() => setSelectedPayment(method.code)} className="mr-3" />
                      <span className="font-semibold">{method.name}</span>
                      {method.isDefault && <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Recommended</span>}
                      {method.processingFee > 0 && <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">{method.processingFee}% merchant fee</span>}
                    </label>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm h-fit sticky top-28">
            <h2 className="text-2xl font-bold text-slate-900 mb-5">Your Order</h2>
            <div className="space-y-4 border-b border-slate-200 pb-4">
              {cartItems.map(item => (
                <div key={`${item.product.id}-${item.variantDetail.id || item.variantDetail.label}`} className="flex justify-between gap-3 text-sm">
                  <div>
                    <div className="font-semibold text-slate-900">{item.product.name}</div>
                    <div className="text-slate-500">{item.variantDetail.label} quantity {item.quantity}</div>
                  </div>
                  <div className="font-semibold whitespace-nowrap">{formatMoney(item.variantDetail.price * item.quantity)}</div>
                </div>
              ))}
            </div>

            <div className="space-y-3 py-4 border-b border-slate-200 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
              {discountAmount > 0 && <div className="flex justify-between text-green-700"><span>Coupon</span><span>-{formatMoney(discountAmount)}</span></div>}
              <div className="flex justify-between items-center">
                <div>
                  <span>Shipping</span>
                  {selectedShippingOption && (
                    <span className="text-xs text-slate-500 block">
                      {selectedShippingOption.name}
                    </span>
                  )}
                </div>
                <div>
                  {isFreeShipping ? (
                    <span className="text-green-700 font-semibold">FREE</span>
                  ) : shippingAmount > 0 ? (
                    <span className="font-semibold">{formatMoney(shippingAmount)}</span>
                  ) : (
                    <span className="text-green-700 font-semibold">FREE</span>
                  )}
                </div>
              </div>
              {merchantFee > 0 && <div className="flex justify-between text-amber-700"><span>Merchant fee ({selectedMethod?.processingFee}%)</span><span>{formatMoney(merchantFee)}</span></div>}
            </div>

            <div className="flex justify-between font-bold text-xl py-4">
              <span>Total</span>
              <span>{formatMoney(totalAmount)}</span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-700 mb-5">
              <div className="font-semibold mb-1">Payment Information</div>
              <p>After placing your order please check mail for payment instruction.</p>
            </div>

            <Button size="lg" className="w-full" onClick={handlePlaceOrder} disabled={placingOrder || cartItems.length === 0 || !selectedPayment || loadingSettings || (checkoutMode === 'login' && !isAuthenticated)}>
              {placingOrder ? 'Submitting...' : `Place order (${itemCount})`}
            </Button>
          </aside>
        </div>
      </div>

      {showThanks && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Thank you</h2>
            <p className="text-slate-600 mb-6">Your order has been submitted. Please check your email for payment instructions.</p>
            <Button onClick={() => navigate('/')}>Continue Shopping</Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
