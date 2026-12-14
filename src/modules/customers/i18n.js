const customersMessages = {
  en: {
    customers: {
      nav: "Customers",
      title: "Customers",
      description: "Who buys from your shop, how much, and what is still due (last 5 years)",
      kpi: { customers: "Customers", purchases: "Bought", orderDue: "Order dues", udhar: "Udhar" },
      sort: { purchases: "Bought most", orders: "Most orders", udhar: "Highest udhar" },
      orders: "{count} orders",
      last: "last {date}",
      noName: "Customer",
      emptyTitle: "No customers yet",
      emptyMessage: "Customers who order from your shop will show here.",
      emptyFiltered: "No customer matches this search.",
    },
  },
  hi: {
    customers: {
      nav: "ग्राहक",
      title: "ग्राहक",
      description: "आपकी दुकान से कौन, कितना खरीदता है और कितना बाकी है (पिछले 5 साल)",
      kpi: { customers: "ग्राहक", purchases: "खरीदा", orderDue: "ऑर्डर का बाकी", udhar: "उधार" },
      sort: { purchases: "सबसे ज़्यादा खरीद", orders: "सबसे ज़्यादा ऑर्डर", udhar: "सबसे ज़्यादा उधार" },
      orders: "{count} ऑर्डर",
      last: "आखिरी {date}",
      noName: "ग्राहक",
      emptyTitle: "अभी कोई ग्राहक नहीं",
      emptyMessage: "आपकी दुकान से ऑर्डर देने वाले ग्राहक यहाँ दिखेंगे।",
      emptyFiltered: "इस खोज में कोई ग्राहक नहीं।",
    },
  },
};

export default customersMessages;
