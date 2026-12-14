// Suchnaon ke shabd. Har type: title + body ({orderNumber}, {shopName}, {partnerName}, {reason}, {city} data se).
const notificationsMessages = {
  en: {
    notifications: {
      label: "Notifications",
      labelCount: "Notifications, {count} unread",
      title: "Notifications",
      markAll: "Mark all as read",
      empty: "No notifications yet",
      reason: {
        reassigned: "it was given to another partner",
        removed: "the shop took it back",
        order_cancelled: "the order was cancelled",
        CUSTOMER_UNAVAILABLE: "customer not available",
        WRONG_ADDRESS: "address not found",
        REFUSED: "customer refused the order",
        PAYMENT_ISSUE: "payment problem",
        VEHICLE_BREAKDOWN: "vehicle broke down",
        WEATHER: "bad weather or road blocked",
        OTHER: "other reason",
      },
      types: {
        assignment: {
          new: { title: "New delivery: order #{orderNumber}", body: "{shopName} · {city}. Open My deliveries to accept or reject." },
          cancelled: { title: "Order #{orderNumber} is no longer yours", body: "Because {reason}." },
          accepted: { title: "{partnerName} accepted order #{orderNumber}", body: "The delivery will start once the order is ready." },
          rejected: { title: "{partnerName} rejected order #{orderNumber}", body: "Reason: {reason}. Assign another partner." },
        },
        delivery: {
          status: {
            ACCEPTED: { title: "Order #{orderNumber}: delivery partner assigned", body: "Your order will be on its way once it is packed." },
            PICKED_UP: { title: "Order #{orderNumber} picked up", body: "The partner has picked up your order. Track it live." },
            IN_TRANSIT: { title: "Order #{orderNumber} is on the way", body: "Track your delivery on the map." },
            ARRIVING: { title: "Order #{orderNumber} is arriving soon", body: "Please keep your phone handy." },
            DELIVERED: { title: "Order #{orderNumber} delivered", body: "Thank you for shopping with us." },
            FAILED: { title: "Order #{orderNumber} could not be delivered", body: "Reason: {reason}. The shop will contact you." },
          },
          failed: { title: "Delivery failed: order #{orderNumber}", body: "{partnerName}: {reason}. The goods are coming back; assign the order again." },
        },
      },
    },
  },
  hi: {
    notifications: {
      label: "सूचनाएँ",
      labelCount: "सूचनाएँ, {count} नहीं पढ़ी",
      title: "सूचनाएँ",
      markAll: "सब पढ़ी हुई करें",
      empty: "अभी कोई सूचना नहीं",
      reason: {
        reassigned: "यह किसी और पार्टनर को दिया गया",
        removed: "दुकान ने वापस लिया",
        order_cancelled: "ऑर्डर रद्द हुआ",
        CUSTOMER_UNAVAILABLE: "ग्राहक नहीं मिले",
        WRONG_ADDRESS: "पता नहीं मिला",
        REFUSED: "ग्राहक ने ऑर्डर लेने से मना किया",
        PAYMENT_ISSUE: "भुगतान की समस्या",
        VEHICLE_BREAKDOWN: "गाड़ी खराब हो गई",
        WEATHER: "खराब मौसम या रास्ता बंद",
        OTHER: "अन्य कारण",
      },
      types: {
        assignment: {
          new: { title: "नई डिलीवरी: ऑर्डर #{orderNumber}", body: "{shopName} · {city}. मंज़ूर या मना करने के लिए मेरी डिलीवरी खोलें।" },
          cancelled: { title: "ऑर्डर #{orderNumber} अब आपके पास नहीं", body: "क्योंकि {reason}।" },
          accepted: { title: "{partnerName} ने ऑर्डर #{orderNumber} मंज़ूर किया", body: "ऑर्डर तैयार होते ही डिलीवरी शुरू होगी।" },
          rejected: { title: "{partnerName} ने ऑर्डर #{orderNumber} मना किया", body: "कारण: {reason}. किसी और पार्टनर को दें।" },
        },
        delivery: {
          status: {
            ACCEPTED: { title: "ऑर्डर #{orderNumber}: डिलीवरी पार्टनर तय", body: "पैक होते ही आपका ऑर्डर निकलेगा।" },
            PICKED_UP: { title: "ऑर्डर #{orderNumber} उठाया गया", body: "पार्टनर ने आपका ऑर्डर उठा लिया है। लाइव ट्रैक करें।" },
            IN_TRANSIT: { title: "ऑर्डर #{orderNumber} रास्ते में है", body: "नक्शे पर अपनी डिलीवरी देखें।" },
            ARRIVING: { title: "ऑर्डर #{orderNumber} जल्द पहुँचेगा", body: "कृपया फ़ोन पास रखें।" },
            DELIVERED: { title: "ऑर्डर #{orderNumber} पहुँचा दिया गया", body: "हमसे खरीदने के लिए धन्यवाद।" },
            FAILED: { title: "ऑर्डर #{orderNumber} नहीं पहुँच पाया", body: "कारण: {reason}. दुकान आपसे संपर्क करेगी।" },
          },
          failed: { title: "डिलीवरी नहीं हुई: ऑर्डर #{orderNumber}", body: "{partnerName}: {reason}. सामान वापस आ रहा है; ऑर्डर फिर से दें।" },
        },
      },
    },
  },
};

export default notificationsMessages;
