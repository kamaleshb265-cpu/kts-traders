// =====================================================
// Email Notification Service — KTS Traders
// Demo mode: shows notification in UI + console log
//
// To enable REAL emails later:
// 1. Run: npm install @emailjs/browser
// 2. Create free account at https://www.emailjs.com
// 3. Get SERVICE_ID, TEMPLATE_ID, PUBLIC_KEY
// 4. Add to .env:
//    VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
//    VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxx
//    VITE_EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxxxxxxxx
// 5. Uncomment the emailjs block below
// =====================================================

export async function sendOrderNotificationToSeller({
  sellerEmail, sellerName,
  buyerName, buyerPhone,
  productName, quantity,
  orderNumber, totalAmount,
}) {
  const params = {
    to_email:     sellerEmail,
    to_name:      sellerName,
    buyer_name:   buyerName,
    buyer_phone:  buyerPhone,
    product_name: productName,
    quantity:     String(quantity),
    order_number: orderNumber,
    total_amount: `₹${Number(totalAmount).toLocaleString()}`,
  };

  // ── Uncomment below after installing @emailjs/browser ──
  // const SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  // const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  // const PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  // if (SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY) {
  //   const emailjs = await import('@emailjs/browser');
  //   await emailjs.send(SERVICE_ID, TEMPLATE_ID, params, PUBLIC_KEY);
  //   return { success: true, method: 'emailjs', sellerEmail, sellerName };
  // }

  // Demo mode — log notification details
  console.log('📧 [Order Notification] Would send email to seller:', {
    to: sellerEmail,
    subject: `New Order Received — ${orderNumber}`,
    ...params,
  });

  return { success: true, method: 'demo', sellerEmail, sellerName };
}
