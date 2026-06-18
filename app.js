import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBNGIBoYFBaigNKH5YVEl-vKl8fQ96A26M",
  authDomain: "caffe-delucci.firebaseapp.com",
  projectId: "caffe-delucci",
  storageBucket: "caffe-delucci.firebasestorage.app",
  messagingSenderId: "781556363793",
  appId: "1:781556363793:web:cf355f64d535e5246c37b0"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let currentUser = null;
let isSignUpMode = false;
let currentLang = localStorage.getItem('lang') || 'EN';
let cartItems = JSON.parse(localStorage.getItem('cart')) || [];
let userOrders = [];
let carouselIndex = 0;
let carouselTimer = null;
let currentCategory = 'all';

const discountMap = {
  "Mango Passion Frappe": 0.10,
  "Cold Brew Tonic": 0.10,
  "Berry Smoothie": 0.10,
  "Cinnamon Roll": 0.05
};

const emojiMap = { Coffee: '☕', Tea: '🍵', Cold: '🧊', Pastries: '🥐' };

const translations = {
  EN: {
    tagline: "Freshly Brewed. Freshly Baked.",
    searchPlaceholder: "Search products, drinks, pastries...",
    menu: "Menu", news: "News", products: "Products", discounts: "Discounts",
    contact: "Contact", orders: "Orders", openNow: "Open now", closedNow: "Closed",
    heroSub: "Premium Coffee Experience in Tbilisi", browseMenu: "Browse Menu",
    newAt: "New at Caffe-Delucci", seasonalTitle: "Refined seasonal updates",
    seasonalDesc: "Discover the latest additions from Caffe-Delucci: a new chilled signature frappe, a handcrafted pastry pairing menu, and our curated evening espresso service.",
    newArrivals: "New arrivals", newArrivalsDesc: "Mango Passion Frappe and Cold Brew Tonic now join the menu with seasonal craft flavors.",
    deliveryService: "Delivery service", deliveryServiceDesc: "Order for delivery directly from the cart. Enjoy luxury coffee and pastries brought to your door.",
    featuredWeek: "✨ Featured This Week", artisanCroissants: "Artisan Croissants",
    croissantsDesc: "Buttery, flaky layers with a golden crust. Paired perfectly with our espresso.",
    berryCheesecake: "Berry Cheesecake", cheesecakeDesc: "Creamy texture with fresh seasonal berries. A customer favorite!",
    testimonials: "💬 What Our Customers Say", verifiedCustomer: "Verified Customer",
    loyaltyProgram: "🎁 Loyalty Program", everyPurchase: "Every Purchase", earnPoints: "Earn points on all orders",
    tenthOrder: "10th Order Free", freeCoffee: "Complete free coffee or pastry",
    vipBenefits: "VIP Benefits", earlyAccess: "Early access to new items",
    fresh100: "100% Fresh", dailyPrep: "Daily preparation", qualityGuaranteed: "Quality Guaranteed",
    premiumIngredients: "Premium ingredients", fastDelivery: "Fast Delivery", securePayment: "Secure Payment",
    exploreSections: "Explore Menu Sections", whatsNew: "What's New", mostPopular: "Most Popular",
    coldClassics: "Cold Classics", pastriesSection: "Pastries", allProducts: "All products",
    specialOffers: "Special Offers", discountedFavorites: "Discounted favorites",
    discountsDesc: "These handpicked menu items are now available with limited-time savings.",
    whyDelucci: "Why Caffe-Delucci?", whyDelucciDesc: "Every cup at Caffe-Delucci is roasted, brewed, and served with local craftsmanship in mind.",
    sendNote: "Send a note", yourName: "Your Name", email: "Email", message: "Message", sendMessage: "Send Message",
    mainCafe: "Main Cafe", roastery: "Roastery & Pick-Up", hours: "Hours", delivery: "Delivery",
    deliveryAreas: "Downtown & Old City", yourOrders: "Your Orders", noOrdersYet: "No orders yet. Start browsing the menu!",
    footerDesc: "Premium coffee & artisan pastries in the heart of Tbilisi.",
    quickLinks: "Quick Links", followUs: "Follow Us", allRights: "All rights reserved.",
    logIn: "Log In", signUp: "Sign Up", emailAddress: "Email Address", password: "Password",
    rememberMe: "Remember Me", forgotPassword: "Forgot password?", confirm: "Confirm",
    createAccount: "Create an account", alreadyHaveAccount: "Already have an account? Log In",
    yourCart: "Your Cart", cartEmpty: "Your cart is empty", loginToOrder: "Please log in to place your order.",
    logInToOrder: "Log in to order", subtotal: "Subtotal:", tax: "Tax (10%):", total: "Total:",
    deliveryName: "Delivery Name", phone: "Phone", address: "Address", placeOrder: "Place Order",
    addToCart: "Add to Cart", close: "Close", logOut: "Log Out", noResults: "No products match your search."
  },
  GE: {
    tagline: "ახლახან დაფრქვეული. ახლახან გამომცხვარი.",
    searchPlaceholder: "პროდუქტების, სასმელების ძებნა...",
    menu: "მენიუ", news: "სიახლეები", products: "პროდუქტები", discounts: "ფასდაკლებები",
    contact: "კონტაქტი", orders: "შეკვეთები", openNow: "ღიაა", closedNow: "დაკეტილია",
    heroSub: "პრემიუმ კოფის გამოცდილება თბილისში", browseMenu: "მენიუს ნახვა",
    newAt: "ახალი Caffe-Delucci-ში", seasonalTitle: "სეზონური განახლებები",
    seasonalDesc: "აღმოაჩინეთ Caffe-Delucci-ის უახლესი დამატებები: ახალი ფრაპე, ხელოვნური ნამცხვრების მენიუ და საღამოს ესპრესო სერვისი.",
    newArrivals: "ახალი პროდუქტები", newArrivalsDesc: "Mango Passion Frappe და Cold Brew Tonic შემოუერთდა მენიუს.",
    deliveryService: "მიწოდება", deliveryServiceDesc: "შეუკვეთეთ მიწოდება კალათიდან. პრემიუმ კოფე და ნამცხვრები თქვენს კარზე.",
    featuredWeek: "✨ ამ კვირის ფავორიტები", artisanCroissants: "ხელოვნური კრუსანები",
    croissantsDesc: "ნაზარანისებური, ფენოვანი კრუსანები — იდეალურია ესპრესოსთან.",
    berryCheesecake: "კენკრის ჩიზკეიკი", cheesecakeDesc: "კრემისებური ტექსტურა ახალი კენკრებით.",
    testimonials: "💬 რას ამბობენ მომხმარებლები", verifiedCustomer: "დადასტურებული მომხმარებელი",
    loyaltyProgram: "🎁 ლოიალობის პროგრამა", everyPurchase: "ყოველი შეძენა", earnPoints: "დაგროვეთ ქულები",
    tenthOrder: "10-ე შეკვეთა უფასო", freeCoffee: "უფასო კოფე ან ნამცხვარი",
    vipBenefits: "VIP უპირატესობები", earlyAccess: "ადრეული წვდომა ახალ პროდუქტებზე",
    fresh100: "100% ახალი", dailyPrep: "ყოველდღიური მომზადება", qualityGuaranteed: "ხარისხის გარანტია",
    premiumIngredients: "პრემიუმ ინგრედიენტები", fastDelivery: "სწრაფი მიწოდება", securePayment: "უსაფრთხო გადახდა",
    exploreSections: "მენიუს სექციები", whatsNew: "რა არის ახალი", mostPopular: "ყველაზე პოპულარული",
    coldClassics: "ცივი სასმელები", pastriesSection: "ნამცხვრები", allProducts: "ყველა პროდუქტი",
    specialOffers: "სპეციალური შეთავაზებები", discountedFavorites: "ფასდაკლებული ფავორიტები",
    discountsDesc: "შერჩეული პროდუქტები შეზღუდული დროით ფასდაკლებით.",
    whyDelucci: "რატომ Caffe-Delucci?", whyDelucciDesc: "ყოველი ჭიქა მომზადებულია ადგილობრივი ხელოსნობით.",
    sendNote: "მოგვწერეთ", yourName: "სახელი", email: "ელ-ფოსტა", message: "შეტყობინება", sendMessage: "გაგზავნა",
    mainCafe: "მთავარი კაფე", roastery: "როსტერი", hours: "საათები", delivery: "მიწოდება",
    deliveryAreas: "ცენტრი და ძველი ქალაქი", yourOrders: "თქვენი შეკვეთები", noOrdersYet: "შეკვეთები ჯერ არ გაქვთ.",
    footerDesc: "პრემიუმ კოფე და ხელოვნური ნამცხვრები თბილისის გულში.",
    quickLinks: "ბმულები", followUs: "გამოგვყევით", allRights: "ყველა უფლება დაცულია.",
    logIn: "შესვლა", signUp: "რეგისტრაცია", emailAddress: "ელ-ფოსტა", password: "პაროლი",
    rememberMe: "დამახსოვრება", forgotPassword: "დაგავიწყდათ პაროლი?", confirm: "დადასტურება",
    createAccount: "ანგარიშის შექმნა", alreadyHaveAccount: "უკვე გაქვთ ანგარიში? შესვლა",
    yourCart: "კალათა", cartEmpty: "კალათა ცარიელია", loginToOrder: "შეკვეთისთვის შედით სისტემაში.",
    logInToOrder: "შესვლა", subtotal: "ჯამი:", tax: "გადასახადი (10%):", total: "სულ:",
    deliveryName: "სახელი", phone: "ტელეფონი", address: "მისამართი", placeOrder: "შეკვეთა",
    addToCart: "კალათაში", close: "დახურვა", logOut: "გასვლა", noResults: "პროდუქტი ვერ მოიძებნა."
  },
  RU: {
    tagline: "Свеже сваренный. Свежая выпечка.",
    searchPlaceholder: "Поиск продуктов, напитков...",
    menu: "Меню", news: "Новости", products: "Продукты", discounts: "Скидки",
    contact: "Контакты", orders: "Заказы", openNow: "Открыто", closedNow: "Закрыто",
    heroSub: "Премиальный кофе в Тбилиси", browseMenu: "Смотреть меню",
    addToCart: "В корзину", yourCart: "Корзина", cartEmpty: "Корзина пуста",
    logIn: "Войти", signUp: "Регистрация", placeOrder: "Оформить заказ", close: "Закрыть",
    logOut: "Выйти", noResults: "Ничего не найдено.", allProducts: "Все продукты",
    loginToOrder: "Войдите, чтобы оформить заказ.", logInToOrder: "Войти"
  },
  ES: {
    tagline: "Recién hecho. Recién horneado.",
    menu: "Menú", addToCart: "Añadir", logIn: "Entrar", products: "Productos"
  },
  CN: {
    tagline: "新鲜冲泡。新鲜烘焙。",
    menu: "菜单", addToCart: "加入购物车", logIn: "登录", products: "产品"
  }
};

