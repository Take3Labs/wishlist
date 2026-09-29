# @take3labs/wishlist

A Medusa v2 plugin that enables customer wishlists with multi-sales-channel support, full workflow rollback compensation, and linked customer & product variant queries.

---

## Features

- **Customer-scoped Wishlists**: Wishlists are automatically linked to authenticated customers.
- **Sales Channel Isolation**: Unique wishlists per sales channel, ensuring product variant availability.
- **Safe Mutations with Medusa Workflows**: All operations (creating wishlists, adding/removing items) run through transactional workflows with compensation steps.
- **Cross-module Links**: Seamlessly query Wishlist alongside Customer and Product Variant data using Medusa's Remote Query (`query.graph`).

---

## Installation

Install the package in your Medusa backend project:

```bash
npm install @take3labs/wishlist
```

### 1. Register Plugin in `medusa-config.ts`

Add `@take3labs/wishlist` to your `plugins` array:

```typescript
import { defineConfig } from "@medusajs/framework/utils"

export default defineConfig({
  projectConfig: {
    // ...
  },
  plugins: [
    {
      resolve: "@take3labs/wishlist",
      options: {},
    },
  ],
})
```

### 2. Run Database Migrations

Run database migrations to synchronize the module's tables and module links:

```bash
npx medusa db:migrate
```

---

## API Endpoints

All endpoints are scoped to the storefront under `/store/customers/me/wishlists` and require:
- A valid customer authentication session or Bearer token.
- A Publishable API Key passed in the `x-publishable-api-key` header (which defines the active sales channel context).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/store/customers/me/wishlists` | Retrieve the customer's wishlist with items and variant details |
| `POST` | `/store/customers/me/wishlists` | Create a new wishlist for the authenticated customer |
| `POST` | `/store/customers/me/wishlists/items` | Add a product variant to the wishlist (`{ "variant_id": string }`) |
| `DELETE` | `/store/customers/me/wishlists/items/:id` | Remove an item by wishlist item ID |

---

## Frontend Storefront Integration

While frontend applications can use `@medusajs/js-sdk` to interact with custom store routes, there are a few important nuances for custom non-native routes like the wishlist API.

> **Important Storefront Nuances**
> 1. **Manual Publishable API Key Injection:** The Medusa JS SDK does not automatically inject the `x-publishable-api-key` header for custom plugin routes. You must manually pass it.
> 2. **Handling JWT Authentication (`_medusa_jwt`):** If your storefront uses JWT authentication (stored in an `httpOnly` cookie), you must make these requests from Next.js Server Actions or API routes so you can read the cookie and pass it as an `Authorization: Bearer <token>` header.

### 1. Initializing the Medusa JS SDK (Server Actions Example)

```typescript
import Medusa from "@medusajs/js-sdk"

export const sdk = new Medusa({
  baseUrl: process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
  auth: {
    type: "jwt", // Using JWT
  },
})

// Helper to get necessary headers for custom routes
export const getCustomHeaders = () => {
  // In a Next.js server action context, use cookies() from "next/headers"
  // const token = cookies().get("_medusa_jwt")?.value
  // For demonstration:
  const token = "YOUR_JWT_TOKEN_FROM_COOKIE"
  
  return {
    "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY!,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}
```

### 2. TypeScript Types

```typescript
export interface WishlistItem {
  id: string
  wishlist_id: string
  product_variant_id: string
  created_at: string
  updated_at: string
  product_variant?: {
    id: string
    title: string
    sku?: string
    product_id: string
    [key: string]: unknown
  }
}

export interface Wishlist {
  id: string
  customer_id: string
  sales_channel_id: string
  items: WishlistItem[]
  created_at: string
  updated_at: string
}
```

### 3. API Examples

#### Get Customer Wishlist

```typescript
export async function getCustomerWishlist(): Promise<Wishlist | null> {
  try {
    const response = await sdk.client.fetch<{ wishlist: Wishlist }>(
      "/store/customers/me/wishlists",
      {
        method: "GET",
        headers: getCustomHeaders(),
      }
    )
    return response.wishlist
  } catch (error: any) {
    // If no wishlist exists yet (404), return null
    if (error.status === 404 || error.response?.status === 404) {
      return null
    }
    throw error
  }
}
```

#### Create Wishlist

```typescript
export async function createCustomerWishlist(): Promise<Wishlist> {
  const response = await sdk.client.fetch<{ wishlist: Wishlist }>(
    "/store/customers/me/wishlists",
    {
      method: "POST",
      headers: getCustomHeaders(),
    }
  )
  return response.wishlist
}
```

#### Add Item to Wishlist

```typescript
export async function addToWishlist(variantId: string): Promise<Wishlist> {
  // 1. Ensure wishlist exists, or create one if needed
  let wishlist = await getCustomerWishlist()
  if (!wishlist) {
    wishlist = await createCustomerWishlist()
  }

  // 2. Add variant to wishlist
  const response = await sdk.client.fetch<{ wishlist: Wishlist }>(
    "/store/customers/me/wishlists/items",
    {
      method: "POST",
      body: {
        variant_id: variantId,
      },
      headers: getCustomHeaders(),
    }
  )

  return response.wishlist
}
```

#### Remove Item from Wishlist

```typescript
export async function removeFromWishlist(itemId: string): Promise<Wishlist> {
  const response = await sdk.client.fetch<{ wishlist: Wishlist }>(
    `/store/customers/me/wishlists/items/${itemId}`,
    {
      method: "DELETE",
      headers: getCustomHeaders(),
    }
  )
  return response.wishlist
}
```

---

### 4. React / Next.js Hook Example (React Query)

```tsx
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getCustomerWishlist,
  addToWishlist,
  removeFromWishlist,
} from "./wishlist-api"

export function useWishlist() {
  const queryClient = useQueryClient()

  const wishlistQuery = useQuery({
    queryKey: ["customer-wishlist"],
    queryFn: getCustomerWishlist,
  })

  const addMutation = useMutation({
    mutationFn: (variantId: string) => addToWishlist(variantId),
    onSuccess: (updatedWishlist) => {
      queryClient.setQueryData(["customer-wishlist"], updatedWishlist)
    },
  })

  const removeMutation = useMutation({
    mutationFn: (itemId: string) => removeFromWishlist(itemId),
    onSuccess: (updatedWishlist) => {
      queryClient.setQueryData(["customer-wishlist"], updatedWishlist)
    },
  })

  const isInWishlist = (variantId: string): boolean => {
    return (
      wishlistQuery.data?.items?.some(
        (item) => item.product_variant_id === variantId
      ) ?? false
    )
  }

  return {
    wishlist: wishlistQuery.data,
    isLoading: wishlistQuery.isLoading,
    isError: wishlistQuery.isError,
    isInWishlist,
    addItem: addMutation.mutateAsync,
    removeItem: removeMutation.mutateAsync,
  }
}
```

---

## License

MIT © [Ejik-Osowor Etta-Ekuri](https://github.com/take3labs)
