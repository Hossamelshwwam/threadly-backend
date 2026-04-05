# Threadly API Documentation

This document outlines the available API endpoints for the Threadly backend. It includes the API URL, Body, Params, Enums, and Return structures so frontend developers can easily integrate with it.

---

## Authentication Endpoints

### 1. Register a New User
* **API URL**: `POST /api/v1/auth/register`
* **Body**: 
  ```json
  {
    "name": "John Doe",
    "email": "johndoe@example.com",
    "password": "Password123!",
    "role": "buyer"
  }
  ```
* **Params**: None
* **Enum**: 
  * `role`: `"buyer" | "seller"` (Optional, defaults to `"buyer"`)
* **Return**: 
  * **201 Created**: 
    ```json
    {
      "success": true,
      "message": "Registration successful",
      "data": { ...user }
    }
    ```

---

### 2. Login User
* **API URL**: `POST /api/v1/auth/login`
* **Body**: 
  ```json
  {
    "email": "johndoe@example.com",
    "password": "Password123!"
  }
  ```
* **Params**: None
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Login successful",
      "data": {
        "accessToken": "ey...",
        "refreshToken": "ey...",
        "user": { ... }
      }
    }
    ```

---

### 3. Verify Email
* **API URL**: `GET /api/v1/auth/verify-email/:token`
* **Body**: None
* **Params**: 
  * Path Parameter: `token` (String) - The verification token sent to the user's email.
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Email successfully verified"
    }
    ```

---

### 4. Forgot Password
* **API URL**: `POST /api/v1/auth/forgot-password`
* **Body**: 
  ```json
  {
    "email": "johndoe@example.com"
  }
  ```
* **Params**: None
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Password reset email sent"
    }
    ```

---

### 5. Reset Password
* **API URL**: `POST /api/v1/auth/reset-password`
* **Body**: 
  ```json
  {
    "token": "reset-token-received-in-email",
    "password": "NewPassword123!"
  }
  ```
* **Params**: None
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Password successfully reset"
    }
    ```

---

### 6. Refresh Token
* **API URL**: `POST /api/v1/auth/refresh`
* **Body**: 
  ```json
  {
    "refreshToken": "ey..."
  }
  ```
* **Params**: None
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Token refreshed successfully",
      "data": {
        "accessToken": "ey...",
        "refreshToken": "ey..."
      }
    }
    ```

---

### 7. Get Current User (Me)
* **API URL**: `GET /api/v1/auth/me`
* **Body**: None
* **Params**: 
  * Header: `Authorization: Bearer <accessToken>`
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "User fetched successfully",
      "data": {
        "user": { ... }
      }
    }
    ```

---

## Sellers Endpoints

### 1. Get Public Storefront
* **API URL**: `GET /api/v1/sellers/stores/:slug`
* **Body**: None
* **Params**: 
  * Path Parameter: `slug` (String) - The unique slug of the store
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Storefront fetched",
      "data": { ...storeData }
    }
    ```

### 2. Register Seller Store
* **API URL**: `POST /api/v1/sellers/seller/register`
* **Body**: 
  ```json
  {
    "storeName": "My Awesome Store",
    "description": "Store description...",
    "bankDetails": {
      "accountName": "John Doe",
      "accountNumber": "123456789",
      "bankName": "Bank of America"
    }
  }
  ```
* **Params**: 
  * Header: `Authorization: Bearer <accessToken>`
* **Enum**: None
* **Return**: 
  * **201 Created**: 
    ```json
    {
      "success": true,
      "message": "Store registered successfully. Awaiting admin approval.",
      "data": { ...sellerProfile }
    }
    ```

### 3. Get Own Seller Profile
* **API URL**: `GET /api/v1/sellers/seller/profile`
* **Body**: None
* **Params**: 
  * Header: `Authorization: Bearer <accessToken>`
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Profile fetched",
      "data": { ...sellerProfile }
    }
    ```

### 4. Update Own Seller Profile
* **API URL**: `PUT /api/v1/sellers/seller/profile`
* **Body**: 
  ```json
  {
    "storeName": "Updated Store Name",
    "description": "Updated description"
  }
  ```
  *(All fields are optional)*
* **Params**: 
  * Header: `Authorization: Bearer <accessToken>`
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Profile updated",
      "data": { ...updatedProfile }
    }
    ```

### 5. Upload Store Logo
* **API URL**: `PATCH /api/v1/sellers/seller/profile/logo`
* **Body**: 
  * `multipart/form-data` containing key `image` (File)
* **Params**: 
  * Header: `Authorization: Bearer <accessToken>`
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Logo updated",
      "data": { "logo": "cloudinary_url" }
    }
    ```

### 6. Upload Store Banner
* **API URL**: `PATCH /api/v1/sellers/seller/profile/banner`
* **Body**: 
  * `multipart/form-data` containing key `image` (File)
* **Params**: 
  * Header: `Authorization: Bearer <accessToken>`
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Banner updated",
      "data": { "banner": "cloudinary_url" }
    }
    ```

### 7. Admin List Sellers
* **API URL**: `GET /api/v1/sellers/admin/sellers`
* **Body**: None
* **Params**: 
  * Header: `Authorization: Bearer <adminToken>`
  * Query: `status` (Optional string), `page` (Optional number), `limit` (Optional number)
* **Enum**: 
  * `status`: `"pending" | "approved" | "suspended"`
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Sellers fetched",
      "data": [ { ...seller1 }, { ...seller2 } ],
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 100,
        "totalPages": 5
      }
    }
    ```

### 8. Admin Get Seller Details
* **API URL**: `GET /api/v1/sellers/admin/sellers/:id`
* **Body**: None
* **Params**: 
  * Header: `Authorization: Bearer <adminToken>`
  * Path Parameter: `id` (String)
* **Enum**: None
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Seller fetched",
      "data": { ...sellerProfile }
    }
    ```

### 9. Admin Update Seller Status
* **API URL**: `PATCH /api/v1/sellers/admin/sellers/:id/status`
* **Body**: 
  ```json
  {
    "status": "approved",
    "adminNote": "Everything looks good."
  }
  ```
  *(adminNote is optional)*
* **Params**: 
  * Header: `Authorization: Bearer <adminToken>`
  * Path Parameter: `id` (String)
* **Enum**: 
  * `status`: `"approved" | "suspended"`
* **Return**: 
  * **200 OK**: 
    ```json
    {
      "success": true,
      "message": "Seller approved",
      "data": { ...updatedSeller }
    }
    ```