const menuItems = [
  { id: "1", name: "Espresso", category: "Coffee", price: 2.50, description: "Rich, bold shots of pure espresso" },
  { id: "2", name: "Cappuccino", category: "Coffee", price: 4.00, description: "Perfect blend of espresso, steamed milk & foam" },
  { id: "3", name: "Latte", category: "Coffee", price: 4.00, description: "Smooth espresso with velvety steamed milk" },
  { id: "4", name: "Mocha", category: "Coffee", price: 4.50, description: "Espresso, steamed milk & rich chocolate" },
  { id: "5", name: "Americano", category: "Coffee", price: 3.00, description: "Espresso with hot water, smooth & creamy" },
  { id: "5a", name: "Caramel Macchiato", category: "Coffee", price: 4.75, description: "Espresso with vanilla syrup, milk, and caramel drizzle" },
  { id: "5b", name: "Flat White", category: "Coffee", price: 4.25, description: "Bold espresso blended with microfoam milk" },
  { id: "5c", name: "Irish Coffee", category: "Coffee", price: 5.50, description: "Hot coffee with a touch of non-alcoholic Irish cream flavor" },
  { id: "7", name: "Black Tea", category: "Tea", price: 2.50, description: "Classic English Breakfast blend" },
  { id: "8", name: "Green Tea", category: "Tea", price: 2.50, description: "Fresh & light, antioxidant rich" },
  { id: "8a", name: "Matcha Latte", category: "Tea", price: 4.50, description: "Pure Japanese matcha whisked with steamed milk" },
  { id: "8b", name: "Chai Tea Latte", category: "Tea", price: 4.25, description: "Black tea infused with spices, steamed milk & honey" },
  { id: "8c", name: "Earl Grey Cream", category: "Tea", price: 3.00, description: "Bergamot aroma with a smooth touch of vanilla" },
  { id: "8d", name: "Chamomile Citrus", category: "Tea", price: 2.75, description: "Calming herbal tea with subtle notes of orange" },
  { id: "11", name: "Croissant", category: "Pastries", price: 3.50, description: "Buttery, flaky & perfectly crispy" },
  { id: "12", name: "Blueberry Muffin", category: "Pastries", price: 3.25, description: "Fresh blueberries in a warm, moist muffin" },
  { id: "12a", name: "Chocolate Brownie", category: "Pastries", price: 3.75, description: "Fudgy chocolate brownie with premium walnuts" },
  { id: "12b", name: "Cinnamon Roll", category: "Pastries", price: 4.00, description: "Warm pastry swirl filled with cinnamon sugar and cream cheese glaze" },
  { id: "12c", name: "Almond Danishes", category: "Pastries", price: 3.85, description: "Sweet puff pastry filled with almond paste and sliced almonds" },
  { id: "12d", name: "Red Velvet Cookie", category: "Pastries", price: 2.50, description: "Soft-baked cookie filled with white chocolate chunks" },
  { id: "15", name: "Iced Coffee", category: "Cold", price: 3.50, description: "Cold brew espresso with cream & ice" },
  { id: "17", name: "Berry Smoothie", category: "Cold", price: 5.00, description: "Mixed berries, yogurt & honey" },
  { id: "17a", name: "Iced Caramel Latte", category: "Cold", price: 4.50, description: "Chilled espresso, sweet caramel syrup, and cold milk over ice" },
  { id: "17b", name: "Mango Passion Frappe", category: "Cold", price: 5.25, description: "Blended tropical mango, passionfruit, and ice cream" },
  { id: "17c", name: "Lemon Mint Lemonade", category: "Cold", price: 3.75, description: "Freshly squeezed lemons with muddled mint leaves" },
  { id: "17d", name: "Cold Brew Tonic", category: "Cold", price: 4.25, description: "Our signature cold brew poured over crisp tonic water" }
];

