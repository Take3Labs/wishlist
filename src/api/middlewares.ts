import { defineMiddlewares } from "@medusajs/framework/http"
import { wishlistItemMiddlewares } from "./store/customers/me/wishlists/items/middlewares"

export default defineMiddlewares({
  routes: [
    ...wishlistItemMiddlewares,
  ],
})
