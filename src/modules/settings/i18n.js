// Settings page ke shabd. desc.<id>: har setting ka chhota vivaran (id = href ka /dashboard/ ke baad, "/" -> "_").
const settingsMessages = {
  en: {
    settings: {
      nav: "Settings",
      title: "Settings",
      description: "Your account, users, shop, theme and notifications in one place",
      languageHint: "App, messages and emails in this language",
      group: {
        account: { title: "My account", hint: "Your details, role and what you are allowed to do" },
        access: { title: "Users & access", hint: "Who can log in and what each role can do" },
        shop: { title: "Shop", hint: "Shop details, address and logo" },
        appearance: { title: "Appearance", hint: "Colours, logo and banners" },
        notifications: { title: "Notifications", hint: "Message text and the log of sent messages" },
        security: { title: "Security", hint: "Login OTP and who did what, when" },
      },
      desc: {
        profile: "Name, mobile, language and saved addresses",
        notifications_settings: "Choose app, email, SMS or WhatsApp for each type of update",
        notifications: "All your notifications",
        users: "Add users, block them, change their role",
        roles: "Roles and their permissions",
        permissions: "All permissions in the app",
        shops: "Shop details, status and logo",
        settings_theme: "Brand colours, logo and banners",
        notifications_templates: "Text of every notification for each way and language",
        notifications_outbox: "Emails, SMS and WhatsApp sent, and resend failed ones",
        audit: "Logins, changes, orders, payments and stock - with old and new values",
        admin_otp: "Login OTP channels, providers and credentials (global and per shop)",
      },
    },
  },
  hi: {
    settings: {
      nav: "सेटिंग",
      title: "सेटिंग",
      description: "आपका खाता, उपयोगकर्ता, दुकान, थीम और सूचनाएँ एक जगह",
      languageHint: "ऐप, संदेश और ईमेल इसी भाषा में",
      group: {
        account: { title: "मेरा खाता", hint: "आपकी जानकारी, भूमिका और आप क्या कर सकते हैं" },
        access: { title: "उपयोगकर्ता और पहुँच", hint: "कौन लॉगिन कर सकता है और हर भूमिका क्या कर सकती है" },
        shop: { title: "दुकान", hint: "दुकान की जानकारी, पता और लोगो" },
        appearance: { title: "रंग-रूप", hint: "रंग, लोगो और बैनर" },
        notifications: { title: "सूचनाएँ", hint: "संदेश का टेक्स्ट और भेजे गए संदेशों का इतिहास" },
        security: { title: "सुरक्षा", hint: "लॉगिन OTP और किसने, कब, क्या किया" },
      },
      desc: {
        profile: "नाम, मोबाइल, भाषा और सेव किए पते",
        notifications_settings: "हर तरह की जानकारी के लिए ऐप, ईमेल, SMS या WhatsApp चुनें",
        notifications: "आपकी सारी सूचनाएँ",
        users: "उपयोगकर्ता जोड़ें, रोकें, भूमिका बदलें",
        roles: "भूमिकाएँ और उनकी अनुमतियाँ",
        permissions: "ऐप की सारी अनुमतियाँ",
        shops: "दुकान की जानकारी, स्थिति और लोगो",
        settings_theme: "ब्रांड के रंग, लोगो और बैनर",
        notifications_templates: "हर सूचना का टेक्स्ट, हर रास्ते और भाषा के लिए",
        notifications_outbox: "भेजे गए ईमेल, SMS और WhatsApp, और न गए फिर भेजें",
        audit: "लॉगिन, बदलाव, ऑर्डर, भुगतान और स्टॉक - पुराने और नए मान के साथ",
        admin_otp: "लॉगिन OTP के तरीके, प्रोवाइडर और क्रेडेंशियल (सबके लिए और हर दुकान के लिए)",
      },
    },
  },
};

export default settingsMessages;