function t(key) {
  return (translations[currentLang] && translations[currentLang][key]) || translations.EN[key] || key;
}

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('lang', lang);
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (translations[lang]?.[key] || translations.EN[key]) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
  });
  document.getElementById('auth-modal-title').textContent = isSignUpMode ? t('signUp') : t('logIn');
  document.getElementById('toggle-auth-mode').textContent = isSignUpMode ? t('alreadyHaveAccount') : t('createAccount');
  renderProductMenu(getFilteredItems());
  renderDiscountItems();
}

window.selectTab = function (targetTab) {
  document.querySelectorAll('.tab-content').forEach(c => {
    c.classList.add('hidden');
    c.classList.remove('active-tab');
  });
  const target = document.getElementById(`${targetTab}-tab`);
  if (target) {
    target.classList.remove('hidden');
    void target.offsetWidth;
    target.classList.add('active-tab');
  }
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
    btn.classList.toggle('text-gray-400', btn.getAttribute('data-tab') !== targetTab);
  });
  const btn = document.querySelector(`.tab-btn[data-tab="${targetTab}"]`);
  if (btn) btn.classList.add('active');
  initRevealAnimations();
};

function getOrderStorageKey() { return `orders_${currentUser ? currentUser.uid : 'guest'}`; }
function loadUserOrdersFromStorage() { userOrders = JSON.parse(localStorage.getItem(getOrderStorageKey())) || []; }
function saveUserOrdersToStorage() { localStorage.setItem(getOrderStorageKey(), JSON.stringify(userOrders)); }

function initRevealAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => observer.observe(el));
}

function initCarousel() {
  const track = document.getElementById('carousel-track');
  const dotsContainer = document.getElementById('carousel-dots');
  if (!track || !dotsContainer) return;
  const slides = track.children.length;
  dotsContainer.innerHTML = Array.from({ length: slides }, (_, i) =>
    `<button type="button" class="carousel-dot w-2 h-2 rounded-full bg-white/30 ${i === 0 ? 'active' : ''}" data-index="${i}" aria-label="Slide ${i + 1}"></button>`
  ).join('');

  function goToSlide(i) {
    carouselIndex = i;
    track.style.transform = `translateX(-${i * 100}%)`;
    dotsContainer.querySelectorAll('.carousel-dot').forEach((d, j) => d.classList.toggle('active', j === i));
  }

  dotsContainer.querySelectorAll('.carousel-dot').forEach(dot => {
    dot.addEventListener('click', () => goToSlide(+dot.dataset.index));
  });

  clearInterval(carouselTimer);
  carouselTimer = setInterval(() => goToSlide((carouselIndex + 1) % slides), 5000);
}

function updateOpenStatus() {
  const badge = document.getElementById('open-status');
  const dot = document.getElementById('open-status-dot');
  const text = document.getElementById('open-status-text');
  if (!badge || !dot || !text) return;

  const hour = new Date().getHours();
  const day = new Date().getDay();
  const isWeekend = day === 0 || day === 6;
  const openHour = isWeekend ? 8 : 7;
  const closeHour = isWeekend ? 23 : 22;
  const isOpen = hour >= openHour && hour < closeHour;

  text.textContent = isOpen ? t('openNow') : t('closedNow');
  badge.className = `hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border open-badge ${
    isOpen ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-red-500/30 bg-red-500/10 text-red-400'
  }`;
  dot.className = `w-2 h-2 rounded-full ${isOpen ? 'bg-green-400' : 'bg-red-400'}`;
}

function bounceCart() {
  const el = document.getElementById('cart-count');
  el.classList.remove('cart-bounce');
  void el.offsetWidth;
  el.classList.add('cart-bounce');
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast px-5 py-3 rounded-xl border border-white/10 font-medium text-sm';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 2700);
}

function getFilteredItems() {
  if (currentCategory === 'all') return menuItems;
  return menuItems.filter(i => i.category === currentCategory);
}

function initSite() {
  renderProductMenu(getFilteredItems());
  renderDiscountItems();
  loadUserOrdersFromStorage();
  renderOrders();
  updateCartUI();
  setupEventListeners();
  observeAuthState();
  initRevealAnimations();
  initCarousel();
  updateOpenStatus();
  applyLanguage(currentLang);
  selectTab('news');
  if (window.lucide) lucide.createIcons();
}

