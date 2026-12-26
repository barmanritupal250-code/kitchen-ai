import type { Language } from '../types';

export interface TranslationStrings {
  brandName: string;
  tagline: string;
  nav: {
    home: string;
    scanner: string;
    kitchen: string;
    generator: string;
    recipes: string;
    assistant: string;
    planner: string;
    shopping: string;
    favorites: string;
    profile: string;
    settings: string;
    notifications: string;
    admin: string;
  };
  greeting: {
    morning: string;
    afternoon: string;
    evening: string;
    question: string;
  };
  home: {
    searchPlaceholder: string;
    todaysDish: string;
    scanIngredients: string;
    scanSubtitle: string;
    aiGenerator: string;
    generatorSubtitle: string;
    whatsInKitchen: string;
    expiringSoon: string;
    restockPantry: string;
    popularIndian: string;
    assameseSpecials: string;
    quickMeals: string;
    recommended: string;
    recentlyViewed: string;
    favorites: string;
    viewAll: string;
    startCooking: string;
    askAssistant: string;
    moodTitle: string;
    all: string;
    breakfast: string;
    lunch: string;
    dinner: string;
  };
  common: {
    save: string;
    saved: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    search: string;
    filter: string;
    clear: string;
    back: string;
    next: string;
    previous: string;
    skip: string;
    done: string;
    loading: string;
    share: string;
    copy: string;
    copied: string;
    servings: string;
    prep: string;
    cook: string;
    mins: string;
    easy: string;
    medium: string;
    hard: string;
    veg: string;
    nonVeg: string;
    vegan: string;
    close: string;
    logout: string;
    localModeNotice: string;
  };
  scanner: {
    title: string;
    subtitle: string;
    openCamera: string;
    uploadGallery: string;
    capture: string;
    analyze: string;
    manualAdd: string;
    addToKitchen: string;
    generateRecipes: string;
    aiUnavailable: string;
    detectedIngredients: string;
    scanHistory: string;
  };
  kitchen: {
    title: string;
    subtitle: string;
    addItem: string;
    allCategories: string;
    expired: string;
    expiringInDays: string;
    fresh: string;
    emptyTitle: string;
    emptySubtitle: string;
  };
  generator: {
    title: string;
    subtitle: string;
    generateBtn: string;
    regenerateBtn: string;
    fromMyKitchen: string;
    addMissing: string;
  };
  settings: {
    title: string;
    language: string;
    theme: string;
    light: string;
    dark: string;
    notifications: string;
    privacy: string;
    cameraPermission: string;
    security: string;
    changePassword: string;
    dataExport: string;
    deleteAccount: string;
    helpSupport: string;
    about: string;
    terms: string;
    privacyPolicy: string;
  };
}

