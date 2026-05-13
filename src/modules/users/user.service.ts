import { User, Order, OrderItem } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { getPagination, buildPaginationMeta } from "../../utils/pagination";
import {
  UpdateProfileInput,
  ChangePasswordInput,
  AddAddressInput,
  UpdateAddressInput,
  AdminListUsersQuery,
  AdminUpdateUserInput,
} from "./user.schema";

// ── Get own profile ───────────────────────────────────────────────────────────
export const getMyProfile = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  return user;
};

// ── Update own profile ────────────────────────────────────────────────────────
export const updateMyProfile = async (
  userId: string,
  input: UpdateProfileInput,
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);

  if (input.name) user.name = input.name;
  if (input.phone) user.phone = input.phone;

  await user.save();
  return user;
};

// ── Change password ───────────────────────────────────────────────────────────
export const changePassword = async (
  userId: string,
  input: ChangePasswordInput,
) => {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new AppError("User not found", 404);

  const valid = await user.comparePassword(input.currentPassword);
  if (!valid) throw new AppError("Current password is incorrect", 400);

  user.passwordHash = input.newPassword; // pre-save hook hashes it
  await user.save();
};

// ── List addresses ────────────────────────────────────────────────────────────
export const listAddresses = async (userId: string) => {
  const user = await User.findById(userId).select("addresses");
  if (!user) throw new AppError("User not found", 404);
  return user.addresses ?? [];
};

// ── Add address ───────────────────────────────────────────────────────────────
export const addAddress = async (userId: string, input: AddAddressInput) => {
  const user = await User.findById(userId).select("addresses");
  if (!user) throw new AppError("User not found", 404);

  if (!user.addresses) user.addresses = [];

  // If this is the first address or marked as default — clear other defaults
  if (input.isDefault || user.addresses.length === 0) {
    user.addresses.forEach((a) => (a.isDefault = false));
    input.isDefault = true;
  }

  user.addresses.push(input as never);
  await user.save();
  return user.addresses;
};

// ── Update address ────────────────────────────────────────────────────────────
export const updateAddress = async (
  userId: string,
  addressId: string,
  input: UpdateAddressInput,
) => {
  const user = await User.findById(userId).select("addresses");
  if (!user) throw new AppError("User not found", 404);

  const address = user.addresses.find((a) => a._id?.toString() === addressId);
  if (!address) throw new AppError("Address not found", 404);

  // If setting this as default — clear others first
  if (input.isDefault) {
    user.addresses.forEach((a) => (a.isDefault = false));
  }

  if (input.label !== undefined) address.label = input.label;
  if (input.street !== undefined) address.street = input.street;
  if (input.city !== undefined) address.city = input.city;
  if (input.state !== undefined) address.state = input.state;
  if (input.postalCode !== undefined) address.postalCode = input.postalCode;
  if (input.country !== undefined) address.country = input.country;
  if (input.isDefault !== undefined) address.isDefault = input.isDefault;

  await user.save();
  return user.addresses;
};

// ── Delete address ────────────────────────────────────────────────────────────
export const deleteAddress = async (userId: string, addressId: string) => {
  const user = await User.findById(userId).select("addresses");
  if (!user) throw new AppError("User not found", 404);

  const address = user.addresses.find(
    (addr) => addr._id?.toString() === addressId,
  );

  if (!address) throw new AppError("Address not found", 404);

  const wasDefault = address.isDefault;

  user.addresses = user.addresses.filter(
    (addr) => addr._id?.toString() !== addressId,
  );

  // If deleted address was default — auto-assign default to first remaining
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return user.addresses;
};

// ── Set default address ───────────────────────────────────────────────────────
export const setDefaultAddress = async (userId: string, addressId: string) => {
  const user = await User.findById(userId).select("addresses");
  if (!user) throw new AppError("User not found", 404);

  const address = user.addresses.find(
    (addr) => addr._id?.toString() === addressId,
  );

  if (!address) throw new AppError("Address not found", 404);

  user.addresses?.forEach((a) => (a.isDefault = false));
  address.isDefault = true;

  await user.save();
  return user.addresses;
};

// ── Admin: list users ─────────────────────────────────────────────────────────
export const adminListUsers = async (query: AdminListUsersQuery) => {
  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = {};
  if (query.role) filter.role = query.role;
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { email: { $regex: query.search, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return { users, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Admin: get user detail ────────────────────────────────────────────────────
export const adminGetUser = async (userId: string) => {
  const user = await User.findById(userId).select("-passwordHash");
  if (!user) throw new AppError("User not found", 404);

  // Attach order stats
  const [orderCount, totalSpent] = await Promise.all([
    Order.countDocuments({ buyerId: userId }),
    Order.aggregate([
      { $match: { buyerId: user._id, paymentStatus: "paid" } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
  ]);

  const recentOrders = await Order.find({ buyerId: userId })
    .sort({ createdAt: -1 })
    .limit(5);

  return {
    user,
    stats: {
      orderCount,
      totalSpent: totalSpent[0]?.total ?? 0,
    },
    recentOrders,
  };
};

// ── Admin: suspend / reactivate user ─────────────────────────────────────────
export const adminUpdateUser = async (
  userId: string,
  input: AdminUpdateUserInput,
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  if (user.role === "admin")
    throw new AppError("Cannot modify another admin", 403);

  user.isActive = input.isActive;
  await user.save();
  return user;
};