function observeAuthState() {
  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    const block = document.getElementById('auth-header-block');
    loadUserOrdersFromStorage();

    if (user) {
      block.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="hidden lg:inline text-gray-400 font-medium">${user.email}</span>
          <button id="logout-btn" class="border border-red-500/30 hover:bg-red-500/10 text-red-400 px-3 py-1.5 rounded-lg text-xs font-semibold transition">${t('logOut')}</button>
        </div>`;
      document.getElementById('logout-btn').addEventListener('click', () => {
        signOut(auth).then(() => {
          showToast(t('logOut'));
          loadUserOrdersFromStorage();
          updateOrdersNavVisibility();
          updateCartUI();
          selectTab('news');
        });
      });
    } else {
      block.innerHTML = `
        <a href="tel:+995321234567" class="hidden md:flex items-center gap-1.5 text-gray-400 hover:text-white transition mr-2">
          <i data-lucide="phone" class="w-4 h-4 text-[#ffd93d]"></i>
          <span>+995 32 123 4567</span>
        </a>
        <button id="open-auth-btn" class="btn-primary text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-md transition">${t('logIn')}</button>`;
      document.getElementById('open-auth-btn').addEventListener('click', () => {
        document.getElementById('auth-modal').classList.remove('hidden');
      });
    }

    updateOrdersNavVisibility();
    updateCartUI();
    if (window.lucide) lucide.createIcons();
  });
}

function setupEventListeners() {
  document.getElementById('brand-refresh-btn').addEventListener('click', () => window.location.reload());
  document.getElementById('hero-browse-btn')?.addEventListener('click', () => selectTab('menu'));
  document.getElementById('cart-btn').addEventListener('click', () => document.getElementById('cart-modal').classList.remove('hidden'));
  document.getElementById('close-cart-btn').addEventListener('click', () => document.getElementById('cart-modal').classList.add('hidden'));
  document.getElementById('close-confirm-btn').addEventListener('click', () => document.getElementById('confirmation-modal').classList.add('hidden'));
  document.getElementById('close-auth-btn').addEventListener('click', () => document.getElementById('auth-modal').classList.add('hidden'));
  document.getElementById('open-auth-from-cart-btn')?.addEventListener('click', () => document.getElementById('auth-modal').classList.remove('hidden'));

  document.querySelectorAll('[data-footer-tab]').forEach(btn => {
    btn.addEventListener('click', () => selectTab(btn.getAttribute('data-footer-tab')));
  });

  document.getElementById('checkout-form').addEventListener('submit', handleCheckoutSubmit);
  document.getElementById('contact-form').addEventListener('submit', handleContactSubmit);
  document.getElementById('auth-form').addEventListener('submit', handleAuthSubmit);

  document.getElementById('global-search')?.addEventListener('input', (e) => {
    const query = e.target.value.trim().toLowerCase();
    const filtered = menuItems.filter(item =>
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query)
    );
    renderProductMenu(filtered);
    renderDiscountItems(query);
    if (query) selectTab('menu');
  });

  document.getElementById('language-toggle')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('language-panel').classList.toggle('open');
    document.getElementById('language-toggle').classList.toggle('open');
  });

  document.querySelectorAll('.language-option').forEach(option => {
    option.addEventListener('click', () => {
      document.getElementById('language-flag').textContent = option.dataset.flag;
      document.getElementById('language-code').textContent = option.dataset.code;
      document.getElementById('language-label').textContent = option.dataset.label;
      document.getElementById('language-panel').classList.remove('open');
      document.getElementById('language-toggle').classList.remove('open');
      applyLanguage(option.dataset.lang);
      updateOpenStatus();
    });
  });

  document.addEventListener('click', (e) => {
    const panel = document.getElementById('language-panel');
    const toggle = document.getElementById('language-toggle');
    if (panel && toggle && !panel.contains(e.target) && !toggle.contains(e.target)) {
      panel.classList.remove('open');
      toggle.classList.remove('open');
    }
  });

  document.getElementById('menu-tab-btn')?.addEventListener('click', () => selectTab('menu'));
  document.getElementById('menu-fold-btn')?.addEventListener('click', () => {
    document.getElementById('menu-fold-panel').classList.toggle('hidden');
    document.getElementById('menu-fold-icon')?.classList.toggle('rotate-180');
  });

  document.querySelectorAll('.category-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.category-pill').forEach(p => {
        p.classList.remove('active', 'text-white');
        p.classList.add('text-gray-400');
      });
      pill.classList.add('active', 'text-white');
      pill.classList.remove('text-gray-400');
      currentCategory = pill.dataset.cat;
      renderProductMenu(getFilteredItems());
    });
  });

  document.querySelectorAll('.fold-section-button').forEach(button => {
    button.addEventListener('click', () => applyMenuFilter(button.getAttribute('data-section')));
  });

  document.getElementById('forgot-password-btn').addEventListener('click', async () => {
    const email = document.getElementById('auth-email').value.trim();
    if (!email) return showToast("Please enter your email first.");
    try {
      await sendPasswordResetEmail(auth, email);
      showToast("Password reset link sent!");
    } catch (error) {
      showToast(error.message.replace("Firebase: ", ""));
    }
  });

  document.getElementById('toggle-auth-mode').addEventListener('click', () => {
    isSignUpMode = !isSignUpMode;
    document.getElementById('auth-modal-title').textContent = isSignUpMode ? t('signUp') : t('logIn');
    document.getElementById('toggle-auth-mode').textContent = isSignUpMode ? t('alreadyHaveAccount') : t('createAccount');
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => selectTab(btn.getAttribute('data-tab')));
  });

  document.getElementById('cart-items').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    if (action === 'delete') cartItems = cartItems.filter(i => i.id !== id);
    else if (action === 'minus') {
      const item = cartItems.find(i => i.id === id);
      if (item) {
        item.quantity--;
        if (item.quantity <= 0) cartItems = cartItems.filter(i => i.id !== id);
      }
    } else if (action === 'plus') {
      const item = cartItems.find(i => i.id === id);
      if (item) item.quantity++;
    }
    updateCartUI();
  });
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const rememberMe = document.getElementById('auth-remember').checked;
  try {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    if (isSignUpMode) {
      await createUserWithEmailAndPassword(auth, email, password);
      showToast("Account created!");
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showToast("Welcome back!");
    }
    document.getElementById('auth-modal').classList.add('hidden');
    document.getElementById('auth-form').reset();
  } catch (error) {
    showToast(error.message.replace("Firebase: ", ""));
  }
}

function renderProductMenu(items) {
  const container = document.getElementById('menu-products');
  if (!container) return;

  container.innerHTML = items.length === 0
    ? `<p class="text-gray-400">${t('noResults')}</p>`
    : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        ${items.map((item, idx) => {
          const discount = discountMap[item.name] || 0;
          const discountedPrice = discount ? (item.price * (1 - discount)).toFixed(2) : item.price.toFixed(2);
          const emoji = emojiMap[item.category] || '☕';
          const delay = idx % 3 === 1 ? ' reveal-delay-1' : idx % 3 === 2 ? ' reveal-delay-2' : '';
          return `
            <div class="menu-card p-0 rounded-3xl flex flex-col overflow-hidden reveal${delay}">
              <div class="product-img h-36 flex items-center justify-center text-5xl">${emoji}</div>
              <div class="p-6 flex flex-col flex-1 justify-between">
                <div>
                  <div class="flex items-center justify-between gap-3 mb-2">
                    <h3 class="text-xl font-bold text-white">${item.name}</h3>
                    ${discount ? `<span class="text-xs uppercase tracking-[0.2em] text-[#ffd93d] font-semibold">-${Math.round(discount * 100)}%</span>` : ''}
                  </div>
                  <p class="text-gray-400 text-sm mb-4">${item.description}</p>
                </div>
                <div class="flex items-center justify-between mt-4 gap-3">
                  <div>
                    ${discount
                      ? `<p class="text-sm text-gray-400 line-through">$${item.price.toFixed(2)}</p><p class="neon-gold text-lg font-bold">$${discountedPrice}</p>`
                      : `<p class="neon-gold text-lg font-bold">$${item.price.toFixed(2)}</p>`}
                  </div>
                  <button data-id="${item.id}" data-name="${item.name}" data-price="${parseFloat(discountedPrice)}"
                    class="add-to-cart-btn btn-primary text-white px-4 py-2 rounded-lg text-sm font-medium shadow-md">
                    ${t('addToCart')}
                  </button>
                </div>
              </div>
            </div>`;
        }).join('')}
      </div>`;

  container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const name = btn.getAttribute('data-name');
      const price = parseFloat(btn.getAttribute('data-price'));
      const existing = cartItems.find(i => i.id === id);
      if (existing) existing.quantity++;
      else cartItems.push({ id, name, price, quantity: 1 });
      updateCartUI();
      bounceCart();
      showToast(`${name} ✓`);
    });
  });
  initRevealAnimations();
}