export const translations: Record<Language, TranslationStrings> = {
  en: {
    brandName: 'Kitchen AI',
    tagline: 'Your Smart AI Kitchen Assistant.',
    nav: {
      home: 'Home',
      scanner: 'Scan',
      kitchen: 'My Kitchen',
      generator: 'AI Chef',
      recipes: 'Recipes',
      assistant: 'Assistant',
      planner: 'Meal Plan',
      shopping: 'Shopping',
      favorites: 'Saved',
      profile: 'Profile',
      settings: 'Settings',
      notifications: 'Alerts',
      admin: 'Admin',
    },
    greeting: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
      question: 'What would you like to cook today?',
    },
    home: {
      searchPlaceholder: 'Search recipes, cuisines, or ingredients...',
      todaysDish: "Today's Featured Dish",
      scanIngredients: 'Scan Ingredients',
      scanSubtitle: 'Identify food with camera AI',
      aiGenerator: 'AI Recipe Generator',
      generatorSubtitle: 'Turn pantry into dinner',
      whatsInKitchen: "What's in My Kitchen?",
      expiringSoon: 'Expiring Soon',
      restockPantry: 'Shopping List',
      popularIndian: 'Popular Indian Recipes',
      assameseSpecials: 'Assamese & Regional',
      quickMeals: 'Quick Meals (Under 30 min)',
      recommended: "Today's Recommended Recipes",
      recentlyViewed: 'Recently Viewed',
      favorites: 'Favorite Recipes',
      viewAll: 'View all',
      startCooking: 'Start Cooking',
      askAssistant: 'Ask Kitchen AI',
      moodTitle: 'How are you feeling today?',
      all: 'All',
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
    },
    common: {
      save: 'Save',
      saved: 'Saved',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      search: 'Search',
      filter: 'Filter',
      clear: 'Clear',
      back: 'Back',
      next: 'Next',
      previous: 'Previous',
      skip: 'Skip',
      done: 'Done',
      loading: 'Loading...',
      share: 'Share',
      copy: 'Copy',
      copied: 'Copied',
      servings: 'Servings',
      prep: 'Prep',
      cook: 'Cook',
      mins: 'min',
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
      veg: 'Vegetarian',
      nonVeg: 'Non-Vegetarian',
      vegan: 'Vegan',
      close: 'Close',
      logout: 'Log Out',
      localModeNotice: 'Local Kitchen Mode — data stored securely on this device until Supabase is configured.',
    },
    scanner: {
      title: 'AI Food Scanner',
      subtitle: 'Point your camera or upload a photo to identify ingredients.',
      openCamera: 'Open Camera',
      uploadGallery: 'Upload Photo',
      capture: 'Capture',
      analyze: 'Analyze Photo',
      manualAdd: 'Add Ingredient Manually',
      addToKitchen: 'Add to My Kitchen',
      generateRecipes: 'Find / Generate Recipes',
      aiUnavailable: 'AI Vision backend is not configured yet. Please add ingredients manually below.',
      detectedIngredients: 'Detected Ingredients',
      scanHistory: 'Recent Scans',
    },
    kitchen: {
      title: 'My Kitchen',
      subtitle: 'Track ingredients, quantities, and expiry dates in one place.',
      addItem: 'Add Ingredient',
      allCategories: 'All',
      expired: 'Expired',
      expiringInDays: 'days left',
      fresh: 'Fresh',
      emptyTitle: 'No ingredients match your filter',
      emptySubtitle: 'Add ingredients manually or scan them with your camera.',
    },
    generator: {
      title: 'AI Recipe Generator',
      subtitle: 'Craft personalized dishes from what you already have.',
      generateBtn: 'Generate Recipe',
      regenerateBtn: 'Regenerate',
      fromMyKitchen: 'From My Kitchen',
      addMissing: 'Add Missing to Shopping List',
    },
    settings: {
      title: 'Settings',
      language: 'Language',
      theme: 'Appearance',
      light: 'Light Mode',
      dark: 'Dark Mode',
      notifications: 'Notification Preferences',
      privacy: 'Privacy Settings',
      cameraPermission: 'Camera Permission',
      security: 'Account Security',
      changePassword: 'Change Password',
      dataExport: 'Export My Data',
      deleteAccount: 'Delete Account',
      helpSupport: 'Help & Support',
      about: 'About Kitchen AI',
      terms: 'Terms & Conditions',
      privacyPolicy: 'Privacy Policy',
    },
  },
  hi: {
    brandName: 'किचन AI',
    tagline: 'आपका स्मार्ट AI रसोई सहायक।',
    nav: {
      home: 'होम',
      scanner: 'स्कैन',
      kitchen: 'मेरी रसोई',
      generator: 'AI शेफ',
      recipes: 'रेसिपी',
      assistant: 'सहायक',
      planner: 'मील प्लान',
      shopping: 'खरीदारी',
      favorites: 'पसंदीदा',
      profile: 'प्रोफ़ाइल',
      settings: 'सेटिंग्स',
      notifications: 'सूचनाएं',
      admin: 'एडमिन',
    },
    greeting: {
      morning: 'सुप्रभात',
      afternoon: 'नमस्कार',
      evening: 'शुभ संध्या',
      question: 'आज आप क्या पकाना चाहेंगे?',
    },
    home: {
      searchPlaceholder: 'रेसिपी, व्यंजन या सामग्री खोजें...',
      todaysDish: 'आज की खास डिश',
      scanIngredients: 'सामग्री स्कैन करें',
      scanSubtitle: 'कैमरे से सामग्री पहचानें',
      aiGenerator: 'AI रेसिपी जेनरेटर',
      generatorSubtitle: 'उपलब्ध सामग्री से भोजन बनाएं',
      whatsInKitchen: 'मेरी रसोई में क्या है?',
      expiringSoon: 'जल्द समाप्त होने वाली',
      restockPantry: 'खरीदारी सूची',
      popularIndian: 'लोकप्रिय भारतीय रेसिपी',
      assameseSpecials: 'असमिया और क्षेत्रीय',
      quickMeals: 'झटपट भोजन (30 मिनट से कम)',
      recommended: 'आज की सुझाई गई रेसिपी',
      recentlyViewed: 'हाल ही में देखी गई',
      favorites: 'पसंदीदा रेसिपी',
      viewAll: 'सभी देखें',
      startCooking: 'पकाना शुरू करें',
      askAssistant: 'किचन AI से पूछें',
      moodTitle: 'आज आपका मूड कैसा है?',
      all: 'सभी',
      breakfast: 'नाश्ता',
      lunch: 'दोपहर का भोजन',
      dinner: 'रात का भोजन',
    },
    common: {
      save: 'सहेजें',
      saved: 'सहेजा गया',
      cancel: 'रद्द करें',
      delete: 'हटाएं',
      edit: 'संपादित करें',
      add: 'जोड़ें',
      search: 'खोजें',
      filter: 'फ़िल्टर',
      clear: 'साफ़ करें',
      back: 'वापस',
      next: 'आगे',
      previous: 'पिछला',
      skip: 'छोड़ें',
      done: 'पूर्ण',
      loading: 'लोड हो रहा है...',
      share: 'साझा करें',
      copy: 'कॉपी करें',
      copied: 'कॉपी हो गया',
      servings: 'सर्विंग्स',
      prep: 'तैयारी',
      cook: 'पकाना',
      mins: 'मिनट',
      easy: 'आसान',
      medium: 'मध्यम',
      hard: 'कठिन',
      veg: 'शाकाहारी',
      nonVeg: 'मांसाहारी',
      vegan: 'वीगन',
      close: 'बंद करें',
      logout: 'लॉग आउट',
      localModeNotice: 'लोकल किचन मोड — Supabase सेट होने तक डेटा इस डिवाइस पर सुरक्षित है।',
    },
    scanner: {
      title: 'AI फ़ूड स्कैनर',
      subtitle: 'सामग्री पहचानने के लिए कैमरा खोलें या फोटो अपलोड करें।',
      openCamera: 'कैमरा खोलें',
      uploadGallery: 'फोटो अपलोड करें',
      capture: 'कैप्चर करें',
      analyze: 'फोटो विश्लेषण करें',
      manualAdd: 'सामग्री मैन्युअल रूप से जोड़ें',
      addToKitchen: 'मेरी रसोई में जोड़ें',
      generateRecipes: 'रेसिपी खोजें / बनाएं',
      aiUnavailable: 'AI विज़न सर्वर कॉन्फ़िगर नहीं है। कृपया नीचे मैन्युअल रूप से सामग्री जोड़ें।',
      detectedIngredients: 'पहचानी गई सामग्री',
      scanHistory: 'हाल के स्कैन',
    },
    kitchen: {
      title: 'मेरी रसोई',
      subtitle: 'सामग्री, मात्रा और समाप्ति तिथि को एक साथ प्रबंधित करें।',
      addItem: 'सामग्री जोड़ें',
      allCategories: 'सभी',
      expired: 'समाप्त',
      expiringInDays: 'दिन शेष',
      fresh: 'ताज़ा',
      emptyTitle: 'कोई सामग्री नहीं मिली',
      emptySubtitle: 'सामग्री मैन्युअल रूप से जोड़ें या कैमरे से स्कैन करें।',
    },
    generator: {
      title: 'AI रेसिपी जेनरेटर',
      subtitle: 'अपने पास उपलब्ध सामग्री से स्वादिष्ट व्यंजन बनाएं।',
      generateBtn: 'रेसिपी बनाएं',
      regenerateBtn: 'पुनः बनाएं',
      fromMyKitchen: 'मेरी रसोई से',
      addMissing: 'गायब सामग्री खरीदारी सूची में जोड़ें',
    },
    settings: {
      title: 'सेटिंग्स',
      language: 'भाषा',
      theme: 'थीम',
      light: 'लाइट मोड',
      dark: 'डार्क मोड',
      notifications: 'सूचना प्राथमिकताएं',
      privacy: 'गोपनीयता सेटिंग्स',
      cameraPermission: 'कैमरा अनुमति',
      security: 'खाता सुरक्षा',
      changePassword: 'पासवर्ड बदलें',
      dataExport: 'मेरा डेटा निर्यात करें',
      deleteAccount: 'खाता हटाएं',
      helpSupport: 'सहायता एवं समर्थन',
      about: 'किचन AI के बारे में',
      terms: 'नियम एवं शर्तें',
      privacyPolicy: 'गोपनीयता नीति',
    },
  },
  as: {
    brandName: 'কিচেন AI',
    tagline: 'আপোনাৰ স্মাৰ্ট AI পাকঘৰ সহায়ক।',
    nav: {
      home: 'হোম',
      scanner: 'স্কেন',
      kitchen: 'মোৰ পাকঘৰ',
      generator: 'AI চেফ',
      recipes: 'ৰেচিপি',
      assistant: 'সহায়ক',
      planner: 'মিল প্লেন',
      shopping: 'বজাৰ তালিকা',
      favorites: 'প্ৰিয়',
      profile: 'প্ৰফাইল',
      settings: 'ছেটিংছ',
      notifications: 'জাননী',
      admin: 'এডমিন',
    },
    greeting: {
      morning: 'সুপ্ৰভাত',
      afternoon: 'নমস্কাৰ',
      evening: 'শুভ সন্ধ্যা',
      question: 'আজি আপুনি কি ৰান্ধিব বিচাৰে?',
    },
    home: {
      searchPlaceholder: 'ৰেচিপি, ব্যঞ্জন বা উপকৰণ বিচাৰক...',
      todaysDish: 'আজিৰ বিশেষ ব্যঞ্জন',
      scanIngredients: 'উপকৰণ স্কেন কৰক',
      scanSubtitle: 'কেমেৰাৰে উপকৰণ চিনাক্ত কৰক',
      aiGenerator: 'AI ৰেচিপি জেনেৰেটৰ',
      generatorSubtitle: 'থকা উপকৰণেৰে আহাৰ বনাওক',
      whatsInKitchen: 'মোৰ পাকঘৰত কি আছে?',
      expiringSoon: 'সোনকালে ম্যাদ উকলিব',
      restockPantry: 'বজাৰ তালিকা',
      popularIndian: 'জনপ্ৰিয় ভাৰতীয় ৰেচিপি',
      assameseSpecials: 'অসমীয়া আৰু আঞ্চলিক',
      quickMeals: 'সোনকালে হোৱা আহাৰ (৩০ মিনিটৰ তলত)',
      recommended: 'আজিৰ বাবে পৰামৰ্শিত ৰেচিপি',
      recentlyViewed: 'শেহতীয়াকৈ চোৱা',
      favorites: 'প্ৰিয় ৰেচিপি',
      viewAll: 'সকলো চাওক',
      startCooking: 'ৰান্ধিবলৈ আৰম্ভ কৰক',
      askAssistant: 'কিচেন AI ক সোধক',
      moodTitle: 'আজি আপোনাৰ মন কেনেকুৱা?',
      all: 'সকলো',
      breakfast: 'ৰাতিপুৱাৰ আহাৰ',
      lunch: 'দুপৰীয়াৰ আহাৰ',
      dinner: 'ৰাতিৰ আহাৰ',
    },
    common: {
      save: 'সংৰক্ষণ কৰক',
      saved: 'সংৰক্ষিত',
      cancel: 'বাতিল কৰক',
      delete: 'মচক',
      edit: 'সম্পাদনা কৰক',
      add: 'যোগ কৰক',
      search: 'বিচাৰক',
      filter: 'ফিল্টাৰ',
      clear: 'পৰিষ্কাৰ কৰক',
      back: 'পাছলৈ',
      next: 'পৰৱৰ্তী',
      previous: 'পূৰ্বৱৰ্তী',
      skip: 'এৰক',
      done: 'সম্পূৰ্ণ',
      loading: 'লোড হৈ আছে...',
      share: 'শ্বেয়াৰ কৰক',
      copy: 'কপি কৰক',
      copied: 'কপি হ’ল',
      servings: 'পৰিৱেশন',
      prep: 'প্ৰস্তুতি',
      cook: 'ৰন্ধা',
      mins: 'মিনিট',
      easy: 'সহজ',
      medium: 'মধ্যম',
      hard: 'কঠিন',
      veg: 'নিৰামিষ',
      nonVeg: 'আমিষ',
      vegan: 'ভিগান',
      close: 'বন্ধ কৰক',
      logout: 'লগ আউট',
      localModeNotice: 'লোকেল কিচেন মোড — Supabase সংযোগ নোহোৱালৈকে তথ্য এই ডিভাইচত সুৰক্ষিত।',
    },
    scanner: {
      title: 'AI খাদ্য স্কেনাৰ',
      subtitle: 'উপকৰণ চিনাক্ত কৰিবলৈ কেমেৰা খোলক বা ফটো আপলোড কৰক।',
      openCamera: 'কেমেৰা খোলক',
      uploadGallery: 'ফটো আপলোড কৰক',
      capture: 'কেপচাৰ কৰক',
      analyze: 'ফটো বিশ্লেষণ কৰক',
      manualAdd: 'উপকৰণ নিজে যোগ কৰক',
      addToKitchen: 'মোৰ পাকঘৰত যোগ কৰক',
      generateRecipes: 'ৰেচিপি বিচাৰক / বনাওক',
      aiUnavailable: 'AI ভিজন চাৰ্ভাৰ এতিয়াও সংযোগ হোৱা নাই। অনুগ্ৰহ কৰি তলত নিজে উপকৰণ যোগ কৰক।',
      detectedIngredients: 'চিনাক্ত হোৱা উপকৰণ',
      scanHistory: 'শেহতীয়া স্কেন',
    },
    kitchen: {
      title: 'মোৰ পাকঘৰ',
      subtitle: 'উপকৰণ, পৰিমাণ আৰু ম্যাদৰ তাৰিখ এটা ঠাইতে চাওক।',
      addItem: 'উপকৰণ যোগ কৰক',
      allCategories: 'সকলো',
      expired: 'ম্যাদ উকলিল',
      expiringInDays: 'দিন বাকী',
      fresh: 'সতেজ',
      emptyTitle: 'কোনো উপকৰণ পোৱা নগ’ল',
      emptySubtitle: 'উপকৰণ নিজে যোগ কৰক বা কেমেৰাৰে স্কেন কৰক।',
    },
    generator: {
      title: 'AI ৰেচিপি জেনেৰেটৰ',
      subtitle: 'ঘৰত থকা উপকৰণেৰে সোৱাদলগা আহাৰ বনাওক।',
      generateBtn: 'ৰেচিপি বনাওক',
      regenerateBtn: 'পুনৰ বনাওক',
      fromMyKitchen: 'মোৰ পাকঘৰৰ পৰা',
      addMissing: 'নথকা উপকৰণ বজাৰ তালিকাত যোগ কৰক',
    },
    settings: {
      title: 'ছেটিংছ',
      language: 'ভাষা',
      theme: 'ৰূপ',
      light: 'লাইট মোড',
      dark: 'ডাৰ্ক মোড',
      notifications: 'জাননী ছেটিংছ',
      privacy: 'গোপনীয়তা ছেটিংছ',
      cameraPermission: 'কেমেৰা অনুমতি',
      security: 'একাউণ্ট সুৰক্ষা',
      changePassword: 'পাছৱৰ্ড সলনি কৰক',
      dataExport: 'মোৰ তথ্য এক্সপ’ৰ্ট কৰক',
      deleteAccount: 'একাউণ্ট মচক',
      helpSupport: 'সহায় আৰু সমৰ্থন',
      about: 'কিচেন AI ৰ বিষয়ে',
      terms: 'নিয়ম আৰু চৰ্ত',
      privacyPolicy: 'গোপনীয়তা নীতি',
    },
  },
};

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  as: 'অসমীয়া (Assamese)',
};
