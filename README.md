# @take3labs/wishlist

A Medusa wishlist plugin that allows customers to manage their wishlists and add product variants to them.

## Installation

To install the plugin in your Medusa backend:

```bash
npm install @take3labs/wishlist
```

Add the plugin to your `medusa-config.ts`:

```typescript
module.exports = defineConfig({
  projectConfig: {
    // ...
  },
  modules: [
    {
      resolve: "@take3labs/wishlist",
    },
  ],
})
```

## Features

- Customers can create wishlists.
- Customers can add product variants to their wishlists.
- Customers can remove product variants from their wishlists.
- Retrieve a customer's wishlist along with its items.

## API Endpoints

### Storefront

- `GET /store/customers/me/wishlists` - Retrieve the authenticated customer's wishlist.
- `POST /store/customers/me/wishlists` - Create a wishlist for the authenticated customer.
- `POST /store/customers/me/wishlists/items` - Add a product variant to the wishlist.
  - Body: `{ "variant_id": "variant_..." }`
- `DELETE /store/customers/me/wishlists/items/:item_id` - Remove an item from the wishlist.

## Frontend Integration

You can integrate this plugin into your frontend using the Medusa JS Client.

### 1. Retrieve the Customer's Wishlist

```javascript
import Medusa from "@medusajs/js-sdk"

const sdk = new Medusa({ baseUrl: "http://localhost:9000", maxRetries: 3 })

const { wishlist } = await sdk.client.fetch(`/store/customers/me/wishlists`, {
  method: "GET",
  headers: {
    "x-publishable-api-key": "pk_...",
    // Include authentication headers
  },
})

console.log(wishlist)
```

### 2. Create a Wishlist

```javascript
const { wishlist } = await sdk.client.fetch(`/store/customers/me/wishlists`, {
  method: "POST",
  headers: {
    "x-publishable-api-key": "pk_...",
    // Include authentication headers
  },
})
```

### 3. Add an Item to the Wishlist

```javascript
const { wishlist } = await sdk.client.fetch(`/store/customers/me/wishlists/items`, {
  method: "POST",
  headers: {
    "x-publishable-api-key": "pk_...",
    // Include authentication headers
  },
  body: {
    variant_id: "variant_123"
  }
})
```

### 4. Remove an Item from the Wishlist

```javascript
const { wishlist } = await sdk.client.fetch(`/store/customers/me/wishlists/items/${item_id}`, {
  method: "DELETE",
  headers: {
    "x-publishable-api-key": "pk_...",
    // Include authentication headers
  },
})
```