function applyMenuFilter(section) {
  let filtered = menuItems;
  if (section === 'new') filtered = menuItems.filter(i => ['Mango Passion Frappe', 'Cold Brew Tonic', 'Berry Smoothie'].includes(i.name));
  else if (section === 'popular') filtered = menuItems.filter(i => ['Espresso', 'Latte', 'Cappuccino', 'Cinnamon Roll'].includes(i.name));
  else if (section === 'cold') filtered = menuItems.filter(i => i.category === 'Cold');
  else if (section === 'pastries') filtered = menuItems.filter(i => i.category === 'Pastries');

  currentCategory = 'all';
  document.querySelectorAll('.category-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.cat === 'all');
    p.classList.toggle('text-gray-400', p.dataset.cat !== 'all');
    p.classList.toggle('text-white', p.dataset.cat === 'all');
  });

  renderProductMenu(filtered);
  document.getElementById('menu-fold-panel')?.classList.add('hidden');
}

function renderDiscountItems(query = '') {
  const container = document.getElementById('discount-items');
  if (!container) return;

  const discountItems = menuItems.filter(item => {
    if (!discountMap[item.name]) return false;
    if (!query) return true;
    return item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);
  });

  container.innerHTML = discountItems.length === 0
    ? `<p class="text-gray-400">${t('noResults')}</p>`
    : discountItems.map((item, idx) => {
        const discount = discountMap[item.name];
        const discountedPrice = (item.price * (1 - discount)).toFixed(2);
        const emoji = emojiMap[item.category] || '☕';
        const delay = idx % 3 === 1 ? ' reveal-delay-1' : idx % 3 === 2 ? ' reveal-delay-2' : '';
        return `
          <div class="menu-card p-0 rounded-3xl flex flex-col overflow-hidden reveal${delay}">
            <div class="product-img h-36 flex items-center justify-center text-5xl">${emoji}</div>
            <div class="p-6 flex flex-col flex-1 justify-between">
              <div>
                <div class="flex items-center justify-between gap-3 mb-2">
                  <h3 class="text-xl font-bold text-white">${item.name}</h3>
                  <span class="text-xs uppercase tracking-[0.2em] text-[#ffd93d] font-semibold">-${Math.round(discount * 100)}%</span>
                </div>
                <p class="text-gray-400 text-sm mb-4">${item.description}</p>
              </div>
              <div class="flex items-center justify-between mt-4 gap-3">
                <div>
                  <p class="text-sm text-gray-400 line-through">$${item.price.toFixed(2)}</p>
                  <p class="neon-gold text-lg font-bold">$${discountedPrice}</p>
                </div>
                <button data-id="${item.id}" data-name="${item.name}" data-price="${parseFloat(discountedPrice)}"
                  class="add-to-cart-btn btn-primary text-white px-4 py-2 rounded-lg text-sm font-medium shadow-md">
                  ${t('addToCart')}
                </button>
              </div>
            </div>
          </div>`;
      }).join('');

  container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const name = btn.getAttribute('data-name');
      const price = parseFloat(btn.getAttribute('data-price'));
      const existing = cartItems.find(i => i.id === id);
      if (existing) existing.quantity++;
      else cartItems.push({ id, name, price, quantity: 1 });
      updateCartUI();
      bounceCart();
      showToast(`${name} ✓`);
    });
  });
  initRevealAnimations();
}

