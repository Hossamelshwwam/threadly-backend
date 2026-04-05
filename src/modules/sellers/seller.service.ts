import { SellerProfile, User } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { slugify, uniqueSlug } from "../../utils/slugify";
import { getPagination, buildPaginationMeta } from "../../utils/pagination";
import { uploadToCloudinary, deleteFromCloudinary } from "../../lib/upload";
import { sendSellerApprovalEmail } from "../../lib/mailer";
import {
  RegisterSellerInput,
  UpdateSellerInput,
  AdminUpdateSellerStatusInput,
} from "./seller.schema";

// ── Register ──────────────────────────────────────────────────────────────────
export const registerSeller = async (
  userId: string,
  input: RegisterSellerInput,
) => {
  // User must exist and have role seller
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);

  // Only buyers can apply to become sellers (or already-seller re-applying is blocked)
  const existing = await SellerProfile.findOne({ userId });
  if (existing) throw new AppError("You already have a store registered", 409);

  // Generate unique slug
  let slug = slugify(input.storeName);
  const slugExists = await SellerProfile.findOne({ storeSlug: slug });
  if (slugExists)
    slug = uniqueSlug(input.storeName, Date.now().toString().slice(-4));

  const seller = await SellerProfile.create({
    userId,
    storeName: input.storeName,
    storeSlug: slug,
    description: input.description,
    bankDetails: {
      accountName: input.accountName,
      accountNumber: input.accountNumber,
      bankName: input.bankName,
    },
    status: "pending",
  });

  // Update user role to seller
  user.role = "seller";
  await user.save();

  return seller;
};

// ── Get own profile ───────────────────────────────────────────────────────────
export const getMySellerProfile = async (userId: string) => {
  const seller = await SellerProfile.findOne({ userId }).populate(
    "userId",
    "name email phone",
  );
  if (!seller) throw new AppError("Seller profile not found", 404);
  return seller;
};

// ── Update own profile ────────────────────────────────────────────────────────
export const updateSellerProfile = async (
  userId: string,
  input: UpdateSellerInput,
) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);
  if (seller.status === "suspended")
    throw new AppError("Your store is suspended", 403);

  if (input.storeName) {
    let slug = slugify(input.storeName);
    const slugExists = await SellerProfile.findOne({
      storeSlug: slug,
      _id: { $ne: seller._id },
    });
    if (slugExists)
      slug = uniqueSlug(input.storeName, Date.now().toString().slice(-4));
    seller.storeName = input.storeName;
    seller.storeSlug = slug;
  }

  if (input.description !== undefined) seller.description = input.description;

  // Map flat bank fields to nested bankDetails object
  if (input.accountName || input.accountNumber || input.bankName) {
    seller.bankDetails = {
      accountName: input.accountName ?? seller.bankDetails?.accountName ?? "",
      accountNumber:
        input.accountNumber ?? seller.bankDetails?.accountNumber ?? "",
      bankName: input.bankName ?? seller.bankDetails?.bankName ?? "",
    };
  }

  await seller.save();
  return seller;
};

// ── Upload logo ───────────────────────────────────────────────────────────────
export const uploadSellerLogo = async (userId: string, buffer: Buffer) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const newLogo = await uploadToCloudinary(buffer, "logos");
  const oldLogo = seller.logo;

  seller.logo = newLogo;
  await seller.save();

  if (oldLogo) {
    await deleteFromCloudinary(oldLogo).catch(() => null);
  }
  return { logo: seller.logo };
};

// ── Upload banner ─────────────────────────────────────────────────────────────
export const uploadSellerBanner = async (userId: string, buffer: Buffer) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const newBanner = await uploadToCloudinary(buffer, "banners");
  const oldBanner = seller.banner;

  seller.banner = newBanner;
  await seller.save();

  if (oldBanner) {
    await deleteFromCloudinary(oldBanner).catch(() => null);
  }
  return { banner: seller.banner };
};

// ── Public storefront ─────────────────────────────────────────────────────────
export const getPublicStorefront = async (slug: string) => {
  const seller = await SellerProfile.findOne({
    storeSlug: slug,
    status: "approved",
  })
    .populate("userId", "name")
    .select("-bankDetails -adminNote");
  if (!seller) throw new AppError("Store not found", 404);
  return seller;
};

// ── Admin: list all sellers ───────────────────────────────────────────────────
export const adminListSellers = async (
  page: number,
  limit: number,
  status?: string,
) => {
  const { skip, limit: safeLimit, page: safePage } = getPagination(page, limit);

  const filter = status ? { status } : {};
  const [sellers, total] = await Promise.all([
    SellerProfile.find(filter)
      .populate("userId", "name email phone createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    SellerProfile.countDocuments(filter),
  ]);

  return {
    sellers,
    pagination: buildPaginationMeta(total, safePage, safeLimit),
  };
};

// ── Admin: get single seller ──────────────────────────────────────────────────
export const adminGetSeller = async (sellerId: string) => {
  const seller = await SellerProfile.findById(sellerId).populate(
    "userId",
    "name email phone createdAt",
  );
  if (!seller) throw new AppError("Seller not found", 404);
  return seller;
};

// ── Admin: update seller status ───────────────────────────────────────────────
export const adminUpdateSellerStatus = async (
  sellerId: string,
  input: AdminUpdateSellerStatusInput,
) => {
  const seller = await SellerProfile.findById(sellerId).populate(
    "userId",
    "name email",
  );
  if (!seller) throw new AppError("Seller not found", 404);

  seller.status = input.status;
  if (input.adminNote) seller.adminNote = input.adminNote;
  await seller.save();

  // Send email notification
  const user = seller.userId as unknown as { name: string; email: string };
  await sendSellerApprovalEmail(
    user.email,
    user.name,
    input.status === "approved",
    input.adminNote,
  ).catch(() => null); // don't fail if email fails

  return seller;
};
