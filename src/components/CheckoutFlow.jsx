import { useState, useEffect } from 'react';

export default function CheckoutFlow({
  items = [],
  totalEstimatedPrice = 0,
  currentUser = null,
  onBackToCart,
  onClearCart,
  onContinueShopping,
}) {
  const [step, setStep] = useState('delivery'); // 'delivery' | 'payment' | 'confirmation'

  // Delivery Form State - populated from currentUser, all other fields empty by default
  const [formData, setFormData] = useState({
    fullName: currentUser?.name || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    deliveryMethod: 'standard', // 'standard' | 'express'
  });

  // Keep full name in sync with logged-in user if not manually modified
  useEffect(() => {
    if (currentUser?.name && !formData.fullName) {
      setFormData((prev) => ({ ...prev, fullName: currentUser.name }));
    }
  }, [currentUser]);

  // Payment Form State - empty by default with placeholders, no hardcoded values
  const [paymentMethod, setPaymentMethod] = useState('card'); // 'card' | 'upi' | 'cod'
  const [cardData, setCardData] = useState({
    cardNumber: '',
    cardName: currentUser?.name || '',
    expiry: '',
    cvv: '',
  });
  const [upiId, setUpiId] = useState('');

  // Saved Order Snapshot for Confirmation
  const [placedOrder, setPlacedOrder] = useState(null);

  // Dynamic Subtotal calculation from items
  const currentSubtotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );
  const subtotal = currentSubtotal > 0 ? currentSubtotal : (placedOrder ? placedOrder.subtotal : totalEstimatedPrice);

  const deliveryFee = formData.deliveryMethod === 'express' ? 50 : 0.00;
  const grandTotal = subtotal + deliveryFee;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePlaceOrder = (e) => {
    if (e) e.preventDefault();
    const finalSnapshot = {
      orderId: `VC-${Date.now().toString().slice(-6)}`,
      items: [...items],
      subtotal,
      deliveryFee,
      grandTotal,
      deliveryAddress: `${formData.fullName || 'Customer'}${formData.address ? `, ${formData.address}` : ''}${formData.city ? `, ${formData.city}` : ''}`,
    };
    setPlacedOrder(finalSnapshot);
    setStep('confirmation');
    if (onClearCart) onClearCart();
  };

  return (
    <div className="checkout-flow-container">
      {/* Checkout Step Progress Header */}
      <div className="checkout-steps-bar">
        <div className={`step-pill ${step === 'delivery' || step === 'payment' || step === 'confirmation' ? 'step-completed' : ''}`}>
          <span className="step-num">1</span> Cart
        </div>
        <div className="step-connector" />
        <div className={`step-pill ${step === 'delivery' ? 'step-current' : step === 'payment' || step === 'confirmation' ? 'step-completed' : ''}`}>
          <span className="step-num">2</span> Delivery
        </div>
        <div className="step-connector" />
        <div className={`step-pill ${step === 'payment' ? 'step-current' : step === 'confirmation' ? 'step-completed' : ''}`}>
          <span className="step-num">3</span> Payment
        </div>
        <div className="step-connector" />
        <div className={`step-pill ${step === 'confirmation' ? 'step-current step-completed' : ''}`}>
          <span className="step-num">4</span> Confirmation
        </div>
      </div>

      {/* STEP 2: DELIVERY ADDRESS & METHOD */}
      {step === 'delivery' && (
        <div className="checkout-step-card">
          <div className="checkout-card-header">
            <h3 className="checkout-step-title">📍 Delivery Address & Shipping</h3>
            <span className="step-badge">Step 2 of 4</span>
          </div>

          <div className="checkout-form-grid">
            <div className="form-group full-width">
              <label htmlFor="fullName">Full Name</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="Enter full name"
                className="checkout-input"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Enter phone number"
                className="checkout-input"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="zip">PIN / ZIP Code</label>
              <input
                type="text"
                id="zip"
                name="zip"
                value={formData.zip}
                onChange={handleInputChange}
                placeholder="Enter PIN code"
                className="checkout-input"
                required
              />
            </div>

            <div className="form-group full-width">
              <label htmlFor="address">Street Address</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Enter street address"
                className="checkout-input"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="city">City</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                placeholder="Enter city"
                className="checkout-input"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="state">State</label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
                placeholder="Enter state"
                className="checkout-input"
                required
              />
            </div>
          </div>

          {/* Delivery Method Options */}
          <div className="delivery-options-group">
            <h4 className="delivery-options-title">Select Delivery Speed</h4>
            <div className="delivery-options-grid">
              <label className={`delivery-radio-card ${formData.deliveryMethod === 'standard' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="deliveryMethod"
                  value="standard"
                  checked={formData.deliveryMethod === 'standard'}
                  onChange={handleInputChange}
                />
                <div className="delivery-radio-details">
                  <span className="delivery-option-name">Standard Delivery</span>
                  <span className="delivery-option-time">2–3 Business Days</span>
                </div>
                <span className="delivery-option-price">Free</span>
              </label>

              <label className={`delivery-radio-card ${formData.deliveryMethod === 'express' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="deliveryMethod"
                  value="express"
                  checked={formData.deliveryMethod === 'express'}
                  onChange={handleInputChange}
                />
                <div className="delivery-radio-details">
                  <span className="delivery-option-name">Express Delivery</span>
                  <span className="delivery-option-time">Same Day / Next Day</span>
                </div>
                <span className="delivery-option-price">₹50</span>
              </label>
            </div>
          </div>

          {/* Action Row */}
          <div className="checkout-actions-row">
            <button
              type="button"
              onClick={onBackToCart}
              className="checkout-back-btn"
            >
              &larr; Back to Shopping List
            </button>
            <button
              type="button"
              onClick={() => setStep('payment')}
              className="checkout-primary-btn"
            >
              Continue to Payment &rarr;
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PAYMENT & ORDER SUMMARY */}
      {step === 'payment' && (
        <div className="checkout-two-col-layout">
          <div className="checkout-step-card flex-2">
            <div className="checkout-card-header">
              <h3 className="checkout-step-title">💳 Select Payment Method</h3>
              <span className="step-badge">Step 3 of 4</span>
            </div>

            <div className="payment-methods-list">
              <label className={`payment-method-card ${paymentMethod === 'card' ? 'selected' : ''}`}>
                <div className="payment-card-top">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                  />
                  <span className="payment-method-name">Credit / Debit Card</span>
                  <span className="payment-cards-icons">💳 Visa / Mastercard</span>
                </div>

                {paymentMethod === 'card' && (
                  <div className="payment-card-form">
                    <div className="form-group full-width">
                      <label>Card Number</label>
                      <input
                        type="text"
                        value={cardData.cardNumber}
                        onChange={(e) => setCardData({ ...cardData, cardNumber: e.target.value })}
                        placeholder="Enter card number"
                        className="checkout-input"
                      />
                    </div>
                    <div className="form-row-two">
                      <div className="form-group">
                        <label>Expiry Date</label>
                        <input
                          type="text"
                          value={cardData.expiry}
                          onChange={(e) => setCardData({ ...cardData, expiry: e.target.value })}
                          placeholder="MM/YY"
                          className="checkout-input"
                        />
                      </div>
                      <div className="form-group">
                        <label>CVV</label>
                        <input
                          type="password"
                          value={cardData.cvv}
                          onChange={(e) => setCardData({ ...cardData, cvv: e.target.value })}
                          placeholder="CVV"
                          className="checkout-input"
                          maxLength={4}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </label>

              <label className={`payment-method-card ${paymentMethod === 'upi' ? 'selected' : ''}`}>
                <div className="payment-card-top">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                  />
                  <span className="payment-method-name">UPI / Instant Transfer</span>
                  <span className="payment-cards-icons">📲 Google Pay / PhonePe / BHIM</span>
                </div>

                {paymentMethod === 'upi' && (
                  <div className="payment-card-form">
                    <div className="form-group full-width">
                      <label>Enter UPI ID</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="checkout-input"
                        placeholder="Enter UPI ID e.g. username@upi"
                      />
                    </div>
                  </div>
                )}
              </label>

              <label className={`payment-method-card ${paymentMethod === 'cod' ? 'selected' : ''}`}>
                <div className="payment-card-top">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <span className="payment-method-name">Cash on Delivery (COD)</span>
                  <span className="payment-cards-icons">💵 Pay upon receipt</span>
                </div>
              </label>
            </div>

            {/* Action Row */}
            <div className="checkout-actions-row margin-top">
              <button
                type="button"
                onClick={() => setStep('delivery')}
                className="checkout-back-btn"
              >
                &larr; Back to Delivery
              </button>
              <button
                type="button"
                onClick={handlePlaceOrder}
                className="checkout-primary-btn green-btn"
              >
                Place Order (₹{grandTotal.toFixed(2)}) &rarr;
              </button>
            </div>
          </div>

          {/* Right Order Summary Sidebar */}
          <div className="checkout-summary-sidebar">
            <h4 className="summary-title">Order Summary</h4>

            <div className="summary-items-list">
              {items.map((item) => (
                <div key={item.id} className="summary-item-row">
                  <span className="summary-item-name">
                    {item.name} <span className="summary-item-qty">x{item.quantity}</span>
                  </span>
                  <span className="summary-item-price">
                    ₹{((item.price || 0) * (item.quantity || 1)).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="summary-totals-breakdown">
              <div className="summary-line">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="summary-line">
                <span>Delivery ({formData.deliveryMethod === 'express' ? 'Express' : 'Standard'})</span>
                <span>{deliveryFee === 0 ? 'Free' : `₹${deliveryFee.toFixed(2)}`}</span>
              </div>
              <div className="summary-line grand-total-line">
                <span>Total Amount</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: ORDER CONFIRMATION PAGE */}
      {step === 'confirmation' && (
        <div className="checkout-step-card confirmation-card">
          <div className="confirmation-icon-circle">✓</div>
          <h2 className="confirmation-title">Order Placed Successfully!</h2>
          <p className="confirmation-subtitle">
            Thank you for shopping with VoiceCart. Your order has been confirmed.
          </p>

          <div className="order-details-box">
            <div className="order-detail-item">
              <span className="detail-label">Order ID:</span>
              <span className="detail-value highlight">{placedOrder?.orderId || 'VC-20260824-001'}</span>
            </div>
            <div className="order-detail-item">
              <span className="detail-label">Estimated Delivery:</span>
              <span className="detail-value">Tomorrow, 5:00 PM</span>
            </div>
            <div className="order-detail-item">
              <span className="detail-label">Subtotal:</span>
              <span className="detail-value">₹{(placedOrder?.subtotal || subtotal).toFixed(2)}</span>
            </div>
            <div className="order-detail-item">
              <span className="detail-label">Delivery Charge:</span>
              <span className="detail-value">
                {(placedOrder?.deliveryFee ?? deliveryFee) === 0 ? 'Free' : `₹${(placedOrder?.deliveryFee ?? deliveryFee).toFixed(2)}`}
              </span>
            </div>
            <div className="order-detail-item">
              <span className="detail-label">Total Amount Paid:</span>
              <span className="detail-value green">₹{(placedOrder?.grandTotal || grandTotal).toFixed(2)}</span>
            </div>
            <div className="order-detail-item">
              <span className="detail-label">Deliver To:</span>
              <span className="detail-value">
                {placedOrder?.deliveryAddress || `${formData.fullName}, ${formData.address}, ${formData.city}`}
              </span>
            </div>
          </div>

          <div className="confirmation-actions">
            <button
              type="button"
              onClick={onContinueShopping}
              className="checkout-primary-btn"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
