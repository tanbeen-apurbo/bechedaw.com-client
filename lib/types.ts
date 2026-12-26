/** Shared client-side types mirroring the Bechedaw API response shapes. */

export type UserRole = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected";

export interface User {
  id: string;
  name: string;
  email: string;
  profileImage: string | null;
  phone: string;
  address: string;
  role: UserRole;
  sellerStatus: SellerStatus | null;
  businessName: string;
  businessDescription: string;
  isBanned: boolean;
  wishlistCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  isActive: boolean;
  listingCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus = "pending" | "approved" | "rejected" | "sold" | "active";

export interface ListingSeller {
  id: string;
  name: string;
  profileImage: string | null;
  businessName: string;
  createdAt: string | null;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string;
  category: { id: string; name: string; slug: string } | null;
  condition: ListingCondition;
  location: string;
  sellerId: string;
  seller: ListingSeller | null;
  status: ListingStatus;
  isFeatured: boolean;
  views: number;
  rejectionReason: string | null;
  soldAt: string | null;
  createdAt: string;
  updatedAt: string;
  salesCount?: number;
  wishlisted?: boolean;
  purchasable?: boolean;
  sellerEmail?: string;
  sellerPhone?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface WishlistResponse {
  items: Listing[];
  count: number;
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type OrderPaymentStatus = "unpaid" | "paid" | "failed" | "refunded";

export interface OrderListingSnapshot {
  title: string;
  image: string | null;
  price: number;
  condition: string;
  location: string;
  categoryName: string | null;
}

export interface OrderUserBrief {
  id: string;
  name: string;
  email: string;
  profileImage: string | null;
  businessName: string;
  phone: string;
  createdAt: string | null;
}

export interface OrderTimelineStep {
  key: string;
  label: string;
  at: string | null;
  done: boolean;
}

export interface OrderPermissions {
  canShip: boolean;
  canDeliver: boolean;
  canReview: boolean;
  canRetryPayment: boolean;
  canCancel: boolean;
  canRefund: boolean;
}

export interface OrderReviewBrief {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type PaymentRecordStatus = "pending" | "paid" | "failed" | "refunded";

export interface PaymentSummary {
  id: string;
  orderId: string;
  transactionId: string;
  stripeSessionId: string | null;
  amount: number;
  currency: string;
  method: string;
  status: PaymentRecordStatus;
  paidAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  listing: OrderListingSnapshot;
  amount: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  shippingAddress: string;
  shippingPhone: string;
  transactionId: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
  buyer?: OrderUserBrief | null;
  seller: OrderUserBrief | null;
  payment: PaymentSummary | null;
  review: OrderReviewBrief | null;
  timeline?: OrderTimelineStep[];
  permissions?: OrderPermissions;
  hasReview?: boolean;
}

export interface CheckoutResponse {
  orderId: string;
  orderNumber: string;
  sessionId: string;
  url: string;
  amount: number;
  currency: string;
}

export type PaymentVerifyStatus = "paid" | "pending" | "expired" | "cancelled" | "refunded";

export interface PaymentStatusResult {
  status: PaymentVerifyStatus;
  paid: boolean;
  orderId: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  transactionId: string;
  paymentIntentId?: string | null;
  message?: string;
  synced?: boolean;
  warning?: string;
  alreadyProcessed?: boolean;
  refunded?: boolean;
  checkoutStatus?: string;
}

export interface Review {
  id: string;
  orderId: string;
  reviewerId: string;
  sellerId: string;
  listingId: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
  reviewer: { id: string; name: string; profileImage: string | null } | null;
  listing: { id: string; title: string; image: string | null } | null;
}

export interface ReviewSummary {
  averageRating: number;
  count: number;
  distribution: Record<string, number>;
}

export interface Testimonial {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer: { id: string; name: string; profileImage: string | null } | null;
  listing: { id: string; title: string; image: string | null } | null;
  sellerBusinessName: string;
}

export type NotificationType = "seller_application" | "listing" | "order" | "payment" | "review" | "account";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationListResponse {
  items: AppNotification[];
  unreadCount: number;
  unreadCountTotal?: number;
  pagination: Pagination;
}

export type SellerApplicationStatus = "pending" | "approved" | "rejected";

export interface SellerApplication {
  id: string;
  userId: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: SellerApplicationStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
    role: string;
    sellerStatus: string | null;
    isBanned: boolean;
  };
}

export interface MyApplicationsResponse {
  applications: SellerApplication[];
  latest: SellerApplication | null;
}

export interface AdminTransaction {
  id: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  listingId: string;
  listingTitle: string;
  buyer: { id: string; name: string; email: string } | null;
  seller: { id: string; name: string; email: string } | null;
  amount: number;
  currency: string;
  method: string;
  status: PaymentRecordStatus;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetails {
  user: User;
  stats: { listingCount: number; orderCount: number; salesCount: number };
  recentListings: Array<{
    id: string;
    title: string;
    price: number;
    status: ListingStatus;
    views: number;
    image: string | null;
    createdAt: string;
  }>;
}

export interface AiAssistantResponse {
  reply: string;
  listings: Listing[];
  filters: {
    minPrice: number | null;
    maxPrice: number | null;
    condition: string | null;
    category: { id: string; name: string; slug: string } | null;
  };
  suggestedCategories: Array<{ id: string; name: string; slug: string }>;
  usedFallback: boolean;
  aiConfigured: boolean;
}

export interface AdminOverview {
  generatedAt: string;
  users: {
    totalUsers: number;
    admins: number;
    buyers: number;
    sellers: number;
    approvedSellers: number;
    pendingSellers: number;
    rejectedSellers: number;
    bannedUsers: number;
    newUsersThisMonth: number;
  };
  listings: {
    totalListings: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    rejectedListings: number;
    featuredListings: number;
    totalViews: number;
  };
  orders: {
    totalOrders: number;
    paidOrders: number;
    revenue: number;
    pendingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    refundedOrders: number;
    refundedAmount: number;
  };
  reviews: { totalReviews: number; averageRating: number };
  sellerApplications: { total: number; pending: number; approved: number; rejected: number };
  categories: { total: number };
  monthlyPerformance: Array<{
    month: string;
    label: string;
    revenue: number;
    paidOrders: number;
    orders: number;
    newUsers: number;
    newSellers: number;
    newListings: number;
  }>;
  listingStatusDistribution: Array<{ status: string; count: number }>;
  topCategories: Array<{
    categoryId: string;
    name: string;
    slug: string;
    revenue: number;
    sold: number;
    listings: number;
  }>;
  topSellers: Array<{
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
    businessName: string;
    sellerStatus: string | null;
    listings: number;
    views: number;
    sales: number;
    revenue: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    amount: number;
    currency: string;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    listingTitle: string;
    listingImage: string | null;
    buyer: { id: string; name: string; email: string } | null;
    seller: { id: string; name: string; email: string; businessName?: string } | null;
    createdAt: string;
  }>;
}

export interface SellerOverview {
  generatedAt: string;
  listings: {
    totalListings: number;
    activeListings: number;
    pendingListings: number;
    rejectedListings: number;
    soldListings: number;
    featuredListings: number;
    totalViews: number;
    averagePrice: number;
  };
  orders: {
    totalOrders: number;
    paidOrders: number;
    revenue: number;
    revenueThisMonth: number;
    pendingShipments: number;
    shippedOrders: number;
    deliveredOrders: number;
    refundedOrders: number;
    pendingOrders: number;
  };
  reviews: { totalReviews: number; averageRating: number };
  unreadNotifications: number;
  monthlySales: Array<{ month: string; label: string; revenue: number; paidOrders: number; orders: number }>;
  topListings: Array<{
    id: string;
    title: string;
    image: string | null;
    price: number;
    status: ListingStatus;
    condition: string;
    views: number;
    createdAt: string;
    salesCount: number;
    revenue: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    listingTitle: string;
    listingImage: string | null;
    buyer: { id: string; name: string } | null;
    createdAt: string;
  }>;
}

export interface UserOverview {
  generatedAt: string;
  orders: {
    totalOrders: number;
    paidOrders: number;
    totalSpent: number;
    activeOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    shippedOrders: number;
    cancelledOrders: number;
    refundedOrders: number;
  };
  wishlistCount: number;
  unreadNotifications: number;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    listingTitle: string;
    listingImage: string | null;
    seller: { id: string; name: string; businessName: string } | null;
    createdAt: string;
  }>;
  recentReviews: Array<{
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
    listingId: string;
    listingTitle: string;
    listingImage: string | null;
  }>;
}