function updateCartUI() {
  localStorage.setItem('cart', JSON.stringify(cartItems));
  document.getElementById('cart-count').textContent = cartItems.reduce((s, i) => s + i.quantity, 0);

  const container = document.getElementById('cart-items');
  const emptyMsg = document.getElementById('cart-empty');
  const checkoutForm = document.getElementById('checkout-form');
  const loginNote = document.getElementById('cart-login-note');
  const canCheckout = Boolean(currentUser) && cartItems.length > 0;

  if (cartItems.length === 0) {
    container.innerHTML = '';
    emptyMsg.classList.remove('hidden');
    checkoutForm.classList.add('hidden');
    loginNote.classList.add('hidden');
  } else {
    emptyMsg.classList.add('hidden');
    container.innerHTML = cartItems.map(item => `
      <div class="bg-white/5 border border-white/10 rounded-lg p-3 flex flex-col gap-2">
        <div class="flex justify-between items-center">
          <h4 class="font-semibold">${item.name}</h4>
          <button data-id="${item.id}" data-action="delete" class="text-red-400 hover:text-red-300 transition">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <button data-id="${item.id}" data-action="minus" class="px-2 py-1 bg-white/10 hover:bg-white/20 rounded text-xs">-</button>
            <span class="w-6 text-center text-sm">${item.quantity}</span>
            <button data-id="${item.id}" data-action="plus" class="px-2 py-1 bg-white/10 hover:bg-white/20 rounded text-xs">+</button>
          </div>
          <span class="neon-gold font-bold">$${(item.price * item.quantity).toFixed(2)}</span>
        </div>
      </div>`).join('');
    loginNote.classList.toggle('hidden', canCheckout);
    checkoutForm.classList.toggle('hidden', !canCheckout);
    if (window.lucide) lucide.createIcons();
  }

  const subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = subtotal * 0.10;
  document.getElementById('cart-subtotal').textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById('cart-tax').textContent = `$${tax.toFixed(2)}`;
  document.getElementById('cart-total').textContent = `$${(subtotal + tax).toFixed(2)}`;
}

async function placeOrder(event) {
  event.preventDefault();
  if (!currentUser) {
    showToast(t('loginToOrder'));
    document.getElementById('auth-modal').classList.remove('hidden');
    return;
  }

  const name = document.getElementById('delivery-name').value.trim();
  const address = document.getElementById('delivery-address').value.trim();
  const subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal * 1.10;

  const newOrder = {
    order_id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    items: cartItems.map(i => `${i.quantity}x ${i.name}`).join(', '),
    total_amount: parseFloat(total.toFixed(2)),
    customer_name: name,
    delivery_address: address,
    order_date: new Date().toISOString(),
    status: "pending",
    user_id: currentUser.uid
  };

  try {
    await addDoc(collection(db, "orders"), newOrder);
    userOrders.unshift(newOrder);
    saveUserOrdersToStorage();
    renderOrders();
    cartItems = [];
    updateCartUI();
    document.getElementById('cart-modal').classList.add('hidden');
    document.getElementById('checkout-form').reset();
    showConfirmation(`Order ${newOrder.order_id}!`, `Total: $${total.toFixed(2)}`);
  } catch {
    showToast("Failed to place order.");
  }
}

async function handleContactSubmit(event) {
  event.preventDefault();
  try {
    await addDoc(collection(db, "messages"), {
      name: document.getElementById('contact-name').value.trim(),
      email: document.getElementById('contact-email').value.trim(),
      message: document.getElementById('contact-message').value.trim(),
      date: new Date().toISOString()
    });
    document.getElementById('contact-form').reset();
    showConfirmation('Message Sent!', 'We will respond soon.');
  } catch {
    showToast("Failed to send message.");
  }
}

function updateOrdersNavVisibility() {
  const btn = document.querySelector('[data-tab="orders"]');
  const show = Boolean(currentUser) && userOrders.length > 0;
  if (btn) btn.classList.toggle('hidden', !show);
  if (!show) {
    document.getElementById('orders-tab')?.classList.add('hidden');
    if (document.querySelector('.tab-btn.active')?.getAttribute('data-tab') === 'orders') selectTab('news');
  }
}

function renderOrders() {
  const container = document.getElementById('orders-list');
  const noOrders = document.getElementById('no-orders');

  if (!currentUser || userOrders.length === 0) {
    container.innerHTML = '';
    noOrders.classList.remove('hidden');
  } else {
    noOrders.classList.add('hidden');
    container.innerHTML = userOrders.map(order => `
      <div class="bg-white/5 border border-white/10 rounded-xl p-5 space-y-3 reveal">
        <div class="flex justify-between items-start">
          <div>
            <h3 class="neon-gold font-bold text-lg">${order.order_id}</h3>
            <p class="text-xs text-gray-400">${new Date(order.order_date).toLocaleDateString()}</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-500/10 text-green-400 border border-green-500/20">${order.status}</span>
        </div>
        <p class="text-gray-300 text-sm">${order.items}</p>
        <div class="flex justify-between items-end pt-2 border-t border-white/5">
          <div class="text-xs text-gray-400">
            <p class="font-medium text-gray-300">${order.customer_name}</p>
            <p>${order.delivery_address}</p>
          </div>
          <span class="gradient-text text-xl font-bold">$${order.total_amount.toFixed(2)}</span>
        </div>
      </div>`).join('');
    initRevealAnimations();
  }
  updateOrdersNavVisibility();
}

function showConfirmation(title, message) {
  document.getElementById('confirmation-title').textContent = title;
  document.getElementById('confirmation-message').textContent = message;
  document.getElementById('confirmation-modal').classList.remove('hidden');
}

function apiBase() { return window.CLIENT_API_BASE || '/api'; }

async function loadStripeJs() {
  if (window.Stripe) return;
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://js.stripe.com/v3/';
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function createCheckoutSession(orderObj) {
  const resp = await fetch(`${apiBase()}/create-checkout-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderObj)
  });
  if (!resp.ok) throw new Error('Bad response');
  return (await resp.json()).id;
}

async function handleCheckoutSubmit(event) {
  if (!window.ENABLE_PAYMENTS) return placeOrder(event);

  event.preventDefault();
  if (!currentUser) {
    showToast(t('loginToOrder'));
    document.getElementById('auth-modal').classList.remove('hidden');
    return;
  }

  const subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal * 1.10;
  const itemsList = cartItems.map(i => ({ name: i.name, price: i.price, quantity: i.quantity }));

  const newOrder = {
    order_id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    items: itemsList.map(i => `${i.quantity}x ${i.name}`).join(', '),
    total_amount: parseFloat(total.toFixed(2)),
    customer_name: document.getElementById('delivery-name').value.trim(),
    delivery_address: document.getElementById('delivery-address').value.trim(),
    order_date: new Date().toISOString(),
    status: 'pending',
    user_id: currentUser.uid
  };

  try {
    await addDoc(collection(db, 'orders'), newOrder);
    const sessionId = await createCheckoutSession({ items: itemsList, userId: currentUser.uid, orderId: newOrder.order_id });
    if (!window.STRIPE_PUBLISHABLE_KEY) {
      showToast('Payment not configured.');
      return;
    }
    await loadStripeJs();
    const result = await Stripe(window.STRIPE_PUBLISHABLE_KEY).redirectToCheckout({ sessionId });
    if (result.error) showToast(result.error.message);
  } catch {
    showToast('Payment initialization failed.');
  }
}

initSite();
